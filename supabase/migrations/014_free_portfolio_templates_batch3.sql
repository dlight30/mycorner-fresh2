-- Template library batch 3: four new FREE portfolio templates (blueprint, stage, casting, lookbook).
-- Same shape as 006 and 008: only the allowed-values check and the plan entitlement lists change.
-- No table, column, trigger, policy or billing change. Existing rows keep their template. Safe to run more than once.

do $$ declare c text; begin
  for c in select conname from pg_constraint
           where conrelid = 'public.portfolio_profiles'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%template%'
  loop execute format('alter table public.portfolio_profiles drop constraint %I', c); end loop;
end $$;

alter table public.portfolio_profiles add constraint portfolio_profiles_template_check
  check (template in ('gallery','showcase','editorial','brief','aperture','index','folio','bento','blueprint','stage','casting','lookbook'));

-- Add the ids to each plan's list without duplicating or removing anything an admin already set.
create function pg_temp.add_templates(f jsonb, extra jsonb) returns jsonb language sql as $$
  select jsonb_set(coalesce(f, '{}'::jsonb), '{templates}',
    (select coalesce(jsonb_agg(v order by v), '[]'::jsonb) from (select distinct jsonb_array_elements_text(coalesce(f -> 'templates', '[]'::jsonb) || extra) as v) t));
$$;
-- Free templates are part of Portfolio Free, and Pro includes everything Free has.
update public.subscription_plans set features = pg_temp.add_templates(features, '["blueprint","stage","casting","lookbook"]'::jsonb) where id in ('portfolio_free','portfolio_pro');
