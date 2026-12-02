-- Template library batch 4: four new PREMIUM portfolio templates (reel, vows, gouache, handle).
-- Same shape as 006, 008 and 014: only the allowed-values check and the Portfolio Pro template list change.
-- No table, column, trigger, policy, price or billing change. Portfolio Free is untouched, so these stay Pro-only.
-- Existing rows keep their template. Safe to run more than once.

do $$ declare c text; begin
  for c in select conname from pg_constraint
           where conrelid = 'public.portfolio_profiles'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%template%'
  loop execute format('alter table public.portfolio_profiles drop constraint %I', c); end loop;
end $$;

alter table public.portfolio_profiles add constraint portfolio_profiles_template_check
  check (template in ('gallery','showcase','editorial','brief','aperture','index','folio','bento','blueprint','stage','casting','lookbook','reel','vows','gouache','handle'));

-- Add the ids to Portfolio Pro's list without duplicating or removing anything an admin already set.
create function pg_temp.add_templates(f jsonb, extra jsonb) returns jsonb language sql as $$
  select jsonb_set(coalesce(f, '{}'::jsonb), '{templates}',
    (select coalesce(jsonb_agg(v order by v), '[]'::jsonb) from (select distinct jsonb_array_elements_text(coalesce(f -> 'templates', '[]'::jsonb) || extra) as v) t));
$$;
update public.subscription_plans set features = pg_temp.add_templates(features, '["reel","vows","gouache","handle"]'::jsonb) where id = 'portfolio_pro';
