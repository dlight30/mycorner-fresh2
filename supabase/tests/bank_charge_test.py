# Real-SQL tests for Paystack Pay with Bank (migration 020) on a throwaway local Postgres.
# Needs: pip install pgserver "psycopg[binary]".  Run from anywhere: python3 bank_charge_test.py
# Covers the database half only (atomic claim, idempotent settlement, permissions). The HTTP/Paystack half is tests/bank-pay-routes.test.ts.
import pgserver, psycopg, json, uuid, shutil, os, glob, threading
HERE = os.path.dirname(os.path.abspath(__file__)); MIG = os.path.join(HERE, '..', 'migrations')
shutil.rmtree('/tmp/pgtest_bank', ignore_errors=True)
srv = pgserver.get_server('/tmp/pgtest_bank'); uri = srv.get_uri(); conn = psycopg.connect(uri, autocommit=True)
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
A = str(uuid.uuid4())
conn.execute("insert into auth.users(id) values (%s)", (A,))
conn.execute("insert into profiles(user_id,full_name,username,account_type,category) values (%s,'Shop A','shop_a','business','Other')", (A,))
conn.execute("insert into subscriptions(user_id,plan_id,billing_interval,status,current_period_start,current_period_end) values (%s,'business_growth','monthly','active',now(),now()+interval '1 month')", (A,))
q('authenticated', A, "insert into business_profiles(user_id,name,category,contact_email,whatsapp) values (%s,'Shop A','Fashion and clothing','a@b.co','2348012345678')", (A,))
q('authenticated', A, "update business_profiles set published=true where user_id=%s", (A,))
q('authenticated', A, "insert into business_delivery_settings(user_id,orders_enabled,delivery_enabled,collection_enabled,delivery_fee,allow_cash,allow_transfer,bank_instructions,allow_online) values (%s,true,true,true,500,true,true,'GTB 0123456789',true)", (A,))
item = q('authenticated', A, "insert into business_items(user_id,name,price,kind) values (%s,'Tee',1000,'product') returning id", (A,))[1][0][0]
cust = json.dumps({'name': 'Ada Obi', 'phone': '0801 234 5678', 'email': 'ada@x.co', 'address': '12 Palm St', 'instructions': ''})
def place(method='paystack'):
    r = q('anon', None, "select place_order('shop_a',%s,%s::jsonb,'delivery',%s,%s::jsonb,true)", (str(uuid.uuid4()), cust, method, json.dumps([{'item_id': str(item), 'qty': 1, 'variant_ids': [], 'addon_ids': []}])))
    assert r[0] == 'ok', r; return r[1][0][0]['ref']
oid = lambda ref: conn.execute("select id from orders where ref=%s", (ref,)).fetchone()[0]
rec = lambda o: conn.execute("select status, provider_reference, charge_channel from payment_records where order_id=%s", (o,)).fetchone()
claim = lambda o, exp, new, c=None, role='service_role': q(role, None, "select claim_bank_charge(%s,%s,%s)", (o, exp, new), c)
SETTLE = lambda ref, amt, ev, cur='NGN': q('service_role', None, "select settle_paystack(%s,%s,%s,%s,'{}'::jsonb,150,false)", (ref, amt, cur, ev))

# --- claim: atomic compare-and-set on the payment reference ---
r1 = place(); o1 = oid(r1)
check('new order has no provider reference and no charge channel', rec(o1) == ('awaiting_payment', None, None), rec(o1))
check('first claim wins', claim(o1, None, 'MCPS-A1')[1][0][0] == 'claimed')
check('claim records the reference + bank channel', rec(o1) == ('awaiting_payment', 'MCPS-A1', 'bank'), rec(o1))
check('second submission with the same stale expectation is refused (no second debit)', claim(o1, None, 'MCPS-A2')[1][0][0] == 'conflict' and rec(o1)[1] == 'MCPS-A1')
check('retry after a failed attempt (correct expectation) is allowed', claim(o1, 'MCPS-A1', 'MCPS-A3')[1][0][0] == 'claimed' and rec(o1)[1] == 'MCPS-A3')
check('browser roles cannot call claim_bank_charge', all(claim(o1, 'MCPS-A3', 'X', role=ro)[0] == 'err' for ro in ('anon', 'authenticated')))
check('cash order cannot be claimed for a bank charge', claim(oid(place('cash')), None, 'MCPS-C1')[1][0][0] == 'not_payable')

# --- true concurrency: 8 simultaneous submissions, exactly one claim ---
r2 = place(); o2 = oid(r2); out = []; conns = [psycopg.connect(uri, autocommit=True) for _ in range(8)]
def go(i): out.append(claim(o2, None, f'MCPS-RACE{i}', c=conns[i])[1][0][0])
ts = [threading.Thread(target=go, args=(i,)) for i in range(8)]; [t.start() for t in ts]; [t.join() for t in ts]
check('8 concurrent submissions -> exactly 1 claimed, 7 conflict', out.count('claimed') == 1 and out.count('conflict') == 7, out)

# --- settlement: amount-checked, idempotent, no duplicate fulfilment ---
total = int(conn.execute("select round(total*100) from orders where id=%s", (o1,)).fetchone()[0])
check('settle with wrong amount is rejected and not paid', SETTLE('MCPS-A3', total - 1, 'ev0')[1][0][0] == 'amount_mismatch' and conn.execute("select payment_status from orders where id=%s", (o1,)).fetchone()[0] != 'paid')
# a mismatch marks that attempt failed; a fresh attempt must still be possible and settle once
check('after a failed attempt a new claim is allowed', claim(o1, 'MCPS-A3', 'MCPS-A4')[1][0][0] == 'claimed')
check('correct amount settles to paid', SETTLE('MCPS-A4', total, 'ev1')[1][0][0] == 'paid')
check('order + payment record are paid', conn.execute("select payment_status from orders where id=%s", (o1,)).fetchone()[0] == 'paid' and rec(o1)[0] == 'paid')
check('webhook retry (same event id) is a no-op', SETTLE('MCPS-A4', total, 'ev1')[1][0][0] == 'duplicate')
check('verify + webhook (different event id) cannot settle twice', SETTLE('MCPS-A4', total, 'ev2')[1][0][0] == 'already_paid')
check('exactly one platform transaction for the order', conn.execute("select count(*) from platform_transactions where order_id=%s", (o1,)).fetchone()[0] == 1)
check('a paid order can never be claimed again', claim(o1, 'MCPS-A4', 'MCPS-A5')[1][0][0] == 'already_paid' and rec(o1)[1] == 'MCPS-A4')
check('wrong currency is rejected', SETTLE('MCPS-A4', total, 'ev3', 'USD')[1][0][0] in ('already_paid', 'amount_mismatch'))

# --- cancelled orders and subscription isolation ---
r3 = place(); o3 = oid(r3)
q('authenticated', A, "select update_order_status(%s,'cancelled')", (o3,))
check('cancelled order cannot be claimed', claim(o3, None, 'MCPS-D1')[1][0][0] == 'not_payable')
subs_before = conn.execute("select count(*), max(status) from subscriptions").fetchone()
r4 = place(); o4 = oid(r4); claim(o4, None, 'MCPS-E1'); t4 = int(conn.execute("select round(total*100) from orders where id=%s", (o4,)).fetchone()[0]); SETTLE('MCPS-E1', t4, 'ev9')
check('bank-charge settlement never touches subscriptions', conn.execute("select count(*), max(status) from subscriptions").fetchone() == subs_before)
print(f'\n{sum(res)}/{len(res)} passed'); raise SystemExit(0 if all(res) else 1)
