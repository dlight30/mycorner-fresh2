-- 011_promotions.sql: limited-time promotional pricing.
-- Design rules:
--   * subscription_plans prices are NEVER touched. A promotion is a separate row with its own price and a fixed deadline (ends_at).
--   * The deadline is stored in the database, so refreshing a page cannot reset it, and the server (not the browser) decides the charge.
--   * Once ends_at passes, the promotion stops matching and every price is the normal plan price again. No cron job is needed.
--   * start_subscription_payment charges the promotional amount only while a promotion is running, and records which one.
--   * The promotion applies to the first payment of a new or returning subscriber (not to someone with a paid period still running),
--     and is charged as a one-off amount WITHOUT a Paystack recurring plan, so it can never be overridden by the plan's full price.
--   * Nothing is seeded. Create promotions yourself (admin page /admin/promotions, or the SQL example at the bottom).

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  description text check (description is null or char_length(description) <= 200),
  plan_id text not null references public.subscription_plans(id),
  billing_interval text not null check (billing_interval in ('monthly','annual')),
  promo_price_kobo bigint not null check (promo_price_kobo > 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index promotions_running on public.promotions (plan_id, billing_interval, ends_at) where active;
alter table public.subscription_payments add column promotion_id uuid references public.promotions(id) on delete set null;

-- Integrity: the promo must be cheaper than the regular price, two live promos cannot overlap for the same plan and period,
-- and once created only `active` can change (so a deadline or price cannot be quietly moved after customers have seen it).
create function public.promotions_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare reg bigint;
begin
  if tg_op = 'UPDATE' then
    if (new.name, new.description, new.plan_id, new.billing_interval, new.promo_price_kobo, new.starts_at, new.ends_at)
       is distinct from (old.name, old.description, old.plan_id, old.billing_interval, old.promo_price_kobo, old.starts_at, old.ends_at)
    then raise exception 'PROMO: A promotion cannot be edited. End it and create a new one.'; end if;
    return new;
  end if;
  select case new.billing_interval when 'monthly' then price_monthly_kobo else price_annual_kobo end into reg from subscription_plans where id = new.plan_id;
  if reg is null or new.promo_price_kobo >= reg then raise exception 'PROMO: The promotional price must be lower than the regular price.'; end if;
  if new.active and exists (select 1 from promotions p where p.active and p.plan_id = new.plan_id and p.billing_interval = new.billing_interval
       and tstzrange(p.starts_at, p.ends_at) && tstzrange(new.starts_at, new.ends_at))
  then raise exception 'PROMO: Another promotion already covers that plan and period at those dates.'; end if;
  return new;
end $$;
create trigger promotions_guard_t before insert or update on public.promotions for each row execute function public.promotions_guard();

alter table public.promotions enable row level security;
create policy "admin reads promotions" on public.promotions for select to authenticated using (public.is_admin());
create policy "admin creates promotions" on public.promotions for insert to authenticated with check (public.is_admin());
create policy "admin ends promotions" on public.promotions for update to authenticated using (public.is_admin()) with check (public.is_admin());
-- No delete policy: promotions stay on record for payment history.

-- The ONE definition of "what promotion applies to this person right now". Used by checkout.
create function public.promo_for(p_user uuid, p_plan text, p_interval text) returns public.promotions language sql stable security definer set search_path = public as $$
  select pr.* from promotions pr join subscription_plans pl on pl.id = pr.plan_id
   where pr.plan_id = p_plan and pr.billing_interval = p_interval and pr.active and pl.active
     and now() >= pr.starts_at and now() < pr.ends_at
     and pr.promo_price_kobo < (case p_interval when 'monthly' then pl.price_monthly_kobo else pl.price_annual_kobo end)
     and not exists (select 1 from subscriptions s where s.user_id = p_user and s.kind = pl.kind and s.status in ('active','past_due','cancelled') and s.current_period_end > now())
   order by pr.promo_price_kobo limit 1
$$;
revoke execute on function public.promo_for(uuid, text, text) from public, anon, authenticated;
grant execute on function public.promo_for(uuid, text, text) to service_role;

-- What the pricing / billing pages display: only running promotions. Signed-in people see only those they could actually get.
create function public.active_promotions() returns table (id uuid, name text, description text, plan_id text, plan_name text, kind text, billing_interval text,
  promo_price_kobo bigint, regular_price_kobo bigint, starts_at timestamptz, ends_at timestamptz, server_now timestamptz)
language sql stable security definer set search_path = public as $$
  select pr.id, pr.name, pr.description, pr.plan_id, pl.name, pl.kind, pr.billing_interval, pr.promo_price_kobo,
         case pr.billing_interval when 'monthly' then pl.price_monthly_kobo else pl.price_annual_kobo end, pr.starts_at, pr.ends_at, now()
    from promotions pr join subscription_plans pl on pl.id = pr.plan_id
   where pr.active and pl.active and now() >= pr.starts_at and now() < pr.ends_at
     and pr.promo_price_kobo < (case pr.billing_interval when 'monthly' then pl.price_monthly_kobo else pl.price_annual_kobo end)
     and (auth.uid() is null or not exists (select 1 from subscriptions s where s.user_id = auth.uid() and s.kind = pl.kind and s.status in ('active','past_due','cancelled') and s.current_period_end > now()))
   order by pr.ends_at, pl.sort_order
$$;
grant execute on function public.active_promotions() to anon, authenticated;

-- Checkout: identical to the 009 version except the amount. Regular price unless a promotion is running for this person.
create or replace function public.start_subscription_payment(p_user uuid, p_plan text, p_interval text, p_reference text) returns bigint language plpgsql security definer set search_path = public as $$
declare pl record; amt bigint; pm public.promotions;
begin
  select * into pl from subscription_plans where id = p_plan and active;
  if not found then raise exception 'BILLING: That plan is not available.'; end if;
  amt := case p_interval when 'monthly' then pl.price_monthly_kobo when 'annual' then pl.price_annual_kobo end;
  if amt is null or amt <= 0 then raise exception 'BILLING: That plan has no price for that billing period.'; end if;
  if not has_experience(p_user, pl.kind) then raise exception 'BILLING: Activate the % side of your account before choosing that plan.', pl.kind; end if;
  pm := public.promo_for(p_user, p_plan, p_interval);
  if pm.id is not null then amt := pm.promo_price_kobo; end if;
  insert into subscription_payments (user_id, plan_id, billing_interval, amount_kobo, reference, promotion_id) values (p_user, p_plan, p_interval, amt, p_reference, pm.id);
  insert into subscriptions (user_id, kind, plan_id, billing_interval, status) values (p_user, pl.kind, p_plan, p_interval, 'pending_payment')
    on conflict (user_id, kind) do update set plan_id = excluded.plan_id, billing_interval = excluded.billing_interval, status = 'pending_payment'
    where subscriptions.status in ('pending_payment','expired');
  return amt;
end $$;

-- Example (run yourself when you really have an offer; do not run as-is). Nigerian time is UTC+1:
-- insert into public.promotions (name, plan_id, billing_interval, promo_price_kobo, starts_at, ends_at)
-- values ('Launch offer', 'portfolio_pro', 'annual', 4000000, '2026-12-01 00:00:00+01', '2026-12-31 23:59:59+01');
