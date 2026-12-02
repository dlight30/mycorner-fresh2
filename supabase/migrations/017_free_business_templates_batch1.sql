-- Business template library, batch 1: four new FREE templates (fade, keystone, occasion, thread).
-- Same shape as 008: only the allowed-values check on business_profiles.template and the plan template lists change.
-- Free templates go on every business plan (Free, Pro, Growth). No table, column, trigger, policy, price or billing change.
-- Existing rows keep their template. Safe to run more than once.

do $$ declare c text; begin
  for c in select conname from pg_constraint
           where conrelid = 'public.business_profiles'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%template%'
  loop execute format('alter table public.business_profiles drop constraint %I', c); end loop;
end $$;

alter table public.business_profiles add constraint business_profiles_template_check
  check (template in ('classic','savour','trade','atelier','glow','fade','keystone','occasion','thread'));

create function pg_temp.add_templates(f jsonb, extra jsonb) returns jsonb language sql as $$
  select jsonb_set(coalesce(f, '{}'::jsonb), '{templates}',
    (select coalesce(jsonb_agg(v order by v), '[]'::jsonb) from (select distinct jsonb_array_elements_text(coalesce(f -> 'templates', '[]'::jsonb) || extra) as v) t));
$$;
update public.subscription_plans set features = pg_temp.add_templates(features, '["fade","keystone","occasion","thread"]'::jsonb) where id in ('business_free', 'business_pro', 'business_growth');
