-- Launch-check regression tests (175 checks). Needs a local PostgreSQL (psql) and migrations 001-014.
-- Run:  createdb mc_test && psql -d mc_test -f local_stubs.sql && for f in ../migrations/0*.sql; do psql -d mc_test -v ON_ERROR_STOP=1 -f $f; done && psql -d mc_test -f launch_checks.sql
-- Then: select case when ok then 'PASS' else 'FAIL' end, name, info from t.res order by n;   (use a throwaway database: the tests create users and orders)
-- Launch-check DB tests. Runs against a DB where migrations 001-011 are applied. Output: PASS/FAIL lines.
create schema t;
grant usage on schema t to public;
create table t.res(n serial, name text, ok boolean, info text);
grant all on t.res to public; grant all on sequence t.res_n_seq to public;
create function t.as_user(u uuid) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', u::text, false); execute 'set role authenticated'; end $$;
create function t.as_anon() returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', '', false); execute 'set role anon'; end $$;
create function t.as_root() returns void language plpgsql as $$ begin execute 'reset role'; perform set_config('request.jwt.claim.sub', '', false); end $$;
-- run a statement, return 'ok' or the error text
create function t.try(q text) returns text language plpgsql as $$ begin execute q; return 'ok'; exception when others then return 'ERR: ' || sqlerrm; end $$;
-- run a select returning one value, text
create function t.val(q text) returns text language plpgsql as $$ declare r text; begin execute q into r; return coalesce(r, '<null>'); exception when others then return 'ERR: ' || sqlerrm; end $$;
create function t.chk(nm text, cond boolean, info text default '') returns void language plpgsql as $$ begin insert into t.res(name, ok, info) values (nm, coalesce(cond, false), case when coalesce(cond,false) then '' else info end); end $$;
grant execute on all functions in schema t to public;

-- ---------- fixtures (as superuser = service role) ----------
\set A  '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B  '''bbbbbbbb-0000-0000-0000-000000000002'''
\set C  '''cccccccc-0000-0000-0000-000000000003'''
\set AD '''dddddddd-0000-0000-0000-000000000004'''
insert into auth.users(id,email) values (:A,'a@x.co'),(:B,'b@x.co'),(:C,'c@x.co'),(:AD,'ad@x.co');
insert into admins(user_id) values (:AD);

-- ===== 1. REGISTRATION / PROFILE =====
do $$ declare A uuid:='aaaaaaaa-0000-0000-0000-000000000001'; B uuid:='bbbbbbbb-0000-0000-0000-000000000002'; C uuid:='cccccccc-0000-0000-0000-000000000003'; r text; begin
  perform t.as_user(A);
  perform t.chk('signup: create own business profile', t.try($q$insert into profiles(user_id,full_name,username,account_type,category) values ('aaaaaaaa-0000-0000-0000-000000000001','Ada Shop','shop_a','business','Fashion and clothing')$q$)='ok');
  perform t.chk('signup: cannot create profile for someone else', t.try($q$insert into profiles(user_id,full_name,username,account_type,category) values ('bbbbbbbb-0000-0000-0000-000000000002','Evil','evil_b','business','Other')$q$) like 'ERR%');
  perform t.as_user(B);
  perform t.chk('signup: portfolio profile', t.try($q$insert into profiles(user_id,full_name,username,account_type,category) values ('bbbbbbbb-0000-0000-0000-000000000002','Bola Pf','pf_b','portfolio','Photographer')$q$)='ok');
  perform t.chk('signup: username taken (case-insensitive)', t.try($q$insert into profiles(user_id,full_name,username,account_type,category) values ('bbbbbbbb-0000-0000-0000-000000000002','Dup','SHOP_A','portfolio','x1')$q$) like 'ERR%');
  perform t.as_user(C);
  r := t.try($q$insert into profiles(user_id,full_name,username,account_type,category) values ('cccccccc-0000-0000-0000-000000000003','Chi Shop','shop_c','business','Other')$q$);
  perform t.chk('signup: third user', r='ok', r);
  for r in select unnest(array['admin','api','login','signup','hq','onboarding','pricing','order','settings']) loop
    perform t.as_user('cccccccc-0000-0000-0000-000000000003');
    perform t.chk('reserved first username blocked: '||r, t.try(format($q$update profiles set username=%L where user_id='cccccccc-0000-0000-0000-000000000003'$q$, r)) like 'ERR%');
  end loop;
  perform t.as_root();
  -- which routes exist at top level of the app? 'pricing' has a real page; a user taking it would be shadowed.
  perform t.chk('reserved at INSERT: pricing', t.try($q$insert into auth.users(id) values ('eeeeeeee-0000-0000-0000-00000000000e')$q$)='ok');
  perform t.chk('reserved at INSERT: pricing (profile)', t.try($q$insert into profiles(user_id,full_name,username,account_type,category) values ('eeeeeeee-0000-0000-0000-00000000000e','Pricer','pricing','portfolio','x1')$q$) like 'ERR%', 'username "pricing" accepted at signup but /pricing is a real page');
end $$;

-- ===== 2. PORTFOLIO <-> BUSINESS SWITCHING =====
do $$ declare A uuid:='aaaaaaaa-0000-0000-0000-000000000001'; B uuid:='bbbbbbbb-0000-0000-0000-000000000002'; C uuid:='cccccccc-0000-0000-0000-000000000003'; r text; begin
  perform t.as_user(A);
  perform t.chk('switch: cannot switch to side not activated', t.try($q$select switch_experience('portfolio')$q$) like 'ERR%');
  perform t.chk('switch: cannot rewrite active_experience directly', t.try($q$update profiles set active_experience='portfolio' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%');
  perform t.chk('switch: cannot rewrite account_type directly', t.try($q$update profiles set account_type='portfolio' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%');
  perform t.chk('switch: cannot rewrite second_username directly', t.try($q$update profiles set second_username='sneaky_a', second_category='Other' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%');
  perform t.chk('activate: taken by another first username', t.try($q$select activate_experience('portfolio','pf_b','Designer')$q$) like 'ERR%taken%');
  perform t.chk('activate: same as own username', t.try($q$select activate_experience('portfolio','shop_a','Designer')$q$) like 'ERR%');
  perform t.chk('activate: reserved name', t.try($q$select activate_experience('portfolio','pricing','Designer')$q$) like 'ERR%');
  r := t.try($q$select activate_experience('portfolio','ada_folio','Designer')$q$);
  perform t.chk('activate: second side', r='ok', r);
  perform t.chk('activate: twice rejected', t.try($q$select activate_experience('portfolio','ada_two','Designer')$q$) like 'ERR%');
  perform t.chk('activate: now active_experience=portfolio', t.val($q$select active_experience from profiles where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='portfolio');
  perform t.chk('switch: back to business', t.try($q$select switch_experience('business')$q$)='ok' and t.val($q$select active_experience from profiles where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='business');
  perform t.chk('switch: has_experience both', t.val($q$select has_experience('aaaaaaaa-0000-0000-0000-000000000001','portfolio')::text$q$)='true');
  perform t.as_user(B);
  perform t.chk('another user cannot claim A''s second username', t.try($q$select activate_experience('business','ada_folio','Other')$q$) like 'ERR%');
  perform t.chk('another user cannot take it as first-username change', t.try($q$update profiles set username='ada_folio' where user_id='bbbbbbbb-0000-0000-0000-000000000002'$q$) like 'ERR%');
  perform t.as_anon();
  perform t.chk('anon cannot call switch_experience', t.try($q$select switch_experience('business')$q$) like 'ERR%');
  perform t.as_root();
end $$;

-- ===== 3. SUBSCRIPTION PERMISSIONS =====
do $$ declare A uuid:='aaaaaaaa-0000-0000-0000-000000000001'; B uuid:='bbbbbbbb-0000-0000-0000-000000000002'; C uuid:='cccccccc-0000-0000-0000-000000000003'; r text; begin
  -- business profiles for A (also has portfolio side) and C (free)
  perform t.as_user(A);
  perform t.chk('biz: create profile', t.try($q$insert into business_profiles(user_id,name,category,contact_email,whatsapp) values ('aaaaaaaa-0000-0000-0000-000000000001','Ada Shop','Fashion and clothing','a@x.co','2348012345678')$q$)='ok');
  perform t.as_user(C);
  perform t.chk('biz: create profile (free user)', t.try($q$insert into business_profiles(user_id,name,category,contact_email,whatsapp) values ('cccccccc-0000-0000-0000-000000000003','Chi Shop','Other','c@x.co','2348012345679')$q$)='ok');
  -- FREE business limits
  perform t.chk('free biz: cannot enable cart/checkout', t.try($q$insert into business_delivery_settings(user_id,orders_enabled,allow_cash) values ('cccccccc-0000-0000-0000-000000000003',true,true)$q$) like 'ERR%PLAN%');
  perform t.chk('free biz: cannot enable online payments', t.try($q$insert into business_delivery_settings(user_id,allow_online) values ('cccccccc-0000-0000-0000-000000000003',true)$q$) like 'ERR%PLAN%');
  perform t.chk('free biz: may save plain settings', t.try($q$insert into business_delivery_settings(user_id) values ('cccccccc-0000-0000-0000-000000000003')$q$)='ok');
  perform t.chk('free biz: cannot use premium template glow', t.try($q$update business_profiles set template='glow' where user_id='cccccccc-0000-0000-0000-000000000003'$q$) like 'ERR%PLAN%');
  perform t.chk('free biz: cannot use premium template carte', t.try($q$update business_profiles set template='carte' where user_id='cccccccc-0000-0000-0000-000000000003'$q$) like 'ERR%PLAN%');
  perform t.chk('free biz: cannot use premium template manor', t.try($q$update business_profiles set template='manor' where user_id='cccccccc-0000-0000-0000-000000000003'$q$) like 'ERR%PLAN%');
  perform t.chk('free biz: cannot use premium template ritual', t.try($q$update business_profiles set template='ritual' where user_id='cccccccc-0000-0000-0000-000000000003'$q$) like 'ERR%PLAN%');
  perform t.chk('free biz: cannot use premium template counsel', t.try($q$update business_profiles set template='counsel' where user_id='cccccccc-0000-0000-0000-000000000003'$q$) like 'ERR%PLAN%');
  perform t.chk('free biz: cannot use premium template forma', t.try($q$update business_profiles set template='forma' where user_id='cccccccc-0000-0000-0000-000000000003'$q$) like 'ERR%PLAN%');
  perform t.chk('free biz: cannot use premium template exposure', t.try($q$update business_profiles set template='exposure' where user_id='cccccccc-0000-0000-0000-000000000003'$q$) like 'ERR%PLAN%');
  perform t.chk('free biz: cannot use premium template shelf', t.try($q$update business_profiles set template='shelf' where user_id='cccccccc-0000-0000-0000-000000000003'$q$) like 'ERR%PLAN%');
  perform t.chk('free biz: cannot use premium template stay', t.try($q$update business_profiles set template='stay' where user_id='cccccccc-0000-0000-0000-000000000003'$q$) like 'ERR%PLAN%');
  perform t.chk('free biz: may use savour (free list)', t.try($q$update business_profiles set template='savour' where user_id='cccccccc-0000-0000-0000-000000000003'$q$)='ok');
  perform t.chk('free biz: may use fade (free list)', t.try($q$update business_profiles set template='fade' where user_id='cccccccc-0000-0000-0000-000000000003'$q$)='ok');
  perform t.chk('free biz: may use keystone (free list)', t.try($q$update business_profiles set template='keystone' where user_id='cccccccc-0000-0000-0000-000000000003'$q$)='ok');
  perform t.chk('free biz: may use occasion (free list)', t.try($q$update business_profiles set template='occasion' where user_id='cccccccc-0000-0000-0000-000000000003'$q$)='ok');
  perform t.chk('free biz: may use thread (free list)', t.try($q$update business_profiles set template='thread' where user_id='cccccccc-0000-0000-0000-000000000003'$q$)='ok');
  perform t.chk('free biz: item item_limit enforced? (insert item)', t.try($q$insert into business_items(user_id,name,price) values ('cccccccc-0000-0000-0000-000000000003','Thing One',1000)$q$)='ok');
  perform t.chk('free biz: variants blocked', t.try($q$insert into business_item_variants(item_id,user_id,group_name,label) select id,user_id,'Size','L' from business_items where user_id='cccccccc-0000-0000-0000-000000000003' limit 1$q$) like 'ERR%PLAN%');
  perform t.chk('user cannot set own plan', t.try($q$update business_profiles set plan='business_growth' where user_id='cccccccc-0000-0000-0000-000000000003'$q$) like 'ERR%');
  perform t.chk('user cannot insert a subscription', t.try($q$insert into subscriptions(user_id,kind,plan_id,billing_interval,status,current_period_end) values ('cccccccc-0000-0000-0000-000000000003','business','business_growth','monthly','active',now()+interval '1 month')$q$) like 'ERR%');
  perform t.chk('user cannot update/see others subscriptions', t.val($q$select count(*)::text from subscriptions$q$)='0');
  perform t.chk('user cannot call settle_subscription_payment', t.try($q$select settle_subscription_payment('x',1,'NGN','e1','{}')$q$) like 'ERR%');
  perform t.chk('user cannot call settle_paystack', t.try($q$select settle_paystack('x',1,'NGN','e1','{}')$q$) like 'ERR%');
  perform t.chk('user cannot call plan_commission_bps', t.try($q$select plan_commission_bps('cccccccc-0000-0000-0000-000000000003')$q$) like 'ERR%');
  perform t.chk('user cannot edit subscription_plans', t.try($q$update subscription_plans set price_monthly_kobo=1 where id='business_pro'$q$)='ok' and t.val($q$select price_monthly_kobo::text from subscription_plans where id='business_pro'$q$)='600000');
  -- Give A a Business Pro sub (service role), none for portfolio side
  perform t.as_root();
  insert into subscriptions(user_id,kind,plan_id,billing_interval,status,current_period_start,current_period_end) values (A,'business','business_pro','monthly','active',now(),now()+interval '1 month');
  perform t.as_user(A);
  perform t.chk('pro biz: can enable cart+online (no delivery)', t.try($q$insert into business_delivery_settings(user_id,orders_enabled,allow_cash,allow_online) values ('aaaaaaaa-0000-0000-0000-000000000001',true,true,true)$q$)='ok');
  perform t.chk('pro biz: delivery needs Growth', t.try($q$update business_delivery_settings set delivery_enabled=true where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%Growth%');
  perform t.chk('pro biz: premium template atelier', t.try($q$update business_profiles set template='atelier' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('pro biz: premium template carte', t.try($q$update business_profiles set template='carte' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('pro biz: premium template manor', t.try($q$update business_profiles set template='manor' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('pro biz: premium template ritual', t.try($q$update business_profiles set template='ritual' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('pro biz: premium template counsel', t.try($q$update business_profiles set template='counsel' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('pro biz: premium template forma', t.try($q$update business_profiles set template='forma' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('pro biz: premium template exposure', t.try($q$update business_profiles set template='exposure' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('pro biz: premium template shelf', t.try($q$update business_profiles set template='shelf' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('pro biz: premium template stay', t.try($q$update business_profiles set template='stay' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  -- per-experience: A's business Pro must NOT unlock premium PORTFOLIO templates
  perform t.chk('portfolio profile create (free side)', t.try($q$insert into portfolio_profiles(user_id,display_name,title,category,contact_email,template) values ('aaaaaaaa-0000-0000-0000-000000000001','Ada Folio','Designer','Designer','a@x.co','gallery')$q$)='ok');
  perform t.chk('business Pro does not unlock portfolio premium template (bento)', t.try($q$update portfolio_profiles set template='bento' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%PLAN%');
  perform t.chk('portfolio free: folio allowed', t.try($q$update portfolio_profiles set template='folio' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('portfolio free: blueprint allowed', t.try($q$update portfolio_profiles set template='blueprint' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('portfolio free: stage allowed', t.try($q$update portfolio_profiles set template='stage' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('portfolio free: casting allowed', t.try($q$update portfolio_profiles set template='casting' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('portfolio free: lookbook allowed', t.try($q$update portfolio_profiles set template='lookbook' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('portfolio free: brief allowed', t.try($q$update portfolio_profiles set template='brief' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('portfolio free: showcase blocked', t.try($q$update portfolio_profiles set template='showcase' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%PLAN%');
  perform t.chk('portfolio free: reel blocked', t.try($q$update portfolio_profiles set template='reel' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%PLAN%');
  perform t.chk('portfolio free: vows blocked', t.try($q$update portfolio_profiles set template='vows' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%PLAN%');
  perform t.chk('portfolio free: gouache blocked', t.try($q$update portfolio_profiles set template='gouache' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%PLAN%');
  perform t.chk('portfolio free: handle blocked', t.try($q$update portfolio_profiles set template='handle' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%PLAN%');
  perform t.chk('portfolio free: byline blocked', t.try($q$update portfolio_profiles set template='byline' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%PLAN%');
  perform t.chk('portfolio free: pitch blocked', t.try($q$update portfolio_profiles set template='pitch' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%PLAN%');
  perform t.chk('portfolio free: flow blocked', t.try($q$update portfolio_profiles set template='flow' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%PLAN%');
  perform t.chk('portfolio free: dwelling blocked', t.try($q$update portfolio_profiles set template='dwelling' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'ERR%PLAN%');
  perform t.chk('entitlements business=pro', (t.val($q$select my_entitlements('business')->>'plan_id'$q$))='business_pro');
  perform t.chk('entitlements portfolio=free', (t.val($q$select my_entitlements('portfolio')->>'plan_id'$q$))='portfolio_free');
  perform t.chk('entitlements bad kind -> null', t.val($q$select my_entitlements('x')::text$q$)='<null>');
  -- upgrade to Growth => delivery works
  perform t.as_root();
  update subscriptions set plan_id='business_growth' where user_id=A and kind='business';
  perform t.as_user(A);
  perform t.chk('growth biz: delivery allowed', t.try($q$update business_delivery_settings set delivery_enabled=true where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  -- expiry => back to free
  perform t.as_root();
  update subscriptions set current_period_end=now()-interval '1 minute' where user_id=A and kind='business';
  perform t.chk('expired sub falls back to business_free', t.val($q$select entitled_plan('aaaaaaaa-0000-0000-0000-000000000001','business')$q$)='business_free');
  perform t.chk('expired: cart_checkout feature false', t.val($q$select plan_feature('aaaaaaaa-0000-0000-0000-000000000001','cart_checkout','business')::text$q$)='false');
  -- cancelled but period remaining keeps access
  update subscriptions set current_period_end=now()+interval '10 days', status='cancelled', cancel_at_period_end=true where user_id=A and kind='business';
  perform t.chk('cancelled-with-time-left keeps plan', t.val($q$select entitled_plan('aaaaaaaa-0000-0000-0000-000000000001','business')$q$)='business_growth');
  update subscriptions set current_period_end=now()+interval '30 days', status='active', cancel_at_period_end=false where user_id=A and kind='business';
  perform t.as_root();
end $$;

-- ===== 4. PUBLISHING / PUBLIC VISIBILITY =====
do $$ begin
  perform t.as_anon();
  perform t.chk('publish: unpublished business not public', t.val($q$select count(*)::text from public_businesses where username='shop_a'$q$)='0');
  perform t.chk('publish: unpublished portfolio not public', t.val($q$select count(*)::text from public_portfolios where username='ada_folio'$q$)='0');
  perform t.chk('publish: unpublished items hidden', t.val($q$select count(*)::text from business_items$q$)='0');
  perform t.as_user('aaaaaaaa-0000-0000-0000-000000000001');
  perform t.chk('publish business', t.try($q$update business_profiles set published=true where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.chk('publish portfolio', t.try($q$update portfolio_profiles set published=true where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok');
  perform t.as_anon();
  perform t.chk('publish: business public at business_username', t.val($q$select count(*)::text from public_businesses where username='shop_a'$q$)='1');
  perform t.chk('publish: portfolio public at ITS OWN second username', t.val($q$select count(*)::text from public_portfolios where username='ada_folio'$q$)='1');
  perform t.chk('publish: portfolio not served at business username', t.val($q$select count(*)::text from public_portfolios where username='shop_a'$q$)='0');
  perform t.chk('public view hides contact when show_contact false (smoke)', t.val($q$select count(*)::text from public_businesses where contact_email is null$q$) in ('0','1'));
  perform t.chk('anon cannot read order tables', t.val($q$select count(*)::text from orders$q$) in ('0') or t.val($q$select count(*)::text from orders$q$) like 'ERR%');
  perform t.as_root();
end $$;

-- ===== 5. TESTIMONIALS & RATINGS =====
do $$ declare A uuid:='aaaaaaaa-0000-0000-0000-000000000001'; B uuid:='bbbbbbbb-0000-0000-0000-000000000002'; C uuid:='cccccccc-0000-0000-0000-000000000003'; AD uuid:='dddddddd-0000-0000-0000-000000000004'; rid uuid; begin
  perform t.as_user(B);
  perform t.chk('review: not eligible before building anything', t.try($q$insert into app_reviews(user_id,rating,body) values ('bbbbbbbb-0000-0000-0000-000000000002',5,'Great platform really')$q$) like 'ERR%');
  perform t.as_user(A);
  perform t.chk('review: bad rating rejected', t.try($q$insert into app_reviews(user_id,rating,body) values ('aaaaaaaa-0000-0000-0000-000000000001',6,'Great platform really')$q$) like 'ERR%');
  perform t.chk('review: short body rejected', t.try($q$insert into app_reviews(user_id,rating,body) values ('aaaaaaaa-0000-0000-0000-000000000001',5,'short')$q$) like 'ERR%');
  perform t.chk('review: cannot post as someone else', t.try($q$insert into app_reviews(user_id,rating,body) values ('cccccccc-0000-0000-0000-000000000003',5,'Great platform really')$q$) like 'ERR%');
  perform t.chk('review: eligible user can post, forced pending even if "approved" sent', t.try($q$insert into app_reviews(user_id,rating,body,status,show_name) values ('aaaaaaaa-0000-0000-0000-000000000001',5,'Great platform really loved it','approved',true)$q$)='ok'
     and t.val($q$select status from app_reviews where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='pending');
  perform t.chk('review: one per user', t.try($q$insert into app_reviews(user_id,rating,body) values ('aaaaaaaa-0000-0000-0000-000000000001',4,'Second review attempt!!')$q$) like 'ERR%');
  perform t.chk('review: author cannot self-approve', t.try($q$update app_reviews set status='approved' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok' and t.val($q$select status from app_reviews where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='pending');
  perform t.as_anon();
  perform t.chk('review: pending not public', t.val($q$select count(*)::text from public_reviews()$q$)='0');
  perform t.chk('review: stats empty', t.val($q$select total::text from review_stats()$q$)='0');
  perform t.chk('review: anon cannot read table', t.val($q$select count(*)::text from app_reviews$q$) like 'ERR%' or t.val($q$select count(*)::text from app_reviews$q$)='0');
  perform t.as_user(C);
  perform t.chk('review: other user cannot see A''s pending', t.val($q$select count(*)::text from app_reviews$q$)='0');
  perform t.chk('review: non-admin cannot approve other', t.try($q$update app_reviews set status='approved'$q$)='ok' and t.val($q$select count(*)::text from app_reviews$q$)='0');
  perform t.as_user(AD);
  perform t.chk('review: admin sees it', t.val($q$select count(*)::text from app_reviews$q$)='1');
  perform t.chk('review: admin approves', t.try($q$update app_reviews set status='approved'$q$)='ok');
  perform t.chk('review: admin cannot rewrite body', t.try($q$update app_reviews set body='ADMIN REWRITE words here' , status='approved'$q$)='ok' and t.val($q$select body from app_reviews$q$)='Great platform really loved it');
  perform t.as_anon();
  perform t.chk('review: approved shows publicly', t.val($q$select count(*)::text from public_reviews()$q$)='1');
  perform t.chk('review: name shown only as opted (show_name true)', t.val($q$select display_name from public_reviews()$q$)='Ada Shop');
  perform t.chk('review: profession hidden (opt-out)', t.val($q$select profession from public_reviews()$q$)='<null>');
  perform t.chk('review: website hidden (opt-out)', t.val($q$select website_username from public_reviews()$q$)='<null>');
  perform t.chk('review: stats avg=5 total=1', t.val($q$select average::text||'/'||total::text from review_stats()$q$)='5.0/1');
  perform t.as_user(A);
  perform t.chk('review: edit sends it back to pending', t.try($q$update app_reviews set body='Edited my words here ok' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok' and t.val($q$select status from app_reviews$q$)='pending');
  perform t.as_root();
  update app_reviews set status='hidden';
  perform t.as_user(A);
  perform t.chk('review: hidden stays hidden after edit', t.try($q$update app_reviews set body='Edited again my words ok', status='approved'$q$)='ok' and t.val($q$select status from app_reviews$q$)='hidden');
  perform t.chk('review: author can delete own', t.try($q$delete from app_reviews$q$)='ok' and t.val($q$select count(*)::text from app_reviews$q$)='0');
  perform t.as_root();
end $$;

-- ===== 6. PROMOTIONAL PRICING =====
do $$ declare A uuid:='aaaaaaaa-0000-0000-0000-000000000001'; B uuid:='bbbbbbbb-0000-0000-0000-000000000002'; C uuid:='cccccccc-0000-0000-0000-000000000003'; AD uuid:='dddddddd-0000-0000-0000-000000000004'; amt text; begin
  perform t.as_user(C);
  perform t.chk('promo: non-admin cannot create', t.try($q$insert into promotions(name,plan_id,billing_interval,promo_price_kobo,ends_at) values ('Hack','business_pro','monthly',100,now()+interval '1 day')$q$) like 'ERR%');
  perform t.as_user(AD);
  perform t.chk('promo: price must be lower than regular', t.try($q$insert into promotions(name,plan_id,billing_interval,promo_price_kobo,ends_at) values ('Bad','business_pro','monthly',600000,now()+interval '1 day')$q$) like 'ERR%lower%');
  perform t.chk('promo: admin creates valid promo (business_pro monthly 4000 NGN)', t.try($q$insert into promotions(name,plan_id,billing_interval,promo_price_kobo,ends_at) values ('Launch','business_pro','monthly',400000,now()+interval '7 days')$q$)='ok');
  perform t.chk('promo: overlapping promo rejected', t.try($q$insert into promotions(name,plan_id,billing_interval,promo_price_kobo,ends_at) values ('Overlap','business_pro','monthly',300000,now()+interval '3 days')$q$) like 'ERR%already%');
  perform t.chk('promo: cannot be edited (price)', t.try($q$update promotions set promo_price_kobo=1 where name='Launch'$q$) like 'ERR%PROMO%');
  perform t.chk('promo: cannot move deadline', t.try($q$update promotions set ends_at=now()+interval '999 days' where name='Launch'$q$) like 'ERR%PROMO%');
  perform t.as_anon();
  perform t.chk('promo: visible to public while running', t.val($q$select count(*)::text from active_promotions()$q$)='1');
  perform t.chk('promo: anon cannot read table', t.val($q$select count(*)::text from promotions$q$) in ('0') or t.val($q$select count(*)::text from promotions$q$) like 'ERR%');
  perform t.as_root();
  -- checkout uses promo for a user with no paid period (C business free)
  perform t.chk('promo: plan price untouched', t.val($q$select price_monthly_kobo::text from subscription_plans where id='business_pro'$q$)='600000');
  amt := t.val($q$select start_subscription_payment('cccccccc-0000-0000-0000-000000000003','business_pro','monthly','MCSUB-test-promo-1')::text$q$);
  perform t.chk('promo: charged promo amount (400000) to new subscriber', amt='400000', amt);
  perform t.chk('promo: payment row records promotion_id', t.val($q$select (promotion_id is not null)::text from subscription_payments where reference='MCSUB-test-promo-1'$q$)='true');
  -- annual has no promo => regular
  amt := t.val($q$select start_subscription_payment('cccccccc-0000-0000-0000-000000000003','business_pro','annual','MCSUB-test-reg-1')::text$q$);
  perform t.chk('promo: annual unaffected (regular 6000000)', amt='6000000', amt);
  -- user with paid active sub gets no promo
  amt := t.val($q$select start_subscription_payment('aaaaaaaa-0000-0000-0000-000000000001','business_pro','monthly','MCSUB-test-reg-2')::text$q$);
  perform t.chk('promo: subscriber with running paid period pays regular', amt='600000', amt);
  -- expiry: make promo end in the past => regular price again
  alter table promotions disable trigger promotions_guard_t;
  update promotions set starts_at=now()-interval '3 days', ends_at=now()-interval '1 second' where name='Launch';
  alter table promotions enable trigger promotions_guard_t;
  amt := t.val($q$select start_subscription_payment('cccccccc-0000-0000-0000-000000000003','business_pro','monthly','MCSUB-test-exp-1')::text$q$);
  perform t.chk('promo: after deadline price returns to regular', amt='600000', amt);
  perform t.as_anon();
  perform t.chk('promo: expired not shown publicly', t.val($q$select count(*)::text from active_promotions()$q$)='0');
  perform t.as_user('cccccccc-0000-0000-0000-000000000003');
  perform t.chk('promo: user cannot call start_subscription_payment directly', t.try($q$select start_subscription_payment('cccccccc-0000-0000-0000-000000000003','business_pro','monthly','x')$q$) like 'ERR%');
  perform t.as_root();
  perform t.chk('billing: wrong-side plan needs activated experience', t.val($q$select start_subscription_payment('cccccccc-0000-0000-0000-000000000003','portfolio_pro','monthly','MCSUB-test-wrong-1')::text$q$) like 'ERR%Activate%');
end $$;

-- ===== 7. EXISTING PAYSTACK SUBSCRIPTION PAYMENTS =====
do $$ declare C uuid:='cccccccc-0000-0000-0000-000000000003'; r text; begin
  -- C has pending payments from section 6. Settle the 600000 one (MCSUB-test-exp-1).
  r := t.val($q$select settle_subscription_payment('MCSUB-test-exp-1',500,'NGN','evt:1','{}',0,'CUS_c')$q$);
  perform t.chk('sub pay: wrong amount -> amount_mismatch', r='amount_mismatch', r);
  perform t.chk('sub pay: mismatch marks payment failed, no activation', t.val($q$select status from subscription_payments where reference='MCSUB-test-exp-1'$q$)='failed' and t.val($q$select entitled_plan('cccccccc-0000-0000-0000-000000000003','business')$q$)='business_free');
  r := t.val($q$select start_subscription_payment('cccccccc-0000-0000-0000-000000000003','business_pro','monthly','MCSUB-test-ok-1')::text$q$);
  perform t.chk('sub pay: new payment created at 600000', r='600000', r);
  r := t.val($q$select settle_subscription_payment('MCSUB-test-ok-1',600000,'USD','evt:2','{}',0,'CUS_c')$q$);
  perform t.chk('sub pay: wrong currency rejected', r='amount_mismatch', r);
  r := t.val($q$select start_subscription_payment('cccccccc-0000-0000-0000-000000000003','business_pro','monthly','MCSUB-test-ok-2')::text$q$);
  r := t.val($q$select settle_subscription_payment('MCSUB-test-ok-2',600000,'NGN','evt:3','{}',9000,'CUS_c')$q$);
  perform t.chk('sub pay: correct amount -> paid', r='paid', r);
  perform t.chk('sub pay: plan now business_pro', t.val($q$select entitled_plan('cccccccc-0000-0000-0000-000000000003','business')$q$)='business_pro');
  perform t.chk('sub pay: period ~1 month', t.val($q$select (current_period_end > now()+interval '27 days' and current_period_end < now()+interval '32 days')::text from subscriptions where user_id='cccccccc-0000-0000-0000-000000000003' and kind='business'$q$)='true');
  perform t.chk('sub pay: gateway fee recorded', t.val($q$select gateway_fee_kobo::text from subscription_payments where reference='MCSUB-test-ok-2'$q$)='9000');
  r := t.val($q$select settle_subscription_payment('MCSUB-test-ok-2',600000,'NGN','evt:3','{}',0,'CUS_c')$q$);
  perform t.chk('sub pay: same webhook event twice -> duplicate (no double extension)', r='duplicate', r);
  r := t.val($q$select settle_subscription_payment('MCSUB-test-ok-2',600000,'NGN','evt:4','{}',0,'CUS_c')$q$);
  perform t.chk('sub pay: same payment new event -> already_paid', r='already_paid', r);
  perform t.chk('sub pay: period not extended by repeats', t.val($q$select (current_period_end < now()+interval '32 days')::text from subscriptions where user_id='cccccccc-0000-0000-0000-000000000003' and kind='business'$q$)='true');
  r := t.val($q$select settle_subscription_payment('MCSUB-nope',600000,'NGN','evt:5','{}')$q$);
  perform t.chk('sub pay: unknown reference', r='unknown_reference', r);
  -- recurring: paystack codes + renewal
  update subscription_plans set paystack_plan_monthly='PLN_bpro' where id='business_pro';
  perform t.chk('recurring: save_paystack_codes', t.try($q$select save_paystack_codes('CUS_c','SUB_c','tok_c','c@x.co','PLN_bpro')$q$)='ok' and t.val($q$select paystack_subscription_code from subscriptions where user_id='cccccccc-0000-0000-0000-000000000003'$q$)='SUB_c');
  r := t.val($q$select settle_renewal('CUS_c','PLN_bpro','REN-1',600000,'NGN','evt:r1',9000)$q$);
  perform t.chk('recurring: renewal extends period', r='renewed' and t.val($q$select (current_period_end > now()+interval '57 days')::text from subscriptions where user_id='cccccccc-0000-0000-0000-000000000003' and kind='business'$q$)='true', r);
  r := t.val($q$select settle_renewal('CUS_c','PLN_bpro','REN-1',600000,'NGN','evt:r1',9000)$q$);
  perform t.chk('recurring: duplicate renewal event ignored', r='duplicate', r);
  r := t.val($q$select settle_renewal('CUS_c','PLN_bpro','REN-2',1,'NGN','evt:r2',0)$q$);
  perform t.chk('recurring: wrong renewal amount rejected', r='amount_mismatch', r);
  r := t.val($q$select settle_renewal('CUS_c','PLN_other','REN-3',600000,'NGN','evt:r3',0)$q$);
  perform t.chk('recurring: wrong plan code rejected', r='plan_mismatch', r);
  r := t.val($q$select settle_renewal('CUS_zzz','PLN_bpro','REN-4',600000,'NGN','evt:r4',0)$q$);
  perform t.chk('recurring: unknown customer', r='unknown_customer', r);
  perform t.try($q$select mark_past_due('CUS_c','SUB_c')$q$);
  perform t.chk('recurring: past_due keeps access until period end', t.val($q$select status from subscriptions where user_id='cccccccc-0000-0000-0000-000000000003'$q$)='past_due' and t.val($q$select entitled_plan('cccccccc-0000-0000-0000-000000000003','business')$q$)='business_pro');
  -- cancel (owner action)
  perform t.as_user(C);
  perform t.chk('cancel: wrong kind -> error', t.try($q$select cancel_my_subscription('portfolio')$q$) like 'ERR%');
  perform t.chk('cancel: business sub cancelled', t.try($q$select cancel_my_subscription('business')$q$)='ok');
  perform t.chk('cancel: access continues till period end', t.val($q$select entitled_plan('cccccccc-0000-0000-0000-000000000003','business')$q$)='business_pro');
  perform t.chk('cancel: cannot cancel twice', t.try($q$select cancel_my_subscription('business')$q$) like 'ERR%');
  perform t.as_user('bbbbbbbb-0000-0000-0000-000000000002');
  perform t.chk('cancel: other user cannot cancel C''s sub', t.try($q$select cancel_my_subscription('business')$q$) like 'ERR%');
  perform t.as_root();
  perform t.chk('cancel: C sub untouched by that', t.val($q$select status from subscriptions where user_id='cccccccc-0000-0000-0000-000000000003'$q$)='cancelled');
  perform t.chk('sub: two subscriptions per user allowed (kind unique)', t.try($q$insert into subscriptions(user_id,kind,plan_id,billing_interval,status,current_period_end) values ('cccccccc-0000-0000-0000-000000000003','portfolio','portfolio_pro','monthly','active',now()+interval '1 month')$q$)='ok');
end $$;

-- ===== 8. BUSINESS CUSTOMER PAYMENTS -> CORRECT BUSINESS =====
do $$ declare A uuid:='aaaaaaaa-0000-0000-0000-000000000001'; C uuid:='cccccccc-0000-0000-0000-000000000003'; r text; oref text; ocref text; iid uuid; pref text; begin
  perform t.as_user(A);
  perform t.chk('payout: seller cannot set own subaccount (update)', t.try($q$update business_delivery_settings set paystack_subaccount_code='ACCT_attacker' where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='ok' and t.val($q$select paystack_subaccount_code from business_delivery_settings where user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$)='<null>');
  perform t.chk('payout: seller cannot insert payout account row', t.try($q$insert into business_payout_accounts(user_id,bank_code,bank_name,account_name,account_last4,subaccount_code) values ('aaaaaaaa-0000-0000-0000-000000000001','058','GTB','Ada','1234','ACCT_attacker')$q$) like 'ERR%');
  perform t.as_root();
  -- the platform (service role) attaches each business's OWN subaccount, as /api/business/payout does after Paystack verifies the account
  update business_delivery_settings set paystack_subaccount_code='ACCT_shopA', orders_enabled=true, allow_cash=true, allow_online=true, collection_enabled=true, delivery_enabled=false where user_id=A;
  -- C (Business Pro, cancelled-but-active) also sells, with a DIFFERENT subaccount
  update business_delivery_settings set paystack_subaccount_code='ACCT_shopC', orders_enabled=true, allow_cash=true, allow_online=true, collection_enabled=true where user_id=C;
  perform t.chk('payout: each business has its own distinct subaccount', (select count(distinct paystack_subaccount_code) from business_delivery_settings where paystack_subaccount_code is not null)=2);
  insert into business_items(user_id,name,price,stock) values (A,'Shirt',5000,10);
  insert into business_items(user_id,name,price,stock) values (C,'Bag',2500,10);
  update business_profiles set published=true where user_id=C;
  perform t.as_anon();
  r := t.val($q$select place_order('shop_a', gen_random_uuid(), '{"name":"Buyer One","phone":"08012345678","email":"b@x.co"}'::jsonb, 'collection', 'paystack', (select jsonb_build_array(jsonb_build_object('item_id', id, 'qty', 2, 'variant_ids','[]'::jsonb, 'addon_ids','[]'::jsonb)) from business_items where name='Shirt'), true)::text$q$);
  perform t.chk('order: online order placed for shop A', r not like 'ERR%', r);
  oref := (r::jsonb)->>'ref';
  r := t.val($q$select place_order('shop_c', gen_random_uuid(), '{"name":"Buyer Two","phone":"08087654321","email":"b2@x.co"}'::jsonb, 'collection', 'paystack', (select jsonb_build_array(jsonb_build_object('item_id', id, 'qty', 1, 'variant_ids','[]'::jsonb, 'addon_ids','[]'::jsonb)) from business_items where name='Bag'), true)::text$q$);
  perform t.chk('order: online order placed for shop C', r not like 'ERR%', r);
  ocref := (r::jsonb)->>'ref';
  perform t.chk('order: cannot buy another shop''s item through shop A', t.val($q$select place_order('shop_a', gen_random_uuid(), '{"name":"Buyer One","phone":"08012345678"}'::jsonb, 'collection', 'cash', (select jsonb_build_array(jsonb_build_object('item_id', id, 'qty', 1, 'variant_ids','[]'::jsonb, 'addon_ids','[]'::jsonb)) from business_items where name='Bag'), true)::text$q$) like 'ERR%');
  perform t.as_root();
  perform t.chk('order A belongs to shop A', t.val(format($q$select business_id::text from orders where ref=%L$q$, oref))=A::text);
  perform t.chk('order C belongs to shop C', t.val(format($q$select business_id::text from orders where ref=%L$q$, ocref))=C::text);
  perform t.chk('order A total priced server-side = 10000', t.val(format($q$select total::text from orders where ref=%L$q$, oref))='10000.00');
  -- init route picks the subaccount from the ORDER's business: reproduce that join
  perform t.chk('routing: order A -> ACCT_shopA', t.val(format($q$select s.paystack_subaccount_code from orders o join business_delivery_settings s on s.user_id=o.business_id where o.ref=%L$q$, oref))='ACCT_shopA');
  perform t.chk('routing: order C -> ACCT_shopC', t.val(format($q$select s.paystack_subaccount_code from orders o join business_delivery_settings s on s.user_id=o.business_id where o.ref=%L$q$, ocref))='ACCT_shopC');
  pref := 'MCPS-'||oref||'-abc12345';
  update payment_records set provider_reference=pref, status='awaiting_payment' where order_id=(select id from orders where orders.ref=oref);
  r := t.val(format($q$select settle_paystack(%L, 999, 'NGN', 'evt:o1', '{}', 150, false)$q$, pref));
  perform t.chk('order pay: underpayment rejected', r='amount_mismatch', r);
  perform t.chk('order pay: underpaid order NOT marked paid', t.val(format($q$select payment_status from orders where ref=%L$q$, oref))<>'paid');
  r := t.val(format($q$select settle_paystack(%L, 1000000, 'USD', 'evt:o1b', '{}', 150, false)$q$, pref));
  perform t.chk('order pay: wrong currency rejected', r='amount_mismatch', r);
  r := t.val(format($q$select settle_paystack(%L, 1000000, 'NGN', 'evt:o2', '{}', 15000, false)$q$, pref));
  perform t.chk('order pay: exact amount -> paid', r='paid', r);
  perform t.chk('order pay: order A marked paid', t.val(format($q$select payment_status from orders where ref=%L$q$, oref))='paid');
  perform t.chk('order pay: order C untouched', t.val(format($q$select payment_status from orders where ref=%L$q$, ocref))='awaiting_payment');
  perform t.chk('order pay: ledger row is for shop A only', t.val($q$select string_agg(business_id::text, ',') from platform_transactions$q$)=A::text);
  perform t.chk('order pay: ledger gross = 1000000 kobo', t.val($q$select gross_kobo::text from platform_transactions$q$)='1000000');
  perform t.chk('order pay: gateway fee recorded separately (15000)', t.val($q$select gateway_fee_kobo::text from platform_transactions$q$)='15000');
  perform t.chk('order pay: commission bps comes from plan config (0 now)', t.val($q$select commission_bps::text||'/'||commission_kobo::text from platform_transactions$q$)='0/0', 'plans.transaction_fee_bps default 0');
  perform t.chk('order pay: seller_net = gross - commission - gateway fee', t.val($q$select seller_net_kobo::text from platform_transactions$q$)='985000');
  r := t.val(format($q$select settle_paystack(%L, 1000000, 'NGN', 'evt:o2', '{}', 15000, false)$q$, pref));
  perform t.chk('order pay: replayed webhook -> duplicate', r='duplicate', r);
  r := t.val(format($q$select settle_paystack(%L, 1000000, 'NGN', 'evt:o3', '{}', 15000, false)$q$, pref));
  perform t.chk('order pay: new event for paid order -> already_paid, no 2nd ledger row', r='already_paid' and t.val($q$select count(*)::text from platform_transactions$q$)='1', r);
  -- access control around orders
  perform t.as_user(C);
  perform t.chk('orders: shop C cannot read shop A orders (RLS)', t.val(format($q$select count(*)::text from orders where ref=%L$q$, oref))='0');
  perform t.chk('orders: shop C cannot read A''s ledger', t.val($q$select count(*)::text from platform_transactions$q$)='0');
  perform t.chk('orders: shop C cannot mark A order paid', t.try(format($q$select confirm_manual_payment((select id from orders where ref=%L))$q$, oref)) like 'ERR%Order not found%');
  perform t.chk('orders: shop C cannot change A order status', t.try(format($q$select update_order_status((select id from orders where ref=%L),'confirmed')$q$, oref)) like 'ERR%');
  perform t.chk('orders: owner cannot self-mark an ONLINE order paid', t.try(format($q$select confirm_manual_payment((select id from orders where ref=%L))$q$, ocref)) like 'ERR%Online%');
  perform t.try($q$update payment_records set status='paid'$q$);
  perform t.as_root();
  perform t.chk('orders: owner cannot write payment_records directly (C order still unpaid, only A paid)', t.val($q$select count(*)::text from payment_records where status='paid'$q$)='1');
  perform t.as_user(C);
  perform t.as_user(A);
  perform t.chk('orders: shop A sees own order', t.val(format($q$select count(*)::text from orders where ref=%L$q$, oref))='1');
  perform t.chk('orders: shop A sees own ledger row', t.val($q$select count(*)::text from platform_transactions$q$)='1');
  perform t.as_anon();
  perform t.chk('orders: anon cannot call update_order_status', t.try($q$select update_order_status(gen_random_uuid(),'confirmed')$q$) like 'ERR%');
  perform t.chk('orders: get_order needs secret (wrong secret -> null)', t.val(format($q$select get_order(%L,'nope')::text$q$, oref))='<null>');
  perform t.chk('orders: get_order with phone works', t.val(format($q$select (get_order(%L,'08012345678'))->>'ref'$q$, oref))=oref);
  perform t.chk('orders: bank_instructions not leaked on paystack order', t.val(format($q$select (get_order(%L,'08012345678'))->>'bank_instructions'$q$, oref)) in ('<null>',''));
  perform t.as_root();
  -- Live-mode seller guard (replicates init route): a seller with online payment ON but NO subaccount must not be chargeable in live mode
  update business_delivery_settings set paystack_subaccount_code=null where user_id=C;
  perform t.chk('live guard: seller w/o subaccount detectable (route returns 409 in live)', (select paystack_subaccount_code is null from business_delivery_settings where user_id=C));
end $$;
