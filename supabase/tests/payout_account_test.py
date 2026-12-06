# Real-SQL test for migration 022 (seller payout account) on a throwaway local Postgres.
# Needs: pip install pgserver "psycopg[binary]".  Run: python3 payout_account_test.py
# It builds the database from migrations 001-021, then REPRODUCES THE PRODUCTION DRIFT (a constraint named payout_has_a_subaccount that tests a
# different column than the one the app writes, plus a legacy flw_subaccount_id column holding real data), applies 022, and proves:
#   the exact production insert now succeeds, legacy data is preserved and copied forward, the rule still rejects a row with no subaccount,
#   the atomic save function writes both tables or neither, and 022 can be applied twice.
import pgserver, psycopg, uuid, shutil, os, glob
HERE = os.path.dirname(os.path.abspath(__file__)); MIG = os.path.join(HERE, '..', 'migrations')
shutil.rmtree('/tmp/pgtest_payout', ignore_errors=True)
srv = pgserver.get_server('/tmp/pgtest_payout'); conn = psycopg.connect(srv.get_uri(), autocommit=True)
conn.execute(open(os.path.join(HERE, 'local_stubs.sql')).read())
num = lambda f: int(os.path.basename(f)[:3])
files = [f for f in sorted(glob.glob(os.path.join(MIG, '0*.sql'))) if not (14 <= num(f) <= 19)]
for f in files:
    if num(f) < 22: conn.execute(open(f).read())
res = []
def check(name, cond, info=''): res.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + name + ('' if cond else f'  -> {info}'))
def run(sql, params=None):
    try:
        cur = conn.execute(sql, params); return ('ok', cur.fetchall() if cur.description else None)
    except Exception as e: return ('err', getattr(getattr(e, 'diag', None), 'sqlstate', None) or str(e).split('\n')[0], str(e).split('\n')[0])

A, B, C = (str(uuid.uuid4()) for _ in range(3))
for u, name in ((A, 'a'), (B, 'b'), (C, 'c')):
    conn.execute("insert into auth.users(id) values (%s)", (u,))
    conn.execute("insert into profiles(user_id,full_name,username,account_type,category) values (%s,%s,%s,'business','Other')", (u, 'Shop ' + name, 'shop_' + name))
    conn.execute("insert into business_profiles(user_id,name,category,contact_email,whatsapp) values (%s,%s,'Fashion and clothing','x@y.co','2348012345678')", (u, 'Shop ' + name))

# ---- reproduce production drift: wrong-column constraint under the production name, and a legacy column with real data ----
conn.execute("alter table business_payout_accounts drop constraint payout_has_subaccount")
conn.execute("alter table business_payout_accounts add column flw_subaccount_id text")
conn.execute("alter table business_delivery_settings add column flw_subaccount_id text")
conn.execute("alter table business_payout_accounts add constraint payout_has_a_subaccount check (subaccount_code is not null or flw_subaccount_id is not null)")
prod_insert = "insert into business_payout_accounts(user_id,bank_code,bank_name,account_name,account_last4,flutterwave_subaccount_id) values (%s,'044','Access Bank','ADA OBI','0031','RS_NEW111')"
r = run(prod_insert, (A,))
check('BEFORE 022: the production insert fails with 23514 payout_has_a_subaccount (bug reproduced)', r[0] == 'err' and r[1] == '23514' and 'payout_has_a_subaccount' in r[2], r)
# a legacy row that only the old column knows about, and a Paystack-era row
conn.execute("insert into business_payout_accounts(user_id,bank_code,bank_name,account_name,account_last4,flw_subaccount_id) values (%s,'058','GTBank','BOLA','1111','RS_LEGACY1')", (B,))
conn.execute("insert into business_delivery_settings(user_id, flw_subaccount_id) values (%s,'RS_LEGACY1')", (B,))
conn.execute("insert into business_payout_accounts(user_id,bank_code,bank_name,account_name,account_last4,subaccount_code) values (%s,'044','Access Bank','CHI','2222','ACCT_old1')", (C,))

# ---- apply 022 (twice: it must be safe to re-run) ----
sql22 = open(os.path.join(MIG, '022_payout_subaccount_fix.sql')).read()
conn.execute(sql22); conn.execute(sql22)
check('022 applies, and applies a second time without error', True)
check('legacy values copied forward, old column kept', conn.execute("select flutterwave_subaccount_id from business_payout_accounts where user_id=%s", (B,)).fetchone()[0] == 'RS_LEGACY1'
      and conn.execute("select flutterwave_subaccount_id, flw_subaccount_id from business_delivery_settings where user_id=%s", (B,)).fetchone() == ('RS_LEGACY1', 'RS_LEGACY1'))
check('Paystack-era row untouched', conn.execute("select subaccount_code, flutterwave_subaccount_id from business_payout_accounts where user_id=%s", (C,)).fetchone() == ('ACCT_old1', None))
r = run(prod_insert, (A,))
check('AFTER 022: the exact production insert is accepted', r[0] == 'ok', r)
check('exactly one rule named like the production one exists and it tests flutterwave_subaccount_id', conn.execute(
    "select count(*) from pg_constraint where conrelid='business_payout_accounts'::regclass and contype='c' and conname in ('payout_has_a_subaccount','payout_has_subaccount') and pg_get_constraintdef(oid) ilike '%flutterwave_subaccount_id%'").fetchone()[0] == 1)
conn.execute("insert into auth.users(id) values ('00000000-0000-0000-0000-0000000000dd')")
conn.execute("insert into profiles(user_id,full_name,username,account_type,category) values ('00000000-0000-0000-0000-0000000000dd','D','shop_d','business','Other')")
conn.execute("insert into business_profiles(user_id,name,category,contact_email,whatsapp) values ('00000000-0000-0000-0000-0000000000dd','Shop d','Fashion and clothing','x@y.co','2348012345678')")
r = run("insert into business_payout_accounts(user_id,bank_code,bank_name,account_name,account_last4) values ('00000000-0000-0000-0000-0000000000dd','044','Access Bank','X','9999')")
check('a payout row with no subaccount id at all is rejected by payout_has_a_subaccount (23514)', r[0] == 'err' and r[1] == '23514', r)
check('a malformed id is still rejected', run("update business_payout_accounts set flutterwave_subaccount_id='ACCT_bad' where user_id=%s", (A,))[0] == 'err')

# ---- the atomic save function ----
conn.execute("delete from business_payout_accounts where user_id=%s", (A,))
fn = "select save_flw_payout_account(%s,%s,%s,%s,%s,%s)"
r = run(fn, (A, '044', 'Access Bank', 'ADA OBI', '0031', 'RS_AAA111'))
check('save_flw_payout_account creates the payout account AND the delivery settings subaccount', r[0] == 'ok'
      and conn.execute("select flutterwave_subaccount_id from business_payout_accounts where user_id=%s", (A,)).fetchone()[0] == 'RS_AAA111'
      and conn.execute("select flutterwave_subaccount_id from business_delivery_settings where user_id=%s", (A,)).fetchone()[0] == 'RS_AAA111')
r = run(fn, (A, '058', 'GTBank', 'ADA OBI', '6789', 'RS_AAA222'))
check('updating an existing account moves both tables to the new subaccount, still one row each', r[0] == 'ok'
      and conn.execute("select account_last4, flutterwave_subaccount_id, bank_code from business_payout_accounts where user_id=%s", (A,)).fetchone() == ('6789', 'RS_AAA222', '058')
      and conn.execute("select count(*) from business_payout_accounts where user_id=%s", (A,)).fetchone()[0] == 1
      and conn.execute("select flutterwave_subaccount_id from business_delivery_settings where user_id=%s", (A,)).fetchone()[0] == 'RS_AAA222')
r = run(fn, (A, '044', 'Access Bank', 'ADA OBI', '0031', 'RS_LEGACY1'))
check('a subaccount already used by another business is refused (23505)', r[0] == 'err' and r[1] == '23505', r)
check('...and the failed update left the existing payout account and delivery settings exactly as they were', conn.execute("select account_last4, flutterwave_subaccount_id from business_payout_accounts where user_id=%s", (A,)).fetchone() == ('6789', 'RS_AAA222')
      and conn.execute("select flutterwave_subaccount_id from business_delivery_settings where user_id=%s", (A,)).fetchone()[0] == 'RS_AAA222')
check('a non-Flutterwave id is refused by the function (22023)', run(fn, (A, '044', 'Access Bank', 'X', '0031', 'ACCT_nope'))[1] == '22023')
check('the Paystack subaccount_code of an old row is preserved when it is re-saved', run(fn, (C, '044', 'Access Bank', 'CHI', '2222', 'RS_CCC333'))[0] == 'ok'
      and conn.execute("select subaccount_code, flutterwave_subaccount_id from business_payout_accounts where user_id=%s", (C,)).fetchone() == ('ACCT_old1', 'RS_CCC333'))
# permissions: only the server may call it
conn.execute("reset role"); conn.execute("set role authenticated")
check('a signed-in seller cannot call it (cannot point payouts anywhere)', run(fn, (A, '044', 'Access Bank', 'X', '0031', 'RS_HACK1'))[0] == 'err')
conn.execute("reset role")
print(f'\n{sum(res)}/{len(res)} passed'); raise SystemExit(0 if all(res) else 1)
