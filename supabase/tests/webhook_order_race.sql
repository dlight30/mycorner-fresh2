-- LEGACY (pre-Flutterwave): exercises the retired Paystack order/subscription functions, which remain in the database only for history.
-- NEW orders can no longer use method 'paystack' after migration 021, so this file is NOT run against the current schema. Current coverage: supabase/tests/flutterwave_test.py.
-- Regression test for the Paystack webhook ordering race fixed in migration 013. Same setup as launch_checks.sql; run in a fresh throwaway database.
create schema if not exists t;
create table if not exists t.res(n serial, name text, ok boolean, info text);
create or replace function t.val(q text) returns text language plpgsql as $$ declare r text; begin execute q into r; return coalesce(r,'<null>'); exception when others then return 'ERR: '||sqlerrm; end $$;
insert into auth.users(id,email) values ('99999999-0000-0000-0000-000000000009','d@x.co');
insert into profiles(user_id,full_name,username,account_type,category) values ('99999999-0000-0000-0000-000000000009','Dee Shop','shop_d','business','Other');
update subscription_plans set paystack_plan_monthly='PLN_bpro' where id='business_pro';
select start_subscription_payment('99999999-0000-0000-0000-000000000009','business_pro','monthly','MCSUB-race-1');
-- Paystack sends subscription.create BEFORE our slow charge.success handler has settled the payment:
insert into t.res(name,ok,info) select 'race: early subscription.create reports 0 (=> webhook returns 500, Paystack retries)', save_paystack_codes('CUS_d','SUB_d','tok_d','d@x.co','PLN_bpro')=0, '';
select settle_subscription_payment('MCSUB-race-1',600000,'NGN','evt:race','{}',0,'CUS_d');
-- Paystack's retry of subscription.create after the payment has settled:
insert into t.res(name,ok,info) select 'race: retry after settle saves exactly 1 row', save_paystack_codes('CUS_d','SUB_d','tok_d','d@x.co','PLN_bpro')=1, '';
insert into t.res(name,ok,info) select 'race: foreign plan code is ignored (-1, never retried)', save_paystack_codes('CUS_d','SUB_x','tok_x','d@x.co','PLN_not_ours')=-1, '';
insert into t.res(name,ok,info) select 'race: subscription code saved when subscription.create arrives first', paystack_subscription_code is not null, 'code='||coalesce(paystack_subscription_code,'NULL')||' token='||coalesce(paystack_email_token,'NULL')||' (cancel() can then never stop Paystack charging)' from subscriptions where user_id='99999999-0000-0000-0000-000000000009';
-- and the normal order (charge.success first):
insert into auth.users(id,email) values ('88888888-0000-0000-0000-000000000008','e@x.co');
insert into profiles(user_id,full_name,username,account_type,category) values ('88888888-0000-0000-0000-000000000008','Eve Shop','shop_e','business','Other');
select start_subscription_payment('88888888-0000-0000-0000-000000000008','business_pro','monthly','MCSUB-race-2');
select settle_subscription_payment('MCSUB-race-2',600000,'NGN','evt:race2','{}',0,'CUS_e');
insert into t.res(name,ok,info) select 'race: normal order reports 1', save_paystack_codes('CUS_e','SUB_e','tok_e','e@x.co','PLN_bpro')=1, '';
insert into t.res(name,ok,info) select 'race: normal order (charge.success first) saves code', paystack_subscription_code='SUB_e', '' from subscriptions where user_id='88888888-0000-0000-0000-000000000008';
