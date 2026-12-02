-- Template library: three new portfolio templates (brief = free, aperture and index = premium).
-- Only the allowed-values check and the plan entitlements change. Existing rows, the plan trigger and the public view are untouched.

do $$ declare c text; begin
  for c in select conname from pg_constraint
           where conrelid = 'public.portfolio_profiles'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%template%'
  loop execute format('alter table public.portfolio_profiles drop constraint %I', c); end loop;
end $$;

alter table public.portfolio_profiles add constraint portfolio_profiles_template_check
  check (template in ('gallery','showcase','editorial','brief','aperture','index'));

-- Add ids to each plan's list without duplicating or removing anything an admin already set.
create function pg_temp.add_templates(f jsonb, extra jsonb) returns jsonb language sql as $$
  select jsonb_set(coalesce(f, '{}'::jsonb), '{templates}',
    (select coalesce(jsonb_agg(v order by v), '[]'::jsonb) from (select distinct jsonb_array_elements_text(coalesce(f -> 'templates', '[]'::jsonb) || extra) as v) t));
$$;
update public.subscription_plans set features = pg_temp.add_templates(features, '["brief"]'::jsonb) where id = 'portfolio_free';
update public.subscription_plans set features = pg_temp.add_templates(features, '["brief","aperture","index"]'::jsonb) where id = 'portfolio_pro';
