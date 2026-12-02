# Real-SQL tests for the Flutterwave payment lifecycle (migration 021) on a throwaway local Postgres.
# Needs: pip install pgserver "psycopg[binary]".  Run: python3 flutterwave_test.py
# Covers the DATABASE half: attempts, atomic Mono claim, idempotent settlement, split bookkeeping, subscriptions, renewals, refunds, permissions.
# The HTTP/Flutterwave half is tests/flutterwave-*.test.ts (mocked). Nothing here talks to Flutterwave.
import pgserver, psycopg, json, uuid, shutil, os, glob, threading
HERE = os.path.dirname(os.path.abspath(__file__)); MIG = os.path.join(HERE, '..', 'migrations')
shutil.rmtree('/tmp/pgtest_flw', ignore_errors=True)
srv = pgserver.get_server('/tmp/pgtest_flw'); uri = srv.get_uri(); conn = psycopg.connect(uri, autocommit=True)
conn.execute(open(os.path.join(HERE, 'local_stubs.sql')).read())
# 014-019 are template-catalog data batches (they redefine each other's helper functions) and do not affect payments, so they are skipped here.
files = [f for f in sorted(glob.glob(os.path.join(MIG, '0*.sql'))) if not (14 <= int(os.path.basename(f)[:3]) <= 19)]
for f in files: conn.execute(open(f).read())
print('migrations applied:', ', '.join(os.path.basename(f)[:3] for f in files))
res = []
def check(name, cond, info=''): res.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + name + ('' if cond else f'  -> {info}'))
def q(role, uid, sql, params=None, c=None):
    c = c or conn; c.execute("reset role"); c.execute(f"set role {role}"); c.execute("select set_config('request.jwt.claim.sub', %s, false)", (uid or '',))
    try:
        cur = c.execute(sql, params); return ('ok', cur.fetchall() if cur.description else None)
    except Exception as e: return ('err', str(e).split('\n')[0])
    finally: c.execute("reset role")
val = lambda sql, params=None: q('service_role', None, sql, params)[1][0][0]
A = str(uuid.uuid4())
conn.execute("insert into auth.users(id) values (%s)", (A,))
conn.execute("insert into profiles(user_id,full_name,username,account_type,category) values (%s,'Shop A','shop_a','business','Other')", (A,))
conn.execute("insert into subscriptions(user_id,plan_id,billing_interval,status,current_period_start,current_period_end) values (%s,'business_growth','monthly','active',now(),now()+interval '1 month')", (A,))
q('authenticated', A, "insert into business_profiles(user_id,name,category,contact_email,whatsapp) values (%s,'Shop A','Fashion and clothing','a@b.co','2348012345678')", (A,))
q('authenticated', A, "update business_profiles set published=true where user_id=%s", (A,))
q('authenticated', A, "insert into business_delivery_settings(user_id,orders_enabled,delivery_enabled,collection_enabled,delivery_fee,allow_cash,allow_transfer,bank_instructions,allow_online) values (%s,true,true,true,500,true,true,'GTB 0123456789',true)", (A,))
item = q('authenticated', A, "insert into business_items(user_id,name,price,kind) values (%s,'Tee',1000,'product') returning id", (A,))[1][0][0]
cust = json.dumps({'name': 'Ada Obi', 'phone': '0801 234 5678', 'email': 'ada@x.co', 'address': '12 Palm St', 'instructions': ''})
def place(method='flutterwave'):
    r = q('anon', None, "select place_order('shop_a',%s,%s::jsonb,'delivery',%s,%s::jsonb,true)", (str(uuid.uuid4()), cust, method, json.dumps([{'item_id': str(item), 'qty': 1, 'variant_ids': [], 'addon_ids': []}])))
    return r
placed = lambda m='flutterwave': place(m)[1][0][0]['ref']
oid = lambda ref: conn.execute("select id from orders where ref=%s", (ref,)).fetchone()[0]
total = lambda o: int(conn.execute("select round(total*100) from orders where id=%s", (o,)).fetchone()[0])
rec = lambda o: conn.execute("select status, provider_reference, charge_channel, provider from payment_records where order_id=%s", (o,)).fetchone()
reg = lambda o, ref, sub=None, comm=None: val("select register_flw_checkout(%s,%s,%s,%s)", (o, ref, sub, comm))
claim = lambda o, exp, new, c=None, role='service_role': q(role, None, "select claim_mono_charge(%s,%s,%s)", (o, exp, new), c)
SETTLE = lambda ref, amt, ev, cur='NGN', live=False, tx=1001: val("select settle_flutterwave_order(%s,%s,%s,%s,%s,'{}'::jsonb,150,%s)", (ref, tx, amt, cur, ev, live))
paid = lambda o: conn.execute("select payment_status from orders where id=%s", (o,)).fetchone()[0]

# --- method gating: flutterwave is the only online method; new Paystack orders are refused ---
check("placing a 'flutterwave' order works", place('flutterwave')[0] == 'ok', place('flutterwave'))
check("placing a NEW 'paystack' order is refused", place('paystack')[0] == 'err', place('paystack'))
o1 = oid(placed())
check('new order record is tagged flutterwave and has no reference yet', rec(o1) == ('awaiting_payment', None, None, 'flutterwave'), rec(o1))

# --- hosted checkout attempts: several may exist, ANY of them can be the one that is paid ---
check('register first checkout attempt', reg(o1, 'MCO-A1', 'RS_SHOPA', 12345) == 'registered')
check('register a second checkout attempt (customer reopened the link)', reg(o1, 'MCO-A2', 'RS_SHOPA', 12345) == 'registered' and rec(o1)[1] == 'MCO-A2')
check('settling the OLDER attempt still finds the order (no lost payment)', SETTLE('MCO-A1', total(o1), 'ev1') == 'paid' and paid(o1) == 'paid')
check('payment record is paid, flutterwave, with the split recorded', conn.execute("select status, provider, flw_subaccount_id, flw_commission_kobo, flw_transaction_id from payment_records where order_id=%s", (o1,)).fetchone() == ('paid', 'flutterwave', 'RS_SHOPA', 12345, 1001))
check('webhook retry (same event id) is a no-op', SETTLE('MCO-A1', total(o1), 'ev1') == 'duplicate')
check('verify + webhook (different event id) cannot settle twice', SETTLE('MCO-A1', total(o1), 'ev2') == 'already_paid')
check('customer ALSO paying the second link is flagged duplicate_paid, order not touched twice', SETTLE('MCO-A2', total(o1), 'ev3', tx=1002) == 'duplicate_paid' and conn.execute("select outcome from payment_attempts where tx_ref='MCO-A2'").fetchone()[0] == 'duplicate_paid')
pt = conn.execute("select provider, settlement, commission_kobo, gateway_fee_kobo, seller_net_kobo, gross_kobo from platform_transactions where order_id=%s", (o1,)).fetchall()
check('exactly one platform transaction, split settlement, commission = what we instructed', len(pt) == 1 and pt[0][:3] == ('flutterwave', 'split', 12345) and pt[0][4] == pt[0][5] - 12345 - 150, pt)
check('a paid order cannot register or claim a new attempt', reg(o1, 'MCO-A3') == 'already_paid' and claim(o1, 'MCO-A2', 'MCO-A3')[1][0][0] == 'already_paid')
check('unknown reference is not settled', SETTLE('MCO-NOPE', 1, 'ev4') == 'unknown_reference')

# --- amount / currency checks ---
o2 = oid(placed()); reg(o2, 'MCO-B1')
check('wrong amount -> amount_mismatch, order NOT paid', SETTLE('MCO-B1', total(o2) - 1, 'evb1') == 'amount_mismatch' and paid(o2) != 'paid')
o3 = oid(placed()); reg(o3, 'MCO-C1')
check('wrong currency -> amount_mismatch, order NOT paid', SETTLE('MCO-C1', total(o3), 'evc1', 'USD') == 'amount_mismatch' and paid(o3) != 'paid')
check('a fresh attempt after a rejected one can still be paid', reg(o3, 'MCO-C2') == 'registered' and SETTLE('MCO-C2', total(o3), 'evc2') == 'paid')

# --- live money without a split is recorded honestly as platform_held (never silently treated as settled to the seller) ---
o4 = oid(placed()); reg(o4, 'MCO-D1', None, None)
check('live payment with no split is recorded platform_held', SETTLE('MCO-D1', total(o4), 'evd1', 'NGN', True) == 'paid' and val("select settlement from platform_transactions where order_id=%s", (o4,)) == 'platform_held')
o5 = oid(placed()); reg(o5, 'MCO-E1')
check('test-mode payment is recorded as test settlement', SETTLE('MCO-E1', total(o5), 'eve1') == 'paid' and val("select settlement from platform_transactions where order_id=%s", (o5,)) == 'test')

# --- failed attempts: only the LATEST attempt marks the order failed, and never a paid order ---
o6 = oid(placed()); reg(o6, 'MCO-F1'); reg(o6, 'MCO-F2')
q('service_role', None, "select fail_flutterwave_attempt('MCO-F1')")
check('an OLD attempt failing does not fail the order (a newer attempt is live)', paid(o6) == 'awaiting_payment', paid(o6))
q('service_role', None, "select fail_flutterwave_attempt('MCO-F2')")
check('the LATEST attempt failing marks the order failed', paid(o6) == 'failed')
check('order can be retried after failure and then paid', reg(o6, 'MCO-F3') == 'registered' and SETTLE('MCO-F3', total(o6), 'evf3') == 'paid')
q('service_role', None, "select fail_flutterwave_attempt('MCO-F3')")
check('failing a paid attempt changes nothing', paid(o6) == 'paid')

# --- Pay with Bank (Mono): atomic compare-and-set, one debit per order ---
o7 = oid(placed())
check('first Mono claim wins and records the bank channel', claim(o7, None, 'MCO-M1')[1][0][0] == 'claimed' and rec(o7) == ('awaiting_payment', 'MCO-M1', 'bank', 'flutterwave'), rec(o7))
check('a stale second submission is refused (no second debit)', claim(o7, None, 'MCO-M2')[1][0][0] == 'conflict' and rec(o7)[1] == 'MCO-M1')
check('mono claim records NO split (Mono has no documented split parameter)', conn.execute("select flw_subaccount_id, flw_commission_kobo from payment_records where order_id=%s", (o7,)).fetchone() == (None, None))
check('redirect url is stored only if https', (q('service_role', None, "select save_mono_redirect('MCO-M1','http://evil.example')"), conn.execute("select provider_payload from payment_records where order_id=%s", (o7,)).fetchone()[0])[1] is None)
q('service_role', None, "select save_mono_redirect('MCO-M1','https://mono.example/auth/abc')")
check('https redirect is stored for resume', conn.execute("select provider_payload->>'mono_redirect' from payment_records where order_id=%s", (o7,)).fetchone()[0] == 'https://mono.example/auth/abc')
check('retry with the correct expectation is allowed', claim(o7, 'MCO-M1', 'MCO-M3')[1][0][0] == 'claimed')
check('browser roles cannot call claim_mono_charge', all(claim(o7, 'MCO-M3', 'X', role=ro)[0] == 'err' for ro in ('anon', 'authenticated')))
check('cash order cannot be claimed for a bank charge', claim(oid(placed('cash')), None, 'MCO-C0')[1][0][0] == 'not_payable')
o8 = oid(placed()); out = []; conns = [psycopg.connect(uri, autocommit=True) for _ in range(8)]
def go(i): out.append(claim(o8, None, f'MCO-RACE{i}', c=conns[i])[1][0][0])
ts = [threading.Thread(target=go, args=(i,)) for i in range(8)]; [t.start() for t in ts]; [t.join() for t in ts]
check('8 concurrent Mono submissions -> exactly 1 claimed, 7 conflict', out.count('claimed') == 1 and out.count('conflict') == 7, out)
o9 = oid(placed()); q('authenticated', A, "select update_order_status(%s,'cancelled')", (o9,))
check('cancelled order cannot be claimed or registered', claim(o9, None, 'MCO-X1')[1][0][0] == 'not_payable' and reg(o9, 'MCO-X2') == 'not_payable')

# --- permissions: browser roles can call none of the settlement functions ---
for fn, args in [("settle_flutterwave_order('x',1,1,'NGN','e','{}'::jsonb)", ''), ("fail_flutterwave_attempt('x')", ''), ("settle_flutterwave_subscription('x',1,1,'NGN','e','{}'::jsonb)", ''),
                 ("settle_flutterwave_renewal('a@b.co',1,'r',1,'NGN','e')", ''), ("mark_flutterwave_past_due('a@b.co',1)", ''), ("flutterwave_subscription_cancelled('a@b.co',1)", ''),
                 ("apply_flutterwave_refund(1,'completed')", ''), ("register_flw_checkout(gen_random_uuid(),'x',null,null)", ''), ("save_mono_redirect('x','https://x')", '')]:
    check(f'anon/authenticated cannot call {fn.split("(")[0]}', all(q(ro, None, f"select {fn}")[0] == 'err' for ro in ('anon', 'authenticated')))

# --- subscriptions ---
U = str(uuid.uuid4()); conn.execute("insert into auth.users(id,email) values (%s,'sub@x.co')", (U,))
conn.execute("insert into profiles(user_id,full_name,username,account_type,category) values (%s,'Sub','sub_user','business','Other')", (U,))
conn.execute("insert into business_profiles(user_id,name,category,contact_email) values (%s,'Sub Shop','Other','s@x.co')", (U,))
prices = conn.execute("select price_monthly_kobo, price_annual_kobo from subscription_plans where id='business_pro'").fetchone()
check('plan prices are unchanged by the migration (Business Pro 6,000 / 60,000)', prices == (600000, 6000000), prices)
check('other plan prices unchanged (Portfolio Pro 5,000/50,000, Business Growth 10,000/100,000)', conn.execute("select price_monthly_kobo, price_annual_kobo from subscription_plans where id in ('portfolio_pro') order by id").fetchone() == (500000, 5000000) and conn.execute("select price_monthly_kobo, price_annual_kobo from subscription_plans where id='business_growth'").fetchone() == (1000000, 10000000))
def start(ref, plan='business_pro', interval='monthly', flw_plan=777):
    r = q('service_role', None, "select start_subscription_payment(%s,%s,%s,%s)", (U, plan, interval, ref))
    if r[0] == 'ok': conn.execute("update subscription_payments set provider='flutterwave', flw_plan_id=%s where reference=%s", (flw_plan, ref))
    return r
SUBSET = lambda ref, amt, ev, cur='NGN', tx=2001, email='sub@x.co': val("select settle_flutterwave_subscription(%s,%s,%s,%s,%s,'{}'::jsonb,9000,%s)", (ref, tx, amt, cur, ev, email))
check('start subscription payment returns the exact plan price', start('MCSUB-1')[1][0][0] == 600000)
check('wrong amount is rejected, nothing activated', SUBSET('MCSUB-1', 500, 'sv1') == 'amount_mismatch' and conn.execute("select status from subscriptions where user_id=%s and kind='business'", (U,)).fetchone()[0] == 'pending_payment')
start('MCSUB-2')
check('wrong currency is rejected', SUBSET('MCSUB-2', 600000, 'sv2', 'USD') == 'amount_mismatch')
start('MCSUB-3')
check('correct payment activates, tagged flutterwave and recurring', SUBSET('MCSUB-3', 600000, 'sv3') == 'paid' and conn.execute("select status, provider, flw_plan_id, flw_customer_email from subscriptions where user_id=%s and kind='business'", (U,)).fetchone() == ('active', 'flutterwave', 777, 'sub@x.co'))
check('same event twice -> duplicate (no double extension)', SUBSET('MCSUB-3', 600000, 'sv3') == 'duplicate')
check('different event, same reference -> already_paid', SUBSET('MCSUB-3', 600000, 'sv3b') == 'already_paid')
check('unknown reference is not activated', SUBSET('MCSUB-NOPE', 600000, 'sv4') == 'unknown_reference')
ent = q('authenticated', U, "select my_entitlements('business')")[1][0][0]
check('entitlements: recurring true, needs_reauth false for a Flutterwave plan subscription', ent['recurring'] is True and ent['needs_reauth'] is False, ent)
end1 = conn.execute("select current_period_end from subscriptions where user_id=%s and kind='business'", (U,)).fetchone()[0]
REN = lambda ref, amt, ev, email='sub@x.co', tx=3001, cur='NGN': val("select settle_flutterwave_renewal(%s,%s,%s,%s,%s,%s,9000)", (email, tx, ref, amt, cur, ev))
check('renewal with the exact plan price extends the period', REN('FLWR-3001', 600000, 'rv1') == 'renewed' and conn.execute("select current_period_end from subscriptions where user_id=%s and kind='business'", (U,)).fetchone()[0] > end1)
end2 = conn.execute("select current_period_end from subscriptions where user_id=%s and kind='business'", (U,)).fetchone()[0]
check('same renewal event again -> duplicate, no second extension', REN('FLWR-3001', 600000, 'rv1') == 'duplicate' and conn.execute("select current_period_end from subscriptions where user_id=%s and kind='business'", (U,)).fetchone()[0] == end2)
check('same renewal transaction under a new event id -> duplicate, no second extension', REN('FLWR-3001', 600000, 'rv1b') == 'duplicate' and conn.execute("select current_period_end from subscriptions where user_id=%s and kind='business'", (U,)).fetchone()[0] == end2)
check('renewal with the wrong amount is refused', REN('FLWR-3002', 1, 'rv2', tx=3002) == 'amount_mismatch')
check('renewal for an unknown customer is refused', REN('FLWR-3003', 600000, 'rv3', 'nobody@x.co', 3003) == 'unknown_customer')
check('renewal in the wrong currency is refused', REN('FLWR-3004', 600000, 'rv4', tx=3004, cur='USD') == 'amount_mismatch')
check('failed recurring charge marks past_due', val("select mark_flutterwave_past_due('sub@x.co',600000)") == 1 and conn.execute("select status from subscriptions where user_id=%s and kind='business'", (U,)).fetchone()[0] == 'past_due')
check('a later successful renewal restores active', REN('FLWR-3005', 600000, 'rv5', tx=3005) == 'renewed' and conn.execute("select status from subscriptions where user_id=%s and kind='business'", (U,)).fetchone()[0] == 'active')
check('subscription.cancelled keeps access until period end', val("select flutterwave_subscription_cancelled('sub@x.co',777)") == 1 and conn.execute("select status, cancel_at_period_end, current_period_end > now() from subscriptions where user_id=%s and kind='business'", (U,)).fetchone() == ('cancelled', True, True))
check('cancelling a subscription with the wrong plan id changes nothing', val("select flutterwave_subscription_cancelled('sub@x.co',999)") == 0)
check('a cancelled recurring Flutterwave subscription cannot be reactivated (provider side is cancelled)', q('authenticated', U, "select reactivate_my_subscription('business')")[0] == 'err')
# promo / one-off (no payment plan): not recurring
U2 = str(uuid.uuid4()); conn.execute("insert into auth.users(id,email) values (%s,'p@x.co')", (U2,))
conn.execute("insert into profiles(user_id,full_name,username,account_type,category) values (%s,'Pat Q','p_user','business','Other')", (U2,))
conn.execute("insert into business_profiles(user_id,name,category,contact_email) values (%s,'P Shop','Other','p@x.co')", (U2,))
q('service_role', None, "select start_subscription_payment(%s,'business_pro','monthly','MCSUB-P1')", (U2,))
conn.execute("update subscription_payments set provider='flutterwave' where reference='MCSUB-P1'")
check('a one-off (no plan) payment activates but is NOT recurring', val("select settle_flutterwave_subscription('MCSUB-P1',4001,600000,'NGN','sp1','{}'::jsonb,0,'p@x.co')") == 'paid' and q('authenticated', U2, "select my_entitlements('business')")[1][0][0]['recurring'] is False)
check('a Paystack-provider subscription payment cannot be settled through Flutterwave', (lambda: (conn.execute("insert into subscription_payments(user_id,plan_id,billing_interval,amount_kobo,reference) values (%s,'business_pro','monthly',600000,'MCSUB-OLD')", (U2,)), val("select settle_flutterwave_subscription('MCSUB-OLD',4002,600000,'NGN','sp2','{}'::jsonb,0,'p@x.co')"))[1] == 'wrong_provider')())

# --- legacy Paystack subscription: kept, tagged, flagged for re-authorisation, never relabelled as Flutterwave ---
L = str(uuid.uuid4()); conn.execute("insert into auth.users(id,email) values (%s,'l@x.co')", (L,))
conn.execute("insert into profiles(user_id,full_name,username,account_type,category) values (%s,'Lee Q','l_user','business','Other')", (L,))
conn.execute("insert into subscriptions(user_id,kind,plan_id,billing_interval,status,current_period_start,current_period_end,paystack_customer_code,paystack_subscription_code,paystack_email_token,provider) values (%s,'business','business_pro','monthly','active',now(),now()+interval '10 days','CUS_old','SUB_old','tok','paystack')", (L,))
e = q('authenticated', L, "select my_entitlements('business')")[1][0][0]
check('legacy Paystack subscription: still active, NOT recurring, needs_reauth true', e['status'] == 'active' and e['recurring'] is False and e['needs_reauth'] is True, e)
check('legacy subscription is never matched by a Flutterwave renewal', val("select settle_flutterwave_renewal('l@x.co',5001,'FLWR-5001',600000,'NGN','rl1',0)") == 'unknown_customer')
check('legacy Paystack columns and codes are preserved', conn.execute("select paystack_subscription_code, provider from subscriptions where user_id=%s", (L,)).fetchone() == ('SUB_old', 'paystack'))

# --- history: old Paystack records survive and stay distinguishable ---
check('historic columns/functions still exist (nothing destructive)', conn.execute("select count(*) from information_schema.columns where table_name='subscriptions' and column_name in ('paystack_customer_code','paystack_subscription_code','paystack_email_token')").fetchone()[0] == 3 and conn.execute("select count(*) from pg_proc where proname in ('settle_paystack','claim_bank_charge','settle_renewal')").fetchone()[0] >= 3)
check('platform transactions default to the paystack provider for old rows', conn.execute("select column_default from information_schema.columns where table_name='platform_transactions' and column_name='provider'").fetchone()[0].startswith("'paystack'"))

# --- seller subaccount protection ---
check('seller cannot set their own Flutterwave subaccount (update)', q('authenticated', A, "update business_delivery_settings set flw_subaccount_id='RS_ATTACKER' where user_id=%s", (A,))[0] == 'ok' and conn.execute("select flw_subaccount_id from business_delivery_settings where user_id=%s", (A,)).fetchone()[0] is None)
conn.execute("select set_config('request.jwt.claim.sub','',false)")  # act as the platform (no signed-in user), like the service role / SQL editor
conn.execute("update business_delivery_settings set flw_subaccount_id='RS_SHOPA' where user_id=%s", (A,))
check('platform can set it, and a later seller update cannot change it', q('authenticated', A, "update business_delivery_settings set flw_subaccount_id='RS_X', allow_cash=true where user_id=%s", (A,))[0] == 'ok' and conn.execute("select flw_subaccount_id from business_delivery_settings where user_id=%s", (A,)).fetchone()[0] == 'RS_SHOPA')
check('malformed subaccount id is rejected by the database', q('service_role', None, "update business_delivery_settings set flw_subaccount_id='ACCT_old' where user_id=%s", (A,))[0] == 'err')

# --- refunds ---
check('admins only: seller cannot read refunds or attempts', q('authenticated', A, "select count(*) from payment_refunds")[1][0][0] == 0 and q('authenticated', A, "select count(*) from payment_attempts")[1][0][0] == 0)
conn.execute("insert into payment_refunds(kind, order_id, flw_transaction_id, flw_refund_id, amount_kobo) values ('order', %s, 1001, 99, 10000)", (o1,))
check('refund webhook completes the refund and is idempotent', val("select apply_flutterwave_refund(99,'completed')") == 1 and val("select apply_flutterwave_refund(99,'completed')") == 1 and conn.execute("select status from payment_refunds where flw_refund_id=99").fetchone()[0] == 'completed')
check('unknown refund id updates nothing', val("select apply_flutterwave_refund(12345,'completed')") == 0)
print(f'\n{sum(res)}/{len(res)} passed'); raise SystemExit(0 if all(res) else 1)
