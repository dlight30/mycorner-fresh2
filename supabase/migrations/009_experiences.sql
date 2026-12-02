-- 009: Portfolio AND Business under one account.
-- Design:
--   * profiles.account_type is NEVER rewritten any more. It stays the user's FIRST experience and keeps its `username` / `category`.
--   * The other experience is activated later (activate_experience) and gets its own public address (second_username) and category (second_category).
--   * Generated columns portfolio_username / business_username give each experience's address without guessing which column holds it.
--   * profiles.active_experience only remembers which side of the dashboard the user last switched to. It grants nothing.
--   * Subscriptions become one row per (user, kind), so Portfolio and Business each have their own plan, limits and features.
-- Portfolio and Business content already live in separate tables (portfolio_* / business_*), so nothing is moved or merged.
-- Existing users: every value is back-filled so behaviour is unchanged until they activate a second experience.
begin;

-- ===== 1. profiles =====
alter table public.profiles add column active_experience text, add column second_username text, add column second_category text;
update public.profiles set active_experience = account_type;
alter table public.profiles alter column active_experience set not null;
alter table public.profiles add constraint profiles_active_experience_check check (active_experience in ('portfolio','business'));
alter table public.profiles add constraint profiles_second_username_valid check (second_username is null or (second_username ~ '^[a-z0-9_]{3,20}$'
  and second_username not in ('admin','api','login','signup','hq','onboarding','settings','app','www','support','order','pricing')));
alter table public.profiles add constraint profiles_second_pair check ((second_username is null) = (second_category is null)
  and (second_category is null or char_length(btrim(second_category)) between 2 and 60));
create unique index profiles_second_username_lower_key on public.profiles (lower(second_username)) where second_username is not null;
alter table public.profiles
  add column portfolio_username text generated always as (case when account_type = 'portfolio' then username else second_username end) stored,
  add column business_username  text generated always as (case when account_type = 'business'  then username else second_username end) stored;
create index profiles_portfolio_username on public.profiles (portfolio_username);
create index profiles_business_username on public.profiles (business_username);

-- Guard: users cannot rewrite account_type / usernames / active experience with a direct API call (only the RPCs below may), and an address
-- can never be claimed twice across the two username columns.
create function public.profiles_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then new.second_username := null; new.second_category := null; end if;
    new.active_experience := new.account_type;
  elsif auth.uid() is not null and coalesce(current_setting('app.experience_write', true), '') <> '1' then
    if new.account_type is distinct from old.account_type or new.username is distinct from old.username
       or new.second_username is distinct from old.second_username or new.active_experience is distinct from old.active_experience then
      raise exception 'EXPERIENCE: Those account fields can only be changed from the dashboard.'; end if;
  end if;
  if tg_op = 'INSERT' or new.username is distinct from old.username or new.second_username is distinct from old.second_username then
    if new.second_username is not null and lower(new.second_username) = lower(new.username) then raise exception 'EXPERIENCE: Choose a different address for the second page.'; end if;
    if exists (select 1 from public.profiles o where o.user_id <> new.user_id and (lower(o.username) = lower(new.username) or lower(o.second_username) = lower(new.username)
         or (new.second_username is not null and lower(o.username) = lower(new.second_username)))) then raise exception 'EXPERIENCE: That username is taken. Try another.'; end if;
  end if;
  return new;
end $$;
create trigger profiles_guard before insert or update on public.profiles for each row execute function public.profiles_guard();

create function public.has_experience(uid uuid, p_kind text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select account_type = p_kind or second_username is not null from profiles where user_id = uid), false) $$;

create function public.activate_experience(p_kind text, p_username text, p_category text) returns void language plpgsql security definer set search_path = public as $$
declare pr record; u text := lower(btrim(coalesce(p_username, ''))); c text := btrim(coalesce(p_category, ''));
begin
  if auth.uid() is null then raise exception 'EXPERIENCE: Sign in first.'; end if;
  select * into pr from profiles where user_id = auth.uid();
  if not found then raise exception 'EXPERIENCE: Finish setting up your account first.'; end if;
  if p_kind not in ('portfolio','business') then raise exception 'EXPERIENCE: Unknown experience.'; end if;
  if pr.account_type = p_kind or pr.second_username is not null then raise exception 'EXPERIENCE: That side of your account is already active.'; end if;
  if char_length(c) not between 2 and 60 then raise exception 'EXPERIENCE: Enter a category of 2 to 60 characters.'; end if;
  if u !~ '^[a-z0-9_]{3,20}$' then raise exception 'EXPERIENCE: Username must be 3 to 20 characters: lowercase letters, numbers or underscores.'; end if;
  perform set_config('app.experience_write', '1', true);
  begin
    update profiles set second_username = u, second_category = c, active_experience = p_kind where user_id = auth.uid();
  exception when unique_violation then raise exception 'EXPERIENCE: That username is taken. Try another.';
            when check_violation then raise exception 'EXPERIENCE: That username is reserved or invalid. Try another.';
  end;
end $$;

create function public.switch_experience(p_kind text) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'EXPERIENCE: Sign in first.'; end if;
  if p_kind not in ('portfolio','business') or not has_experience(auth.uid(), p_kind) then raise exception 'EXPERIENCE: Activate that side of your account first.'; end if;
  perform set_config('app.experience_write', '1', true);
  update profiles set active_experience = p_kind where user_id = auth.uid();
end $$;

-- ===== 2. subscriptions: one per (user, kind) =====
alter table public.subscriptions add column kind text;
update public.subscriptions s set kind = (select p.kind from public.subscription_plans p where p.id = s.plan_id);
alter table public.subscriptions alter column kind set not null;
alter table public.subscriptions add constraint subscriptions_kind_check check (kind in ('portfolio','business'));
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.subscriptions'::regclass and contype = 'u'
           and (select array_agg(attname::text) from pg_attribute where attrelid = conrelid and attnum = any (conkey)) = array['user_id']
  loop execute format('alter table public.subscriptions drop constraint %I', c); end loop;
end $$;
alter table public.subscriptions add constraint subscriptions_user_kind_key unique (user_id, kind);
-- kind always follows the plan, so a Business plan can never sit in a Portfolio slot.
create function public.subscriptions_set_kind() returns trigger language plpgsql as $$
begin new.kind := (select kind from public.subscription_plans where id = new.plan_id); return new; end $$;
create trigger subscriptions_set_kind before insert or update of plan_id on public.subscriptions for each row execute function public.subscriptions_set_kind();

-- ===== 3. Entitlements are now per experience =====
create function public.entitled_plan(uid uuid, p_kind text) returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select s.plan_id from subscriptions s where s.user_id = uid and s.kind = p_kind and s.status in ('active','past_due','cancelled') and s.current_period_end > now()),
    p_kind || '_free') $$;
create function public.plan_feature(uid uuid, k text, p_kind text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select (features -> k) = 'true'::jsonb from subscription_plans where id = entitled_plan(uid, p_kind)), false) $$;
create function public.public_feature(uid uuid, k text, p_kind text) returns boolean language sql stable security definer set search_path = public as $$
  select k in ('remove_branding','video_embeds') and public.plan_feature(uid, k, p_kind) $$;
grant execute on function public.public_feature(uuid, text, text) to anon, authenticated;
-- Same signatures as before; each of these only ever concerned one experience.
create or replace function public.upload_limit(uid uuid) returns int language sql stable security definer set search_path = public as $$
  select coalesce((select image_limit from subscription_plans where id = entitled_plan(uid, 'portfolio')), 0) $$;
create or replace function public.business_plan_value(uid uuid, col text) returns int language sql stable security definer set search_path = public as $$
  select coalesce((select case col when 'item_limit' then item_limit else images_per_item end from subscription_plans where id = entitled_plan(uid, 'business')), 0) $$;
create or replace function public.plan_commission_bps(uid uuid) returns int language sql stable security definer set search_path = public as $$
  select coalesce((select transaction_fee_bps from subscription_plans where id = entitled_plan(uid, 'business')), 0) $$;

drop function public.my_entitlements();
create function public.my_entitlements(p_kind text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p record; s record; st text;
begin
  if uid is null or p_kind not in ('portfolio','business') then return null; end if;
  select * into p from subscription_plans where id = entitled_plan(uid, p_kind);
  select * into s from subscriptions where user_id = uid and kind = p_kind;
  st := case when s.id is null then 'free' when s.status in ('active','past_due','cancelled') and s.current_period_end <= now() then 'expired' else s.status end;
  return jsonb_build_object('plan_id', p.id, 'name', p.name, 'kind', p.kind, 'features', p.features, 'image_limit', p.image_limit, 'item_limit', p.item_limit,
    'images_per_item', p.images_per_item, 'status', st, 'billing_interval', s.billing_interval, 'period_end', s.current_period_end,
    'cancel_at_period_end', coalesce(s.cancel_at_period_end, false), 'sub_plan_id', s.plan_id, 'recurring', s.paystack_subscription_code is not null);
end $$;
revoke execute on function public.my_entitlements(text) from public, anon; grant execute on function public.my_entitlements(text) to authenticated;

-- ===== 4. Database-enforced plan checks now name their experience =====
create or replace function public.require_variations() returns trigger language plpgsql as $$
begin if not public.plan_feature(new.user_id, 'variations', 'business') then raise exception 'PLAN: Product variations and add-ons need a paid plan.'; end if; return new; end $$;
create or replace function public.check_order_settings_plan() returns trigger language plpgsql as $$
begin
  if new.orders_enabled and (tg_op = 'INSERT' or not old.orders_enabled) and not public.plan_feature(new.user_id, 'cart_checkout', 'business') then raise exception 'PLAN: Cart and checkout need a paid plan.'; end if;
  if new.delivery_enabled and (tg_op = 'INSERT' or not old.delivery_enabled) and not public.plan_feature(new.user_id, 'delivery_options', 'business') then raise exception 'PLAN: Delivery options need the Business Growth plan.'; end if;
  if new.allow_online and (tg_op = 'INSERT' or not old.allow_online) and not public.plan_feature(new.user_id, 'online_payments', 'business') then raise exception 'PLAN: Online payments need a paid plan.'; end if;
  return new;
end $$;
create or replace function public.check_template_plan() returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT' or new.template is distinct from old.template) and auth.uid() is not null
     and not coalesce((select features -> 'templates' ? new.template from subscription_plans where id = public.entitled_plan(new.user_id, 'portfolio')), false) then
    raise exception 'PLAN: That template is part of Portfolio Pro.'; end if;
  return new;
end $$;
create or replace function public.check_business_template_plan() returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT' or new.template is distinct from old.template) and auth.uid() is not null and new.template <> 'classic'
     and not coalesce((select features -> 'templates' ? new.template from subscription_plans where id = public.entitled_plan(new.user_id, 'business')), false) then
    raise exception 'PLAN: That template is part of Business Pro.'; end if;
  return new;
end $$;

create or replace view public.public_order_settings as
select s.user_id, (s.orders_enabled and public.plan_feature(s.user_id, 'cart_checkout', 'business')) as orders_enabled,
  (s.delivery_enabled and public.plan_feature(s.user_id, 'delivery_options', 'business')) as delivery_enabled, s.collection_enabled, s.delivery_fee,
  s.delivery_instructions, s.collection_instructions, s.allow_cash, s.allow_transfer, (s.allow_online and public.plan_feature(s.user_id, 'online_payments', 'business')) as allow_online
from public.business_delivery_settings s join public.business_profiles b on b.user_id = s.user_id where b.published;

-- ===== 5. Public addresses: each experience is served at its own address =====
create or replace view public.public_portfolios as
select pp.user_id, pr.portfolio_username as username, pp.display_name, pp.title, pp.bio, pp.category, pp.location, pp.avatar_path,
  case when pp.show_contact then pp.contact_email end as contact_email,
  case when pp.show_contact then pp.phone end as phone,
  pp.website, pp.socials, pp.template
from public.portfolio_profiles pp join public.profiles pr on pr.user_id = pp.user_id
where pp.published and pr.portfolio_username is not null;
create or replace view public.public_businesses as
select b.user_id, pr.business_username as username, b.name, b.category, b.description, b.logo_path, b.cover_path, b.location,
  case when b.show_contact then b.contact_email end as contact_email,
  case when b.show_contact then b.phone end as phone,
  b.whatsapp, b.socials, b.opening_hours, b.currency, b.template, b.brand
from public.business_profiles b join public.profiles pr on pr.user_id = b.user_id where b.published and pr.business_username is not null;

-- Ordering: the shop address is the BUSINESS address. These two functions are large, so they are patched in place and the patch FAILS LOUDLY if the text is not found.
do $$ declare def text; begin
  def := pg_get_functiondef('public.place_order_core(text, uuid, jsonb, text, text, jsonb, boolean)'::regprocedure);
  if position('where pr.username = lower(btrim(p_username)) and bp.published' in def) = 0 then raise exception 'place_order_core: expected text not found'; end if;
  execute replace(def, 'where pr.username = lower(btrim(p_username)) and bp.published', 'where pr.business_username = lower(btrim(p_username)) and bp.published');
  def := pg_get_functiondef('public.get_order(text, text)'::regprocedure);
  if position('''username'', pr.username)' in def) = 0 then raise exception 'get_order: expected text not found'; end if;
  execute replace(def, '''username'', pr.username)', '''username'', pr.business_username)');
end $$;
create or replace function public.place_order(p_username text, p_key uuid, p_customer jsonb, p_fulfilment text, p_method text, p_lines jsonb, p_commit boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  select bp.user_id into uid from business_profiles bp join profiles pr on pr.user_id = bp.user_id where pr.business_username = lower(btrim(p_username)) and bp.published;
  if uid is not null then
    if not plan_feature(uid, 'cart_checkout', 'business') then raise exception 'ORDER: This business is not accepting online orders right now.'; end if;
    if p_fulfilment = 'delivery' and not plan_feature(uid, 'delivery_options', 'business') then raise exception 'ORDER: That delivery option is not available.'; end if;
    if p_method = 'paystack' and not plan_feature(uid, 'online_payments', 'business') then raise exception 'ORDER: That payment method is not available.'; end if;
  end if;
  return place_order_core(p_username, p_key, p_customer, p_fulfilment, p_method, p_lines, p_commit);
end $$;

-- ===== 6. Custom domains remember which experience they serve =====
alter table public.custom_domains add column kind text;
update public.custom_domains d set kind = (select account_type from public.profiles p where p.user_id = d.user_id);
update public.custom_domains set kind = 'portfolio' where kind is null;
alter table public.custom_domains alter column kind set not null, add constraint custom_domains_kind_check check (kind in ('portfolio','business'));
drop function public.request_custom_domain(text);
create function public.request_custom_domain(p_domain text, p_kind text) returns void language plpgsql security definer set search_path = public as $$
declare d text := lower(btrim(p_domain));
begin
  if auth.uid() is null then raise exception 'BILLING: Sign in first.'; end if;
  if p_kind not in ('portfolio','business') or not has_experience(auth.uid(), p_kind) then raise exception 'BILLING: Activate that side of your account first.'; end if;
  if not plan_feature(auth.uid(), 'custom_domain', p_kind) then raise exception 'BILLING: Custom domains are available on paid plans.'; end if;
  if d !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$' then raise exception 'BILLING: Enter a valid domain such as shop.example.com.'; end if;
  if exists (select 1 from custom_domains where domain = d and user_id <> auth.uid()) then raise exception 'BILLING: That domain is already connected to another account.'; end if;
  delete from custom_domains where user_id = auth.uid();
  insert into custom_domains (user_id, domain, verification_token, kind) values (auth.uid(), d, replace(gen_random_uuid()::text, '-', ''), p_kind);
end $$;
revoke execute on function public.request_custom_domain(text, text) from public, anon; grant execute on function public.request_custom_domain(text, text) to authenticated;
create or replace function public.resolve_domain(p_host text) returns text language sql stable security definer set search_path = public as $$
  select case d.kind when 'portfolio' then pr.portfolio_username else pr.business_username end
    from custom_domains d join profiles pr on pr.user_id = d.user_id
   where d.domain = lower(p_host) and d.status = 'verified' and plan_feature(d.user_id, 'custom_domain', d.kind) $$;

-- ===== 7. Subscription payment lifecycle, per experience =====
create or replace function public.start_subscription_payment(p_user uuid, p_plan text, p_interval text, p_reference text) returns bigint language plpgsql security definer set search_path = public as $$
declare pl record; amt bigint;
begin
  select * into pl from subscription_plans where id = p_plan and active;
  if not found then raise exception 'BILLING: That plan is not available.'; end if;
  amt := case p_interval when 'monthly' then pl.price_monthly_kobo when 'annual' then pl.price_annual_kobo end;
  if amt is null or amt <= 0 then raise exception 'BILLING: That plan has no price for that billing period.'; end if;
  if not has_experience(p_user, pl.kind) then raise exception 'BILLING: Activate the % side of your account before choosing that plan.', pl.kind; end if;
  insert into subscription_payments (user_id, plan_id, billing_interval, amount_kobo, reference) values (p_user, p_plan, p_interval, amt, p_reference);
  insert into subscriptions (user_id, kind, plan_id, billing_interval, status) values (p_user, pl.kind, p_plan, p_interval, 'pending_payment')
    on conflict (user_id, kind) do update set plan_id = excluded.plan_id, billing_interval = excluded.billing_interval, status = 'pending_payment'
    where subscriptions.status in ('pending_payment','expired');
  return amt;
end $$;
create or replace function public.settle_subscription_payment(p_ref text, p_amount_kobo bigint, p_currency text, p_event_id text, p_payload jsonb, p_fee_kobo bigint default 0, p_customer_code text default null) returns text language plpgsql security definer set search_path = public as $$
declare pay record; sub record; n int; v_start timestamptz; v_end timestamptz; v_id uuid; v_kind text;
begin
  insert into payment_webhook_events (provider, event_id, event_type, payload) values ('paystack', p_event_id, 'subscription_charge', null) on conflict do nothing;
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
  insert into subscriptions (user_id, kind, plan_id, billing_interval, status, current_period_start, current_period_end, paystack_customer_code)
    values (pay.user_id, v_kind, pay.plan_id, pay.billing_interval, 'active', v_start, v_end, p_customer_code)
    on conflict (user_id, kind) do update set plan_id = excluded.plan_id, billing_interval = excluded.billing_interval, status = 'active',
      current_period_start = excluded.current_period_start, current_period_end = excluded.current_period_end, cancel_at_period_end = false, cancelled_at = null,
      paystack_customer_code = coalesce(excluded.paystack_customer_code, subscriptions.paystack_customer_code)
    returning id into v_id;
  update subscription_payments set status = 'success', paid_at = now(), gateway_fee_kobo = p_fee_kobo, subscription_id = v_id, failure_reason = null where id = pay.id;
  return 'paid';
end $$;
-- One Paystack customer can now hold two subscriptions (one per experience), so renewals are matched by customer AND plan code.
create or replace function public.settle_renewal(p_customer_code text, p_plan_code text, p_ref text, p_amount_kobo bigint, p_currency text, p_event_id text, p_fee_kobo bigint default 0) returns text language plpgsql security definer set search_path = public as $$
declare sub record; pl record; n int; v_start timestamptz; v_end timestamptz; v_amt bigint;
begin
  insert into payment_webhook_events (provider, event_id, event_type) values ('paystack', p_event_id, 'subscription_renewal') on conflict do nothing;
  get diagnostics n = row_count; if n = 0 then return 'duplicate'; end if;
  select s.* into sub from subscriptions s join subscription_plans p on p.id = s.plan_id
   where s.paystack_customer_code = p_customer_code
     and p_plan_code = case s.billing_interval when 'monthly' then p.paystack_plan_monthly else p.paystack_plan_annual end
   for update of s;
  if not found then
    if exists (select 1 from subscriptions where paystack_customer_code = p_customer_code) then return 'plan_mismatch'; end if;
    return 'unknown_customer';
  end if;
  select * into pl from subscription_plans where id = sub.plan_id;
  v_amt := case sub.billing_interval when 'monthly' then pl.price_monthly_kobo else pl.price_annual_kobo end;
  if p_amount_kobo <> v_amt or upper(p_currency) <> 'NGN' then return 'amount_mismatch'; end if;
  v_start := greatest(now(), coalesce(sub.current_period_end, now()));
  v_end := v_start + case sub.billing_interval when 'monthly' then interval '1 month' else interval '1 year' end;
  update subscriptions set status = 'active', current_period_start = v_start, current_period_end = v_end, cancel_at_period_end = false, cancelled_at = null where id = sub.id;
  insert into subscription_payments (user_id, subscription_id, plan_id, billing_interval, amount_kobo, reference, status, paid_at, gateway_fee_kobo)
    values (sub.user_id, sub.id, sub.plan_id, sub.billing_interval, p_amount_kobo, p_ref, 'success', now(), p_fee_kobo) on conflict (reference) do nothing;
  return 'renewed';
end $$;
drop function public.mark_past_due(text);
create function public.mark_past_due(p_customer_code text, p_subscription_code text default null) returns void language sql security definer set search_path = public as $$
  update subscriptions set status = 'past_due' where status = 'active' and (
    (p_subscription_code is not null and paystack_subscription_code = p_subscription_code)
    or (p_subscription_code is null and paystack_customer_code = p_customer_code and (select count(*) from subscriptions x where x.paystack_customer_code = p_customer_code) = 1)) $$;
drop function public.save_paystack_codes(text, text, text, text);
create function public.save_paystack_codes(p_customer_code text, p_subscription_code text, p_email_token text, p_email text, p_plan_code text default null) returns void language sql security definer set search_path = public as $$
  update subscriptions s set paystack_subscription_code = p_subscription_code, paystack_email_token = p_email_token
    from subscription_plans pl
   where pl.id = s.plan_id and s.paystack_customer_code = p_customer_code and (
     (p_plan_code is not null and p_plan_code = case s.billing_interval when 'monthly' then pl.paystack_plan_monthly else pl.paystack_plan_annual end)
     or (p_plan_code is null and (select count(*) from subscriptions x where x.paystack_customer_code = p_customer_code) = 1)) $$;
revoke execute on function public.mark_past_due(text, text), public.save_paystack_codes(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.mark_past_due(text, text), public.save_paystack_codes(text, text, text, text, text) to service_role;

drop function public.cancel_my_subscription();
create function public.cancel_my_subscription(p_kind text) returns void language plpgsql security definer set search_path = public as $$
begin
  update subscriptions set status = 'cancelled', cancel_at_period_end = true, cancelled_at = now()
   where user_id = auth.uid() and kind = p_kind and status in ('active','past_due') and current_period_end > now();
  if not found then raise exception 'BILLING: There is no active subscription to cancel.'; end if;
end $$;
drop function public.reactivate_my_subscription();
create function public.reactivate_my_subscription(p_kind text) returns void language plpgsql security definer set search_path = public as $$
begin
  update subscriptions set status = 'active', cancel_at_period_end = false, cancelled_at = null
   where user_id = auth.uid() and kind = p_kind and status = 'cancelled' and current_period_end > now() and paystack_subscription_code is null;
  if not found then raise exception 'BILLING: This subscription cannot be reactivated. Choose a plan to subscribe again.'; end if;
end $$;
revoke execute on function public.cancel_my_subscription(text), public.reactivate_my_subscription(text), public.activate_experience(text, text, text), public.switch_experience(text), public.has_experience(uuid, text) from public, anon;
grant execute on function public.cancel_my_subscription(text), public.reactivate_my_subscription(text), public.activate_experience(text, text, text), public.switch_experience(text), public.has_experience(uuid, text) to authenticated;
grant execute on function public.has_experience(uuid, text) to service_role;

-- ===== 8. Retire the single-experience helpers (every caller above now names its experience) =====
drop function public.public_feature(uuid, text);
drop function public.plan_feature(uuid, text);
drop function public.entitled_plan(uuid);

commit;
