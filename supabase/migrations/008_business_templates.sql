-- Template expansion (batch 2): business templates + brand styles, two new portfolio templates, two new business categories.
-- Additive and idempotent where it can be. Existing rows keep working: every business starts on 'classic', every portfolio keeps its template.

-- 1. Portfolio: allow the two new templates (folio = free, bento = premium).
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.portfolio_profiles'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%template%'
  loop execute format('alter table public.portfolio_profiles drop constraint %I', c); end loop;
end $$;
alter table public.portfolio_profiles add constraint portfolio_profiles_template_check
  check (template in ('gallery','showcase','editorial','brief','aperture','index','folio','bento'));

-- 2. Business: two new categories (barbershops/salons, real estate).
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.business_profiles'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%Food and restaurants%'
  loop execute format('alter table public.business_profiles drop constraint %I', c); end loop;
end $$;
alter table public.business_profiles add constraint business_profiles_category_check
  check (category in ('Food and restaurants','Fashion and clothing','Beauty and cosmetics','Barbershops and salons','Electronics','Retail and general shopping','Digital products','Events and entertainment','Home and lifestyle','Professional services','Real estate','Other'));

-- 3. Business template + brand customisation. brand = { style, accent, font, radius }, validated here so nothing unexpected can reach the page's CSS.
create function public.valid_brand(b jsonb) returns boolean language sql immutable as $$
  select case when jsonb_typeof(b) = 'object' then
        not exists (select 1 from jsonb_object_keys(b) k where k not in ('style','accent','font','radius'))
    and (not b ? 'style'  or b ->> 'style'  in ('ember','noir','sage','ocean','blush','midnight','sand','mono'))
    and (not b ? 'accent' or b ->> 'accent' ~ '^#[0-9a-fA-F]{6}$')
    and (not b ? 'font'   or b ->> 'font'   in ('sans','serif','display'))
    and (not b ? 'radius' or b ->> 'radius' in ('sharp','soft','round'))
  else false end
$$;
alter table public.business_profiles add column template text not null default 'classic' check (template in ('classic','savour','trade','atelier','glow'));
alter table public.business_profiles add column brand jsonb not null default '{}'::jsonb check (public.valid_brand(brand));

-- 4. Plan gating, enforced in the database like portfolio templates. 'classic' is always allowed so every account has a valid starting point.
create function public.check_business_template_plan() returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT' or new.template is distinct from old.template) and auth.uid() is not null and new.template <> 'classic'
     and not coalesce((select features -> 'templates' ? new.template from subscription_plans where id = public.entitled_plan(new.user_id)), false) then
    raise exception 'PLAN: That template is part of Business Pro.'; end if;
  return new;
end $$;
create trigger business_template_plan before insert or update on public.business_profiles for each row execute function public.check_business_template_plan();

-- 5. Entitlements: add ids to each plan's list without removing anything an admin already set.
create or replace function pg_temp.add_templates(f jsonb, extra jsonb) returns jsonb language sql as $$
  select jsonb_set(coalesce(f, '{}'::jsonb), '{templates}',
    (select coalesce(jsonb_agg(v order by v), '[]'::jsonb) from (select distinct jsonb_array_elements_text(coalesce(f -> 'templates', '[]'::jsonb) || extra) as v) t));
$$;
update public.subscription_plans set features = pg_temp.add_templates(features, '["folio"]'::jsonb) where id = 'portfolio_free';
update public.subscription_plans set features = pg_temp.add_templates(features, '["folio","bento"]'::jsonb) where id = 'portfolio_pro';
update public.subscription_plans set features = pg_temp.add_templates(features, '["classic","savour","trade"]'::jsonb) where id = 'business_free';
update public.subscription_plans set features = pg_temp.add_templates(features, '["classic","savour","trade","atelier","glow"]'::jsonb) where id in ('business_pro','business_growth');

-- 6. Public view: same columns as before, template and brand appended (CREATE OR REPLACE may only add columns at the end).
create or replace view public.public_businesses as
select b.user_id, pr.username, b.name, b.category, b.description, b.logo_path, b.cover_path, b.location,
  case when b.show_contact then b.contact_email end as contact_email,
  case when b.show_contact then b.phone end as phone,
  b.whatsapp, b.socials, b.opening_hours, b.currency, b.template, b.brand
from public.business_profiles b join public.profiles pr on pr.user_id = b.user_id where b.published;
grant select on public.public_businesses to anon, authenticated;
