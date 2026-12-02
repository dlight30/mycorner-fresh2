-- 021: Flutterwave replaces Paystack as the only payment provider. FORWARD-ONLY.
--
-- Nothing historical is deleted or rewritten: old Paystack orders, payment_records, subscription_payments, webhook events and the
-- paystack_* columns all stay exactly as they are. This migration only (a) lets new orders use 'flutterwave', (b) adds Flutterwave
-- settlement functions, (c) adds Flutterwave subaccount storage, and (d) removes the Paystack-only database functions, which nothing calls any more.
--
-- Subscriptions are one payment per billing period. Flutterwave auto-renewal (payment plans / card tokens) is deliberately NOT wired here.

-- ===== 1. Orders may use 'flutterwave' (existing 'paystack' rows stay valid) =====
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check check (payment_method in ('cash','transfer','paystack','flutterwave'));

-- ===== 2. place_order / place_order_core accept 'flutterwave' instead of 'paystack' =====
-- Same technique migration 009 used: take the live definition, replace the one expression, and fail loudly if it is not found.
do $$
declare def text;
begin
  def := pg_get_functiondef('public.place_order_core(text, uuid, jsonb, text, text, jsonb, boolean)'::regprocedure);
  if position('(p_method = ''paystack'' and s.allow_online and b.currency = ''NGN'')' in def) = 0 then raise exception 'place_order_core: expected text not found'; end if;
  execute replace(def, '(p_method = ''paystack'' and s.allow_online and b.currency = ''NGN'')', '(p_method = ''flutterwave'' and s.allow_online and b.currency = ''NGN'')');

  def := pg_get_functiondef('public.place_order(text, uuid, jsonb, text, text, jsonb, boolean)'::regprocedure);
  if position('p_method = ''paystack'' and not plan_feature' in def) = 0 then raise exception 'place_order: expected text not found'; end if;
  execute replace(def, 'p_method = ''paystack'' and not plan_feature', 'p_method = ''flutterwave'' and not plan_feature');
end $$;

-- ===== 3. Flutterwave subaccounts (marketplace splits). Ids look like RS_XXXXXXXX =====
alter table public.business_delivery_settings add column if not exists flutterwave_subaccount_id text check (flutterwave_subaccount_id ~ '^RS_[A-Za-z0-9]+$');
-- Sellers still cannot set their own subaccount: only the server (service role) can.
create or replace function public.lock_subaccount() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then new.paystack_subaccount_code := null; new.flutterwave_subaccount_id := null;
    else new.paystack_subaccount_code := old.paystack_subaccount_code; new.flutterwave_subaccount_id := old.flutterwave_subaccount_id; end if;
  end if; return new;
end $$;

alter table public.business_payout_accounts alter column subaccount_code drop not null;
alter table public.business_payout_accounts add column if not exists flutterwave_subaccount_id text unique check (flutterwave_subaccount_id ~ '^RS_[A-Za-z0-9]+$');
alter table public.business_payout_accounts add constraint payout_has_subaccount check (subaccount_code is not null or flutterwave_subaccount_id is not null);

-- ===== 4. Order settlement. Called only by server routes AFTER the transaction was verified with Flutterwave =====
-- Idempotent: the event row, the row lock and the paid-status check mean any number of calls (redirect, webhook, polling) settle once.
-- tx_ref is ours: MCFW-<order ref>-<random>. If the customer retried, the payment record holds a newer tx_ref than the link they paid on;
-- the order ref embedded in the older tx_ref still identifies the order, and the amount and currency checks below still apply.
create or replace function public.settle_flutterwave(p_ref text, p_amount_kobo bigint, p_currency text, p_event_id text, p_payload jsonb, p_fee_kobo bigint default 0, p_live boolean default false) returns text language plpgsql security definer set search_path = public as $$
declare pr record; o record; n int; v_bps int; v_comm bigint;
begin
  insert into webhook_events (provider, event_id, payload) values ('flutterwave', p_event_id, p_payload) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return 'duplicate'; end if;
  select * into pr from payment_records where provider_reference = p_ref for update;
  if not found then
    select pr2.* into pr from payment_records pr2 join orders o2 on o2.id = pr2.order_id where p_ref like 'MCFW-' || o2.ref || '-%' for update of pr2;
    if not found then return 'unknown_reference'; end if;
  end if;
  select * into o from orders where id = pr.order_id for update;
  if pr.status = 'paid' then return 'already_paid'; end if;
  if o.payment_method <> 'flutterwave' then return 'not_online_order'; end if;
  if o.status = 'cancelled' then return 'order_cancelled'; end if;
  if p_amount_kobo <> round(o.total * 100) or upper(p_currency) <> o.currency then
    update payment_records set status = 'failed', provider_payload = p_payload where id = pr.id; return 'amount_mismatch'; end if;
  update payment_records set status = 'paid', provider_reference = p_ref, provider_payload = p_payload, confirmed_at = now() where id = pr.id;
  update orders set payment_status = 'paid' where id = o.id;
  v_bps := plan_commission_bps(o.business_id); v_comm := round(p_amount_kobo * v_bps / 10000.0);
  insert into platform_transactions (order_id, business_id, gross_kobo, commission_bps, commission_kobo, gateway_fee_kobo, seller_net_kobo, currency, mode)
    values (o.id, o.business_id, p_amount_kobo, v_bps, v_comm, coalesce(p_fee_kobo, 0), p_amount_kobo - v_comm - coalesce(p_fee_kobo, 0), o.currency, case when p_live then 'live' else 'test' end) on conflict (order_id) do nothing;
  return 'paid';
end $$;

-- ===== 5. Subscription settlement (one payment = one billing period). Same rules as before, minus the Paystack customer code =====
create or replace function public.settle_flw_subscription(p_ref text, p_amount_kobo bigint, p_currency text, p_event_id text, p_payload jsonb, p_fee_kobo bigint default 0) returns text language plpgsql security definer set search_path = public as $$
declare pay record; sub record; n int; v_start timestamptz; v_end timestamptz; v_id uuid; v_kind text;
begin
  insert into payment_webhook_events (provider, event_id, event_type, payload) values ('flutterwave', p_event_id, 'subscription_charge', null) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return 'duplicate'; end if;
  select * into pay from subscription_payments where reference = p_ref for update;
  if not found then return 'unknown_reference'; end if;
  if pay.status = 'success' then return 'already_paid'; end if;
  if p_amount_kobo <> pay.amount_kobo or upper(p_currency) <> pay.currency then
    update subscription_payments set status = 'failed', failure_reason = 'amount_mismatch' where id = pay.id; return 'amount_mismatch'; end if;
  select kind into v_kind from subscription_plans where id = pay.plan_id;
  select * into sub from subscriptions where user_id = pay.user_id and kind = v_kind for update;
  v_start := now();
  if found and sub.status in ('active','past_due','cancelled') and sub.current_period_end > now() and sub.plan_id = pay.plan_id then v_start := sub.current_period_end; end if;
  v_end := v_start + case pay.billing_interval when 'monthly' then interval '1 month' else interval '1 year' end;
  insert into subscriptions (user_id, kind, plan_id, billing_interval, status, current_period_start, current_period_end)
    values (pay.user_id, v_kind, pay.plan_id, pay.billing_interval, 'active', v_start, v_end)
    on conflict (user_id, kind) do update set plan_id = excluded.plan_id, billing_interval = excluded.billing_interval, status = 'active',
      current_period_start = excluded.current_period_start, current_period_end = excluded.current_period_end, cancel_at_period_end = false, cancelled_at = null
    returning id into v_id;
  update subscription_payments set status = 'success', paid_at = now(), gateway_fee_kobo = p_fee_kobo, subscription_id = v_id, failure_reason = null where id = pay.id;
  return 'paid';
end $$;

revoke execute on function public.settle_flutterwave(text, bigint, text, text, jsonb, bigint, boolean), public.settle_flw_subscription(text, bigint, text, text, jsonb, bigint) from public, anon, authenticated;
grant execute on function public.settle_flutterwave(text, bigint, text, text, jsonb, bigint, boolean), public.settle_flw_subscription(text, bigint, text, text, jsonb, bigint) to service_role;

-- ===== 6. Remove the Paystack-only functions (no data is touched; nothing calls them any more) =====
drop function if exists public.settle_paystack(text, bigint, text, text, jsonb, bigint, boolean);
drop function if exists public.claim_bank_charge(uuid, text, text);
drop function if exists public.settle_subscription_payment(text, bigint, text, text, jsonb, bigint, text);
drop function if exists public.settle_renewal(text, text, text, bigint, text, text, bigint);
drop function if exists public.save_paystack_codes(text, text, text, text, text);
drop function if exists public.mark_past_due(text, text);
drop function if exists public.mark_past_due(text);
