-- ===== Central plan catalogue: the existing `plans` table becomes `subscription_plans` =====
alter table public.plans rename to subscription_plans;
alter table public.subscription_plans
  add column kind text, add column name text, add column description text,
  add column price_monthly_kobo int check (price_monthly_kobo > 0),
  add column price_annual_kobo int check (price_annual_kobo > 0),
  add column features jsonb not null default '{}',
  add column sort_order int not null default 0, add column active boolean not null default true,
  add column paystack_plan_monthly text, add column paystack_plan_annual text,
  add column updated_at timestamptz not null default now();
insert into public.subscription_plans (id, image_limit, item_limit, images_per_item, transaction_fee_bps)
  select 'portfolio_free', image_limit, item_limit, images_per_item, transaction_fee_bps from public.subscription_plans where id = 'free';
update public.portfolio_profiles set plan = 'portfolio_free' where plan = 'free';
alter table public.portfolio_profiles alter column plan set default 'portfolio_free';
delete from public.subscription_plans where id = 'free';
create or replace function public.lock_plan() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then new.plan := 'portfolio_free';
    elsif new.plan is distinct from old.plan then raise exception 'plan cannot be changed'; end if;
  end if; return new;
end $$;
-- Prices are exactly the agreed Naira prices, stored in kobo. Limits marked PLACEHOLDER are not specified yet: change them in the admin area.
update public.subscription_plans set kind = 'portfolio', name = 'Portfolio Free', sort_order = 10, description = 'One public portfolio on a My Corner subdomain.', features = '{"templates":["gallery","editorial"]}' where id = 'portfolio_free';
update public.subscription_plans set kind = 'business', name = 'Business Free', sort_order = 30, description = 'One public business page with WhatsApp contact.', features = '{"whatsapp":true}' where id = 'business_free';
insert into public.subscription_plans (id, kind, name, description, price_monthly_kobo, price_annual_kobo, image_limit, item_limit, images_per_item, sort_order, features) values
 ('portfolio_pro', 'portfolio', 'Portfolio Pro', 'More templates, video embeds, no My Corner branding and a custom domain.', 500000, 5000000, 100, 0, 0, 20,
  '{"templates":["gallery","showcase","editorial"],"video_embeds":true,"testimonials":true,"analytics":true,"enquiry_management":true,"remove_branding":true,"custom_domain":true}'),
 ('business_pro', 'business', 'Business Pro', 'Cart, checkout, order management and your own domain.', 600000, 6000000, 0, 100, 8, 40,
  '{"cart_checkout":true,"online_payments":true,"order_management":true,"variations":true,"stock_management":true,"customer_info":true,"sales_analytics":true,"remove_branding":true,"custom_domain":true}'),
 ('business_growth', 'business', 'Business Growth', 'Everything in Pro plus delivery options, discounts and advanced tools.', 1000000, 10000000, 0, 500, 10, 50,
  '{"cart_checkout":true,"online_payments":true,"order_management":true,"variations":true,"stock_management":true,"customer_info":true,"sales_analytics":true,"remove_branding":true,"custom_domain":true,"advanced_inventory":true,"discount_codes":true,"delivery_options":true,"customer_management":true,"advanced_reports":true,"priority_support":true}');
alter table public.subscription_plans alter column kind set not null, alter column name set not null,
  add constraint subscription_plans_kind check (kind in ('portfolio','business'));

create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz not null default now());
alter table public.admins enable row level security;
create policy "admins read self" on public.admins for select to authenticated using (user_id = auth.uid());
create function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from admins where user_id = auth.uid()) $$;

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  plan_id text not null references public.subscription_plans(id),
  billing_interval text not null check (billing_interval in ('monthly','annual')),
  status text not null check (status in ('pending_payment','active','past_due','cancelled','expired')),
  current_period_start timestamptz, current_period_end timestamptz,
  cancel_at_period_end boolean not null default false, cancelled_at timestamptz,
  paystack_customer_code text, paystack_subscription_code text, paystack_email_token text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (status = 'pending_payment' or current_period_end is not null)
);
create index subscriptions_status on public.subscriptions (status, current_period_end);
create index subscriptions_customer on public.subscriptions (paystack_customer_code);
create trigger subscriptions_updated before update on public.subscriptions for each row execute function public.set_updated_at();
create table public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  plan_id text not null references public.subscription_plans(id),
  billing_interval text not null check (billing_interval in ('monthly','annual')),
  amount_kobo bigint not null check (amount_kobo > 0), currency text not null default 'NGN',
  reference text not null unique,
  status text not null default 'pending' check (status in ('pending','success','failed')),
  failure_reason text, gateway_fee_kobo bigint, paid_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index subscription_payments_user on public.subscription_payments (user_id, created_at desc);
create trigger subscription_payments_updated before update on public.subscription_payments for each row execute function public.set_updated_at();
create table public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(), provider text not null, event_id text not null, event_type text, payload jsonb,
  created_at timestamptz not null default now(), unique (provider, event_id)
);
create table public.platform_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid unique references public.orders(id) on delete set null,
  business_id uuid not null references public.business_profiles(user_id) on delete cascade,
  gross_kobo bigint not null check (gross_kobo >= 0), commission_bps int not null check (commission_bps between 0 and 10000),
  commission_kobo bigint not null check (commission_kobo >= 0),
  gateway_fee_kobo bigint not null default 0 check (gateway_fee_kobo >= 0),  -- Paystack's fee, recorded separately and never netted into commission
  seller_net_kobo bigint not null,                                            -- gross - commission - gateway fee (assumes seller bears the gateway fee)
  currency text not null, mode text not null check (mode in ('test','live')),
  created_at timestamptz not null default now()
);
create index platform_transactions_business on public.platform_transactions (business_id, created_at desc);
create table public.custom_domains (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  domain text not null unique check (domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$'),
  verification_token text not null,
  status text not null default 'pending' check (status in ('pending','verified','failed')),
  ssl_status text not null default 'none' check (ssl_status in ('none','pending','active')),
  verified_at timestamptz, last_checked_at timestamptz, last_error text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create trigger custom_domains_updated before update on public.custom_domains for each row execute function public.set_updated_at();
create table public.domain_verifications (
  id uuid primary key default gen_random_uuid(), domain_id uuid not null references public.custom_domains(id) on delete cascade,
  method text not null, success boolean not null, detail text, checked_at timestamptz not null default now()
);
create index domain_verifications_domain on public.domain_verifications (domain_id, checked_at desc);

-- ===== Entitlements: ONE source of truth used by every limit and feature check =====
create function public.entitled_plan(uid uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select s.plan_id from subscriptions s where s.user_id = uid and s.status in ('active','past_due','cancelled') and s.current_period_end > now()),
    (select case when pr.account_type = 'business' then 'business_free' else 'portfolio_free' end from profiles pr where pr.user_id = uid),
    'portfolio_free') $$;
create function public.plan_feature(uid uuid, k text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select (features -> k) = 'true'::jsonb from subscription_plans where id = entitled_plan(uid)), false) $$;
create function public.public_feature(uid uuid, k text) returns boolean language sql stable security definer set search_path = public as $$
  select k in ('remove_branding','video_embeds') and public.plan_feature(uid, k) $$;
create or replace function public.upload_limit(uid uuid) returns int language sql stable security definer set search_path = public as $$
  select coalesce((select image_limit from subscription_plans where id = entitled_plan(uid)), 0) $$;
create or replace function public.business_plan_value(uid uuid, col text) returns int language sql stable security definer set search_path = public as $$
  select coalesce((select case col when 'item_limit' then item_limit else images_per_item end from subscription_plans where id = entitled_plan(uid)), 0) $$;
create function public.plan_commission_bps(uid uuid) returns int language sql stable security definer set search_path = public as $$
  select coalesce((select transaction_fee_bps from subscription_plans where id = entitled_plan(uid)), 0) $$;
create function public.expire_subscriptions() returns void language sql security definer set search_path = public as $$
  update subscriptions set status = 'expired' where status in ('active','past_due','cancelled') and current_period_end <= now() $$;
create function public.my_entitlements() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p record; s record; st text;
begin
  if uid is null then return null; end if;
  select * into p from subscription_plans where id = entitled_plan(uid);
  select * into s from subscriptions where user_id = uid;
  st := case when s.id is null then 'free' when s.status in ('active','past_due','cancelled') and s.current_period_end <= now() then 'expired' else s.status end;
  return jsonb_build_object('plan_id', p.id, 'name', p.name, 'kind', p.kind, 'features', p.features, 'image_limit', p.image_limit, 'item_limit', p.item_limit,
    'images_per_item', p.images_per_item, 'status', st, 'billing_interval', s.billing_interval, 'period_end', s.current_period_end,
    'cancel_at_period_end', coalesce(s.cancel_at_period_end, false), 'sub_plan_id', s.plan_id, 'recurring', s.paystack_subscription_code is not null);
end $$;

-- ===== Plan enforcement in the database (cannot be bypassed through the API) =====
create function public.require_variations() returns trigger language plpgsql as $$
begin if not public.plan_feature(new.user_id, 'variations') then raise exception 'PLAN: Product variations and add-ons need a paid plan.'; end if; return new; end $$;
create trigger variants_need_plan before insert on public.business_item_variants for each row execute function public.require_variations();
create trigger addons_need_plan before insert on public.business_item_addons for each row execute function public.require_variations();
create function public.check_order_settings_plan() returns trigger language plpgsql as $$
begin
  if new.orders_enabled and (tg_op = 'INSERT' or not old.orders_enabled) and not public.plan_feature(new.user_id, 'cart_checkout') then raise exception 'PLAN: Cart and checkout need a paid plan.'; end if;
  if new.delivery_enabled and (tg_op = 'INSERT' or not old.delivery_enabled) and not public.plan_feature(new.user_id, 'delivery_options') then raise exception 'PLAN: Delivery options need the Business Growth plan.'; end if;
  if new.allow_online and (tg_op = 'INSERT' or not old.allow_online) and not public.plan_feature(new.user_id, 'online_payments') then raise exception 'PLAN: Online payments need a paid plan.'; end if;
  return new;
end $$;
create trigger order_settings_need_plan before insert or update on public.business_delivery_settings for each row execute function public.check_order_settings_plan();
create function public.check_template_plan() returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT' or new.template is distinct from old.template) and auth.uid() is not null
     and not coalesce((select features -> 'templates' ? new.template from subscription_plans where id = public.entitled_plan(new.user_id)), false) then
    raise exception 'PLAN: That template is part of Portfolio Pro.'; end if;
  return new;
end $$;
create trigger portfolio_template_plan before insert or update on public.portfolio_profiles for each row execute function public.check_template_plan();

-- Orders: cart/checkout, delivery and online payment are paid features. Wrap the Stage 4 function.
alter function public.place_order(text, uuid, jsonb, text, text, jsonb, boolean) rename to place_order_core;
revoke execute on function public.place_order_core(text, uuid, jsonb, text, text, jsonb, boolean) from public, anon, authenticated;
create function public.place_order(p_username text, p_key uuid, p_customer jsonb, p_fulfilment text, p_method text, p_lines jsonb, p_commit boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  select bp.user_id into uid from business_profiles bp join profiles pr on pr.user_id = bp.user_id where pr.username = lower(btrim(p_username)) and bp.published;
  if uid is not null then
    if not plan_feature(uid, 'cart_checkout') then raise exception 'ORDER: This business is not accepting online orders right now.'; end if;
    if p_fulfilment = 'delivery' and not plan_feature(uid, 'delivery_options') then raise exception 'ORDER: That delivery option is not available.'; end if;
    if p_method = 'paystack' and not plan_feature(uid, 'online_payments') then raise exception 'ORDER: That payment method is not available.'; end if;
  end if;
  return place_order_core(p_username, p_key, p_customer, p_fulfilment, p_method, p_lines, p_commit);
end $$;
grant execute on function public.place_order(text, uuid, jsonb, text, text, jsonb, boolean) to anon, authenticated;
-- Public page only offers what the plan allows.
create or replace view public.public_order_settings as
select s.user_id, (s.orders_enabled and public.plan_feature(s.user_id, 'cart_checkout')) as orders_enabled,
  (s.delivery_enabled and public.plan_feature(s.user_id, 'delivery_options')) as delivery_enabled, s.collection_enabled, s.delivery_fee,
  s.delivery_instructions, s.collection_instructions, s.allow_cash, s.allow_transfer, (s.allow_online and public.plan_feature(s.user_id, 'online_payments')) as allow_online
from public.business_delivery_settings s join public.business_profiles b on b.user_id = s.user_id where b.published;

-- Order payment settlement now also records the platform transaction (commission and gateway fee kept separate).
drop function public.settle_paystack(text, bigint, text, text, jsonb);
create function public.settle_paystack(p_ref text, p_amount_kobo bigint, p_currency text, p_event_id text, p_payload jsonb, p_fee_kobo bigint default 0, p_live boolean default false) returns text language plpgsql security definer set search_path = public as $$
declare pr record; o record; n int; v_bps int; v_comm bigint;
begin
  insert into webhook_events (provider, event_id, payload) values ('paystack', p_event_id, p_payload) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return 'duplicate'; end if;
  select * into pr from payment_records where provider_reference = p_ref for update;
  if not found then return 'unknown_reference'; end if;
  select * into o from orders where id = pr.order_id for update;
  if pr.status = 'paid' then return 'already_paid'; end if;
  if o.status = 'cancelled' then return 'order_cancelled'; end if;
  if p_amount_kobo <> round(o.total * 100) or upper(p_currency) <> o.currency then
    update payment_records set status = 'failed', provider_payload = p_payload where id = pr.id; return 'amount_mismatch'; end if;
  update payment_records set status = 'paid', provider_payload = p_payload, confirmed_at = now() where id = pr.id;
  update orders set payment_status = 'paid' where id = o.id;
  v_bps := plan_commission_bps(o.business_id); v_comm := round(p_amount_kobo * v_bps / 10000.0);
  insert into platform_transactions (order_id, business_id, gross_kobo, commission_bps, commission_kobo, gateway_fee_kobo, seller_net_kobo, currency, mode)
    values (o.id, o.business_id, p_amount_kobo, v_bps, v_comm, coalesce(p_fee_kobo, 0), p_amount_kobo - v_comm - coalesce(p_fee_kobo, 0), o.currency, case when p_live then 'live' else 'test' end) on conflict (order_id) do nothing;
  return 'paid';
end $$;
revoke execute on function public.settle_paystack(text, bigint, text, text, jsonb, bigint, boolean) from public, anon, authenticated;
grant execute on function public.settle_paystack(text, bigint, text, text, jsonb, bigint, boolean) to service_role;

-- ===== Subscription payment lifecycle (service role only, called by verified server routes) =====
create function public.start_subscription_payment(p_user uuid, p_plan text, p_interval text, p_reference text) returns bigint language plpgsql security definer set search_path = public as $$
declare pl record; acct text; amt bigint;
begin
  select * into pl from subscription_plans where id = p_plan and active;
  if not found then raise exception 'BILLING: That plan is not available.'; end if;
  amt := case p_interval when 'monthly' then pl.price_monthly_kobo when 'annual' then pl.price_annual_kobo end;
  if amt is null or amt <= 0 then raise exception 'BILLING: That plan has no price for that billing period.'; end if;
  select account_type into acct from profiles where user_id = p_user;
  if acct is null or (pl.kind = 'business') <> (acct = 'business') then raise exception 'BILLING: That plan is for a different account type.'; end if;
  insert into subscription_payments (user_id, plan_id, billing_interval, amount_kobo, reference) values (p_user, p_plan, p_interval, amt, p_reference);
  insert into subscriptions (user_id, plan_id, billing_interval, status) values (p_user, p_plan, p_interval, 'pending_payment')
    on conflict (user_id) do update set plan_id = excluded.plan_id, billing_interval = excluded.billing_interval, status = 'pending_payment'
    where subscriptions.status in ('pending_payment','expired');
  return amt;
end $$;
create function public.settle_subscription_payment(p_ref text, p_amount_kobo bigint, p_currency text, p_event_id text, p_payload jsonb, p_fee_kobo bigint default 0, p_customer_code text default null) returns text language plpgsql security definer set search_path = public as $$
declare pay record; sub record; n int; v_start timestamptz; v_end timestamptz; v_id uuid;
begin
  insert into payment_webhook_events (provider, event_id, event_type, payload) values ('paystack', p_event_id, 'subscription_charge', null) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return 'duplicate'; end if;
  select * into pay from subscription_payments where reference = p_ref for update;
  if not found then return 'unknown_reference'; end if;
  if pay.status = 'success' then return 'already_paid'; end if;
  if p_amount_kobo <> pay.amount_kobo or upper(p_currency) <> pay.currency then
    update subscription_payments set status = 'failed', failure_reason = 'amount_mismatch' where id = pay.id; return 'amount_mismatch'; end if;
  select * into sub from subscriptions where user_id = pay.user_id for update;
  v_start := now();
  if found and sub.status in ('active','past_due','cancelled') and sub.current_period_end > now() and sub.plan_id = pay.plan_id then v_start := sub.current_period_end; end if;
  v_end := v_start + case pay.billing_interval when 'monthly' then interval '1 month' else interval '1 year' end;
  insert into subscriptions (user_id, plan_id, billing_interval, status, current_period_start, current_period_end, paystack_customer_code)
    values (pay.user_id, pay.plan_id, pay.billing_interval, 'active', v_start, v_end, p_customer_code)
    on conflict (user_id) do update set plan_id = excluded.plan_id, billing_interval = excluded.billing_interval, status = 'active',
      current_period_start = excluded.current_period_start, current_period_end = excluded.current_period_end, cancel_at_period_end = false, cancelled_at = null,
      paystack_customer_code = coalesce(excluded.paystack_customer_code, subscriptions.paystack_customer_code)
    returning id into v_id;
  update subscription_payments set status = 'success', paid_at = now(), gateway_fee_kobo = p_fee_kobo, subscription_id = v_id, failure_reason = null where id = pay.id;
  return 'paid';
end $$;
create function public.fail_subscription_payment(p_ref text, p_reason text) returns void language sql security definer set search_path = public as $$
  update subscription_payments set status = 'failed', failure_reason = left(p_reason, 200) where reference = p_ref and status = 'pending' $$;
-- Recurring renewals created by Paystack itself (no reference of ours): matched by customer + plan code and amount-checked.
create function public.settle_renewal(p_customer_code text, p_plan_code text, p_ref text, p_amount_kobo bigint, p_currency text, p_event_id text, p_fee_kobo bigint default 0) returns text language plpgsql security definer set search_path = public as $$
declare sub record; pl record; n int; v_start timestamptz; v_end timestamptz; v_amt bigint;
begin
  insert into payment_webhook_events (provider, event_id, event_type) values ('paystack', p_event_id, 'subscription_renewal') on conflict do nothing;
  get diagnostics n = row_count; if n = 0 then return 'duplicate'; end if;
  select * into sub from subscriptions where paystack_customer_code = p_customer_code for update;
  if not found then return 'unknown_customer'; end if;
  select * into pl from subscription_plans where id = sub.plan_id;
  if p_plan_code is distinct from (case sub.billing_interval when 'monthly' then pl.paystack_plan_monthly else pl.paystack_plan_annual end) then return 'plan_mismatch'; end if;
  v_amt := case sub.billing_interval when 'monthly' then pl.price_monthly_kobo else pl.price_annual_kobo end;
  if p_amount_kobo <> v_amt or upper(p_currency) <> 'NGN' then return 'amount_mismatch'; end if;
  v_start := greatest(now(), coalesce(sub.current_period_end, now()));
  v_end := v_start + case sub.billing_interval when 'monthly' then interval '1 month' else interval '1 year' end;
  update subscriptions set status = 'active', current_period_start = v_start, current_period_end = v_end, cancel_at_period_end = false, cancelled_at = null where id = sub.id;
  insert into subscription_payments (user_id, subscription_id, plan_id, billing_interval, amount_kobo, reference, status, paid_at, gateway_fee_kobo)
    values (sub.user_id, sub.id, sub.plan_id, sub.billing_interval, p_amount_kobo, p_ref, 'success', now(), p_fee_kobo) on conflict (reference) do nothing;
  return 'renewed';
end $$;
create function public.mark_past_due(p_customer_code text) returns void language sql security definer set search_path = public as $$
  update subscriptions set status = 'past_due' where paystack_customer_code = p_customer_code and status = 'active' $$;
create function public.save_paystack_codes(p_customer_code text, p_subscription_code text, p_email_token text, p_email text) returns void language sql security definer set search_path = public as $$
  update subscriptions set paystack_subscription_code = p_subscription_code, paystack_email_token = p_email_token
   where paystack_customer_code = p_customer_code $$;

-- Owner actions
create function public.cancel_my_subscription() returns void language plpgsql security definer set search_path = public as $$
begin
  update subscriptions set status = 'cancelled', cancel_at_period_end = true, cancelled_at = now()
   where user_id = auth.uid() and status in ('active','past_due') and current_period_end > now();
  if not found then raise exception 'BILLING: There is no active subscription to cancel.'; end if;
end $$;
create function public.reactivate_my_subscription() returns void language plpgsql security definer set search_path = public as $$
begin
  update subscriptions set status = 'active', cancel_at_period_end = false, cancelled_at = null
   where user_id = auth.uid() and status = 'cancelled' and current_period_end > now() and paystack_subscription_code is null;
  if not found then raise exception 'BILLING: This subscription cannot be reactivated. Choose a plan to subscribe again.'; end if;
end $$;
create function public.request_custom_domain(p_domain text) returns void language plpgsql security definer set search_path = public as $$
declare d text := lower(btrim(p_domain));
begin
  if auth.uid() is null then raise exception 'BILLING: Sign in first.'; end if;
  if not plan_feature(auth.uid(), 'custom_domain') then raise exception 'BILLING: Custom domains are available on paid plans.'; end if;
  if d !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$' then raise exception 'BILLING: Enter a valid domain such as shop.example.com.'; end if;
  if exists (select 1 from custom_domains where domain = d and user_id <> auth.uid()) then raise exception 'BILLING: That domain is already connected to another account.'; end if;
  delete from custom_domains where user_id = auth.uid();
  insert into custom_domains (user_id, domain, verification_token) values (auth.uid(), d, replace(gen_random_uuid()::text, '-', ''));
end $$;
create function public.remove_custom_domain() returns void language sql security definer set search_path = public as $$ delete from custom_domains where user_id = auth.uid() $$;
-- Hostname -> username, only for verified domains whose owner still has a paid plan. Content is never deleted on downgrade; the domain just stops resolving.
create function public.resolve_domain(p_host text) returns text language sql stable security definer set search_path = public as $$
  select pr.username from custom_domains d join profiles pr on pr.user_id = d.user_id
   where d.domain = lower(p_host) and d.status = 'verified' and plan_feature(d.user_id, 'custom_domain') $$;

-- ===== Row Level Security =====
drop policy "plans readable" on public.subscription_plans;
alter table public.subscription_plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.subscription_payments enable row level security;
alter table public.payment_webhook_events enable row level security;
alter table public.platform_transactions enable row level security;
alter table public.custom_domains enable row level security;
alter table public.domain_verifications enable row level security;
create policy "anyone reads active plans" on public.subscription_plans for select to anon, authenticated using (active or public.is_admin());
create policy "admins manage plans" on public.subscription_plans for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "own subscription" on public.subscriptions for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "own subscription payments" on public.subscription_payments for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "seller reads own transactions" on public.platform_transactions for select to authenticated using (business_id = auth.uid() or public.is_admin());
create policy "own domain" on public.custom_domains for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "admins remove domains" on public.custom_domains for delete to authenticated using (public.is_admin());
create policy "own domain checks" on public.domain_verifications for select to authenticated using (exists (select 1 from public.custom_domains d where d.id = domain_id and (d.user_id = auth.uid() or public.is_admin())));
-- payment_webhook_events: no policies (service role only). No client can write subscriptions, payments, transactions or domains directly.

revoke execute on function public.start_subscription_payment, public.settle_subscription_payment, public.fail_subscription_payment, public.settle_renewal, public.mark_past_due, public.save_paystack_codes, public.plan_commission_bps from public, anon, authenticated;
grant execute on function public.start_subscription_payment, public.settle_subscription_payment, public.fail_subscription_payment, public.settle_renewal, public.mark_past_due, public.save_paystack_codes, public.plan_commission_bps to service_role;
revoke execute on function public.cancel_my_subscription, public.reactivate_my_subscription, public.request_custom_domain, public.remove_custom_domain, public.my_entitlements from public, anon;
grant execute on function public.cancel_my_subscription, public.reactivate_my_subscription, public.request_custom_domain, public.remove_custom_domain, public.my_entitlements to authenticated;
grant execute on function public.resolve_domain, public.public_feature to anon, authenticated;
