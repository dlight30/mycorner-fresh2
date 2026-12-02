-- Business template library, premium batch 1: four new PREMIUM templates (carte, manor, ritual, counsel).
-- Same shape as 008 and 017: only the allowed-values check on business_profiles.template and the paid plans' template lists change.
-- Business Free is untouched, so these stay Premium. Pro and Growth get them, as they do Atelier and Glow.
-- No table, column, trigger, policy, price or billing change. Run after 017. Existing rows keep their template. Safe to run more than once.

do $$ declare c text; begin
  for c in select conname from pg_constraint
           where conrelid = 'public.business_profiles'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%template%'
  loop execute format('alter table public.business_profiles drop constraint %I', c); end loop;
end $$;

alter table public.business_profiles add constraint business_profiles_template_check
  check (template in ('classic','savour','trade','atelier','glow','fade','keystone','occasion','thread','carte','manor','ritual','counsel'));

create function pg_temp.add_templates(f jsonb, extra jsonb) returns jsonb language sql as $$
  select jsonb_set(coalesce(f, '{}'::jsonb), '{templates}',
    (select coalesce(jsonb_agg(v order by v), '[]'::jsonb) from (select distinct jsonb_array_elements_text(coalesce(f -> 'templates', '[]'::jsonb) || extra) as v) t));
$$;
update public.subscription_plans set features = pg_temp.add_templates(features, '["carte","manor","ritual","counsel"]'::jsonb) where id in ('business_pro', 'business_growth');
