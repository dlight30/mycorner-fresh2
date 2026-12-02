# Applies migrations 001-004 to a throwaway local Postgres (pip install pgserver psycopg[binary]) and checks pricing, stock, security and payments.
# Run from this folder: python3 orders_test.py (paths below assume /home/claude/my-corner).
import pgserver, psycopg, json, uuid, shutil, os, sys
shutil.rmtree('/tmp/pgtest', ignore_errors=True)
srv = pgserver.get_server('/tmp/pgtest'); conn = psycopg.connect(srv.get_uri(), autocommit=True)
conn.execute("""create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users(id uuid primary key default gen_random_uuid());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create schema storage; create table storage.buckets(id text primary key,name text,public bool,file_size_limit int,allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text, owner uuid); alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql as $$ select (string_to_array(n,'/'))[1:array_length(string_to_array(n,'/'),1)-1] $$;
grant usage on schema public, auth, storage to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
grant all on all tables in schema storage to authenticated; grant select on storage.buckets to authenticated;""")
for f in ['001_profiles','002_portfolio','003_business','004_orders','005_subscriptions']:
    conn.execute(open(f'/home/claude/my-corner/supabase/migrations/{f}.sql').read())
print('migrations 001-004 applied')
A, B = str(uuid.uuid4()), str(uuid.uuid4())
for u, n in ((A,'shop_a'),(B,'shop_b')):
    conn.execute("insert into auth.users(id) values (%s)", (u,))
    conn.execute("insert into profiles(user_id,full_name,username,account_type,category) values (%s,%s,%s,'business','Other')", (u,n,n))
def q(role, uid, sql, params=None):
    conn.execute("reset role"); conn.execute(f"set role {role}"); conn.execute("select set_config('request.jwt.claim.sub', %s, false)", (uid or '',))
    try:
        cur = conn.execute(sql, params); r = cur.fetchall() if cur.description else None; return ('ok', r)
    except Exception as e: return ('err', str(e).split('\n')[0])
    finally: conn.execute("reset role")
res = []
def check(name, cond, info=''):
    res.append(cond); print(('PASS ' if cond else 'FAIL ') + name + ('' if cond else f'  -> {info}'))
def ok(r): return r[0]=='ok'
def err_has(r, s): return r[0]=='err' and s in r[1]

conn.execute("insert into subscriptions(user_id,plan_id,billing_interval,status,current_period_start,current_period_end) values (%s,'business_growth','monthly','active',now(),now()+interval '1 month')",(A,))
for u, n in ((A,'Shop A'),(B,'Shop B')):
    q('authenticated', u, "insert into business_profiles(user_id,name,category,contact_email,whatsapp) values (%s,%s,'Fashion and clothing','a@b.co','2348012345678')", (u,n))
    q('authenticated', u, "update business_profiles set published=true where user_id=%s", (u,))
    q('authenticated', u, "insert into business_delivery_settings(user_id,orders_enabled,delivery_enabled,collection_enabled,delivery_fee,allow_cash,allow_transfer,bank_instructions,allow_online) values (%s,true,true,true,500,true,true,'GTB 0123456789',true)", (u,))
check('owner cannot change own plan', err_has(q('authenticated',A,"update business_profiles set plan='x' where user_id=%s",(A,)),'plan'))
check('seller cannot set paystack subaccount', (q('authenticated',A,"update business_delivery_settings set paystack_subaccount_code='ACCT_x1' where user_id=%s returning paystack_subaccount_code",(A,))[1] or [[None]])[0][0] is None)
i1 = q('authenticated',A,"insert into business_items(user_id,name,price,stock,kind) values (%s,'Tee',1000,5,'product') returning id",(A,))[1][0][0]
i2 = q('authenticated',A,"insert into business_items(user_id,name,price,available,kind) values (%s,'Hidden',500,false,'product') returning id",(A,))[1][0][0]
i3 = q('authenticated',A,"insert into business_items(user_id,name,kind) values (%s,'Consult','service') returning id",(A,))[1][0][0]
ib = q('authenticated',B,"insert into business_items(user_id,name,price,kind) values (%s,'Other',100,'product') returning id",(B,))[1][0][0]
vS = q('authenticated',A,"insert into business_item_variants(item_id,user_id,group_name,label,price_delta,stock) values (%s,%s,'Size','S',0,10) returning id",(i1,A))[1][0][0]
vM = q('authenticated',A,"insert into business_item_variants(item_id,user_id,group_name,label,price_delta,stock) values (%s,%s,'Size','M',200,2) returning id",(i1,A))[1][0][0]
ad = q('authenticated',A,"insert into business_item_addons(item_id,user_id,name,price) values (%s,%s,'Gift wrap',100) returning id",(i1,A))[1][0][0]
for n in range(5): last = q('authenticated',B,"insert into business_items(user_id,name,price,kind) values (%s,%s,1,'product')",(B,f'x{n}'))
check('FREE business plan blocks the 6th item (server-side)', err_has(last,'ITEM_LIMIT_REACHED'), last)
check('paid Growth plan allows more than 5 items', ok(q('authenticated',A,"insert into business_items(user_id,name,price,kind) values (%s,'extra',1,'product')",(A,))) and ok(q('authenticated',A,"insert into business_items(user_id,name,price,kind) values (%s,'extra2',1,'product')",(A,))))
cust = json.dumps({'name':'Ada Obi','phone':'0801 234 5678','email':'','address':'12 Palm St','instructions':'Call me'})
def place(lines, key=None, method='cash', ful='delivery', commit=True, c=cust):
    return q('anon',None,"select place_order('shop_a',%s,%s::jsonb,%s,%s,%s::jsonb,%s)",(key or str(uuid.uuid4()),c,ful,method,json.dumps(lines),commit))
L = lambda item, qty, v=None, a=None: {'item_id':str(item),'qty':qty,'variant_ids':[str(x) for x in (v or [])],'addon_ids':[str(x) for x in (a or [])]}
r = place([L(i1,2,[vM],[ad])], commit=False)
check('quote prices from DB: (1000+200+100)*2 + 500 fee = 3100', ok(r) and r[1][0][0]['total']==3100, r)
key = str(uuid.uuid4()); r = place([L(i1,2,[vM],[ad])], key=key); o1 = r[1][0][0] if ok(r) else {}
check('order placed with ref + private token', ok(r) and o1['ref'].startswith('MC-') and len(o1.get('token',''))>40, r)
stock = lambda: (q('postgres',None,"select (select stock from business_items where id=%s),(select stock from business_item_variants where id=%s)",(i1,vM))[1][0])
check('stock deducted (item 5->3, variant M 2->0)', tuple(stock())==(3,0), stock())
r2 = place([L(i1,2,[vM],[ad])], key=key)
check('duplicate submission returns same order, no 2nd deduction', ok(r2) and r2[1][0][0]['duplicate'] and r2[1][0][0]['ref']==o1['ref'] and tuple(stock())==(3,0), r2)
check('exactly one order stored', q('postgres',None,"select count(*) from orders")[1][0][0]==1)
check('cannot exceed variant stock', err_has(place([L(i1,1,[vM])]),'Not enough stock'))
check('variant required when item has options', err_has(place([L(i1,1)]),'Choose all options'))
check('unavailable item rejected', err_has(place([L(i2,1)]),'unavailable'))
check('service cannot be ordered via cart', err_has(place([L(i3,1)]),'cannot be ordered'))
check('quantity 0 rejected', err_has(place([L(i1,0,[vS])]),'Invalid quantity'))
check('quantity 100 rejected', err_has(place([L(i1,100,[vS])]),'Invalid quantity'))
check('other business item rejected', err_has(place([L(ib,1)]),'no longer available'))
check('empty cart rejected', err_has(place([]),'empty'))
check('delivery needs address', err_has(place([L(i1,1,[vS])], c=json.dumps({'name':'Ada Obi','phone':'08012345678','address':''})),'delivery address'))
check('collection needs no address & fee is 0', (lambda r: ok(r) and r[1][0][0]['delivery_fee']==0)(place([L(i1,1,[vS])], ful='collection', commit=False)))
check('stock cannot go negative (qty 4 > item stock 3)', err_has(place([L(i1,4,[vS])]),'Only 3 left'))
check('failed orders leave stock untouched', tuple(stock())==(3,0))
get = lambda ref, s: q('anon',None,"select get_order(%s,%s)",(ref,s))[1][0][0]
check('lookup with token works', get(o1['ref'], o1['token'])['total']==3100)
check('lookup with matching phone works', get(o1['ref'], '+234 801 234 5678') is not None)
check('lookup with wrong token/phone denied', get(o1['ref'],'wrong') is None and get(o1['ref'],'08099999999') is None)
check('anon cannot read orders table', q('anon',None,"select count(*) from orders")[0]=='err' or q('anon',None,"select count(*) from orders")[1][0][0]==0)
check('other business sees 0 orders', q('authenticated',B,"select count(*) from orders")[1][0][0]==0)
check('owner sees own order', q('authenticated',A,"select count(*) from orders")[1][0][0]==1)
check('order row has correct business, items and customer persisted', q('postgres',None,"select (select count(*) from order_items oi where oi.order_id=o.id)=1 and o.business_id=%s and o.customer_name='Ada Obi' and o.payment_status='awaiting_payment' and o.total=3100 from orders o",(A,))[1][0][0])
oid = q('authenticated',A,"select id from orders")[1][0][0]
check('other business cannot change status', err_has(q('authenticated',B,"select update_order_status(%s,'confirmed')",(oid,)),'not found'))
check('anon cannot call status function', q('anon',None,"select update_order_status(%s,'confirmed')",(oid,))[0]=='err')
check('invalid transition new->preparing blocked', err_has(q('authenticated',A,"select update_order_status(%s,'preparing')",(oid,)),'cannot move'))
check('new->confirmed ok', ok(q('authenticated',A,"select update_order_status(%s,'confirmed')",(oid,))))
check('cash order not auto-paid', q('postgres',None,"select payment_status from orders")[1][0][0]=='awaiting_payment')
check('other business cannot confirm payment', err_has(q('authenticated',B,"select confirm_manual_payment(%s)",(oid,)),'not found'))
check('owner confirms cash payment', ok(q('authenticated',A,"select confirm_manual_payment(%s)",(oid,))) and q('postgres',None,"select payment_status from orders")[1][0][0]=='paid')
check('cancel restores stock (item 5, variant M 2)', ok(q('authenticated',A,"select update_order_status(%s,'cancelled','changed mind')",(oid,))) and tuple(stock())==(5,2), stock())
check('cancelled is terminal (no double restore)', err_has(q('authenticated',A,"select update_order_status(%s,'cancelled')",(oid,)),'cannot move') and tuple(stock())==(5,2))
check('status history recorded', q('postgres',None,"select count(*) from order_status_history where order_id=%s",(oid,))[1][0][0]==3)
q('authenticated',A,"update business_delivery_settings set track_stock=false where user_id=%s",(A,))
check('stock tracking off: no deduction', ok(place([L(i1,1,[vS])])) and tuple(stock())==(5,2))
q('authenticated',A,"update business_delivery_settings set track_stock=true where user_id=%s",(A,))
r = place([L(i1,1,[vS])], method='paystack'); op = r[1][0][0]
check('paystack order starts unpaid', ok(r) and q('postgres',None,"select payment_status from orders where ref=%s",(op['ref'],))[1][0][0]=='awaiting_payment')
q('postgres',None,"update payment_records set provider_reference='PSREF1' where order_id=(select id from orders where ref=%s)",(op['ref'],))
S = lambda amt, ev, cur='NGN': q('service_role',None,"select settle_paystack('PSREF1',%s,%s,%s,'{}'::jsonb)",(amt,cur,ev))
check('wrong amount never marks paid', S(1,'e1')[1][0][0]=='amount_mismatch' and q('postgres',None,"select payment_status from orders where ref=%s",(op['ref'],))[1][0][0]!='paid')
check('correct verified amount marks paid', S(150000,'e2')[1][0][0]=='paid')
check('repeated webhook event ignored', S(150000,'e2')[1][0][0]=='duplicate')
check('new event on paid order is a no-op', S(150000,'e3')[1][0][0]=='already_paid')
check('owner cannot mark paystack order paid', err_has(q('authenticated',A,"select confirm_manual_payment((select id from orders where ref=%s))",(op['ref'],)),'automatically'))
check('anon cannot settle payments', q('anon',None,"select settle_paystack('PSREF1',1,'NGN','x','{}'::jsonb)")[0]=='err')
check('unpublished business refuses orders', (q('authenticated',A,"update business_profiles set published=false where user_id=%s",(A,)), err_has(place([L(i1,1,[vS])]),'not accepting'))[1])

# ================= Stage 5: subscriptions, enforcement, domains, admin, commissions =================
SV = lambda sql, p=None: q('service_role', None, sql, p)
PG = lambda sql, p=None: q('postgres', None, sql, p)
price = lambda pid: tuple(PG("select price_monthly_kobo, price_annual_kobo from subscription_plans where id=%s",(pid,))[1][0])
check('prices exact (kobo): Portfolio Pro 5,000/50,000', price('portfolio_pro')==(500000,5000000))
check('prices exact (kobo): Business Pro 6,000/60,000', price('business_pro')==(600000,6000000))
check('prices exact (kobo): Business Growth 10,000/100,000', price('business_growth')==(1000000,10000000))
check('free plans carry no price', price('portfolio_free')==(None,None) and price('business_free')==(None,None))
check('limits: free portfolio 8 images, free business 5 items', PG("select (select image_limit from subscription_plans where id='portfolio_free'),(select item_limit from subscription_plans where id='business_free')")[1][0]==(8,5))

check('FREE business cannot enable ordering (DB trigger)', err_has(q('authenticated',B,"insert into business_delivery_settings(user_id,orders_enabled,collection_enabled,allow_cash) values (%s,true,true,true)",(B,)),'PLAN'))
check('FREE business cannot add variations', err_has(q('authenticated',B,"insert into business_item_variants(item_id,user_id,group_name,label) values (%s,%s,'Size','S')",(ib,B)),'PLAN'))
C = str(uuid.uuid4()); conn.execute("insert into auth.users(id) values (%s)",(C,)); conn.execute("insert into profiles(user_id,full_name,username,account_type,category) values (%s,'Port C','port_c','portfolio','Photographer')",(C,))
check('portfolio profile created on free plan', ok(q('authenticated',C,"insert into portfolio_profiles(user_id,display_name,title,category,contact_email) values (%s,'Port C','Photographer','Photographer','c@x.co')",(C,))))
check('FREE portfolio: premium template blocked', err_has(q('authenticated',C,"update portfolio_profiles set template='showcase' where user_id=%s",(C,)),'PLAN'))
check('FREE portfolio: basic template allowed', ok(q('authenticated',C,"update portfolio_profiles set template='editorial' where user_id=%s",(C,))))
check('FREE portfolio image limit is 8', PG("select upload_limit(%s)",(C,))[1][0][0]==8)
check('users cannot write subscriptions directly', q('authenticated',C,"insert into subscriptions(user_id,plan_id,billing_interval,status,current_period_end) values (%s,'portfolio_pro','monthly','active',now()+interval '1 year')",(C,))[0]=='err')
check('users cannot mark their own payment successful', q('authenticated',C,"update subscription_payments set status='success'")[1] in (None,[]) or q('authenticated',C,"update subscription_payments set status='success'")[0]=='err')

# --- B upgrades: Business Pro monthly ---
check('portfolio plan rejected for a business account', err_has(SV("select start_subscription_payment(%s,'portfolio_pro','monthly','MCSUB-X')",(B,)),'different account'))
check('free plan cannot be "purchased"', err_has(SV("select start_subscription_payment(%s,'business_free','monthly','MCSUB-Y')",(B,)),'no price'))
r = SV("select start_subscription_payment(%s,'business_pro','monthly','MCSUB-B1')",(B,))
check('server computes amount from plan table: Business Pro monthly = 600000 kobo', ok(r) and r[1][0][0]==600000, r)
ent = lambda u: q('authenticated',u,"select my_entitlements()")[1][0][0]
check('clicking upgrade alone unlocks nothing (status pending_payment, still free)', ent(B)['status']=='pending_payment' and ent(B)['plan_id']=='business_free', ent(B))
S2 = lambda ref,amt,ev,cur='NGN': SV("select settle_subscription_payment(%s,%s,%s,%s,'{}'::jsonb,2000,'CUS_b')",(ref,amt,cur,ev))
check('FAILED payment (wrong amount) never activates a plan', S2('MCSUB-B1',1,'sub-e0')[1][0][0]=='amount_mismatch' and ent(B)['plan_id']=='business_free' and PG("select status from subscription_payments where reference='MCSUB-B1'")[1][0][0]=='failed')
SV("select fail_subscription_payment('MCSUB-NONE','x')")
SV("select start_subscription_payment(%s,'business_pro','monthly','MCSUB-B2')",(B,))
check('verified payment activates Business Pro', S2('MCSUB-B2',600000,'sub-e1')[1][0][0]=='paid' and ent(B)['plan_id']=='business_pro' and ent(B)['status']=='active', ent(B))
check('renewal date is ~1 month out', PG("select current_period_end between now()+interval '27 days' and now()+interval '32 days' from subscriptions where user_id=%s",(B,))[1][0][0])
check('DUPLICATE webhook does not duplicate the payment', S2('MCSUB-B2',600000,'sub-e1')[1][0][0]=='duplicate' and S2('MCSUB-B2',600000,'sub-e2')[1][0][0]=='already_paid' and PG("select count(*) from subscription_payments where reference='MCSUB-B2'")[1][0][0]==1)
check('paid features unlock: variations now allowed on Pro', ok(q('authenticated',B,"insert into business_item_variants(item_id,user_id,group_name,label) values (%s,%s,'Size','S')",(ib,B))))
check('paid features unlock: ordering can be enabled on Pro', ok(q('authenticated',B,"insert into business_delivery_settings(user_id,orders_enabled,collection_enabled,allow_cash) values (%s,true,true,true)",(B,))))
check('Pro does not include delivery options (Growth only)', err_has(q('authenticated',B,"update business_delivery_settings set delivery_enabled=true where user_id=%s",(B,)),'Growth'))
check('Pro item limit comes from plan config (100) not code', PG("select business_plan_value(%s,'item_limit')",(B,))[1][0][0]==100)
SV("select start_subscription_payment(%s,'business_pro','annual','MCSUB-B3')",(B,))
check('annual Business Pro = 60,000 NGN = 6,000,000 kobo', PG("select amount_kobo from subscription_payments where reference='MCSUB-B3'")[1][0][0]==6000000)
check('annual payment extends from current period end (~13 months)', S2('MCSUB-B3',6000000,'sub-e3')[1][0][0]=='paid' and PG("select current_period_end > now()+interval '12 months' from subscriptions where user_id=%s",(B,))[1][0][0])

# --- cancel / reactivate / expire, without deleting content ---
items_b = lambda: PG("select (select count(*) from business_items where user_id=%s),(select count(*) from business_item_variants where user_id=%s)",(B,B))[1][0]
before = tuple(items_b())
check('cancel keeps access until period end', ok(q('authenticated',B,"select cancel_my_subscription()")) and ent(B)['status']=='cancelled' and ent(B)['plan_id']=='business_pro')
check('other users cannot cancel B', err_has(q('authenticated',A,"select 1 from (select cancel_my_subscription()) x") if False else q('authenticated',C,"select cancel_my_subscription()"),'no active'))
check('cancelled (in period) subscription can be reactivated', ok(q('authenticated',B,"select reactivate_my_subscription()")) and ent(B)['status']=='active')
q('authenticated',B,"select cancel_my_subscription()")
PG("update subscriptions set current_period_end = now() - interval '1 day' where user_id=%s",(B,))
check('after expiry status is EXPIRED and plan falls back to free', ent(B)['status']=='expired' and ent(B)['plan_id']=='business_free', ent(B))
check('expired subscription cannot be reactivated', err_has(q('authenticated',B,"select reactivate_my_subscription()"),'cannot be reactivated'))
check('NO user content deleted after downgrade', tuple(items_b())==before, (before, items_b()))
check('downgraded: new variations blocked again', err_has(q('authenticated',B,"insert into business_item_variants(item_id,user_id,group_name,label) values (%s,%s,'Size','L')",(ib,B)),'PLAN'))
check('downgraded: at the free 5-item limit no new items', err_has(q('authenticated',B,"insert into business_items(user_id,name,price,kind) values (%s,'again',1,'product')",(B,)),'ITEM_LIMIT'))
check('downgraded business stops taking cart orders', (PG("update business_profiles set published=true where user_id=%s",(B,)), err_has(q('anon',None,"select place_order('shop_b',%s,%s::jsonb,'collection','cash',%s::jsonb)",(str(uuid.uuid4()),cust,json.dumps([L(ib,1)]))),'not accepting'))[1])

# --- custom domains ---
check('custom domain blocked on free plan', err_has(q('authenticated',B,"select request_custom_domain('shop.example.com')"),'paid plans'))
PG("update subscriptions set status='active', current_period_end = now() + interval '1 month' where user_id=%s",(B,))
check('custom domain allowed on paid plan', ok(q('authenticated',B,"select request_custom_domain('Shop.Example.com')")))
check('domain stored lowercase with verification token', PG("select domain, length(verification_token)>20, status from custom_domains where user_id=%s",(B,))[1][0]==('shop.example.com',True,'pending'))
check('unverified domain does NOT resolve', SV("select resolve_domain('shop.example.com')")[1][0][0] is None)
PG("update custom_domains set status='verified' where user_id=%s",(B,))
check('verified domain resolves to the owner page', SV("select resolve_domain('shop.example.com')")[1][0][0]=='shop_b')
check('another account cannot claim the same domain', err_has(q('authenticated',A,"select request_custom_domain('shop.example.com')"),'already connected'))
check('invalid domain rejected', err_has(q('authenticated',B,"select request_custom_domain('not a domain')"),'valid domain'))
PG("update subscriptions set current_period_end = now() - interval '1 day' where user_id=%s",(B,))
check('domain stops resolving when plan lapses (content kept)', SV("select resolve_domain('shop.example.com')")[1][0][0] is None and PG("select count(*) from custom_domains where user_id=%s",(B,))[1][0][0]==1)
PG("update subscriptions set current_period_end = now() + interval '1 month' where user_id=%s",(B,))

# --- recurring renewal from Paystack (matched by customer + plan code, amount checked) ---
PG("update subscription_plans set paystack_plan_annual='PLN_a' where id='business_pro'")
check('renewal with wrong amount rejected', SV("select settle_renewal('CUS_b','PLN_a','RN1',1,'NGN','rn-e0')")[1][0][0]=='amount_mismatch')
check('renewal with wrong plan code rejected', SV("select settle_renewal('CUS_b','PLN_other','RN1',6000000,'NGN','rn-e1')")[1][0][0]=='plan_mismatch')
check('genuine renewal extends the period and records payment', SV("select settle_renewal('CUS_b','PLN_a','RN1',6000000,'NGN','rn-e2')")[1][0][0]=='renewed' and PG("select count(*) from subscription_payments where reference='RN1' and status='success'")[1][0][0]==1)
check('repeated renewal webhook ignored', SV("select settle_renewal('CUS_b','PLN_a','RN1',6000000,'NGN','rn-e2')")[1][0][0]=='duplicate')
check('unknown customer renewal ignored', SV("select settle_renewal('CUS_nobody','PLN_a','RN2',6000000,'NGN','rn-e3')")[1][0][0]=='unknown_customer')
SV("select mark_past_due('CUS_b')"); check('failed renewal marks subscription past_due (still entitled to period end)', ent(B)['status']=='past_due' and ent(B)['plan_id']=='business_pro')

# --- RLS on billing data + admin ---
check('user sees only own subscription (A sees 1 row, B sees 0 of A\'s)', q('authenticated',A,"select count(*) from subscriptions")[1][0][0]==1 and q('authenticated',B,"select count(*) from subscriptions where user_id=%s",(A,))[1][0][0]==0)
check('user cannot read another user payments', q('authenticated',A,"select count(*) from subscription_payments where user_id=%s",(B,))[1][0][0]==0)
check('anon cannot read subscriptions or payments', all(q('anon',None,f"select count(*) from {t}")[0]=='err' or q('anon',None,f"select count(*) from {t}")[1][0][0]==0 for t in ('subscriptions','subscription_payments','platform_transactions','custom_domains')))
check('anon cannot read webhook events', q('authenticated',A,"select count(*) from payment_webhook_events")[0]=='err' or q('authenticated',A,"select count(*) from payment_webhook_events")[1][0][0]==0)
D = str(uuid.uuid4()); conn.execute("insert into auth.users(id) values (%s)",(D,)); conn.execute("insert into admins(user_id) values (%s)",(D,))
check('admin sees all subscriptions', q('authenticated',D,"select count(*) from subscriptions")[1][0][0]>=2)
check('non-admin cannot change plan prices', (q('authenticated',A,"update subscription_plans set price_monthly_kobo=1 where id='business_pro' returning id")[1] or []) == [] and price('business_pro')==(600000,6000000))
check('admin can change plan config', ok(q('authenticated',D,"update subscription_plans set item_limit=120 where id='business_pro'")) and PG("select item_limit from subscription_plans where id='business_pro'")[1][0][0]==120)
check('anon can read active plans for the pricing page', q('anon',None,"select count(*) from subscription_plans")[1][0][0]==5)
check('non-admin cannot add themselves as admin', q('authenticated',A,"insert into admins(user_id) values (%s)",(A,))[0]=='err')

# --- commissions: configurable, gateway fee kept separate ---
PG("update business_profiles set published=true where user_id=%s",(A,))
check('previous paid order logged a transaction with 0% (unconfigured) commission', PG("select commission_bps, commission_kobo from platform_transactions")[1][0]==(0,0))
PG("update subscription_plans set transaction_fee_bps=250 where id='business_growth'")
r = place([L(i1,1,[vS])], method='paystack'); op2 = r[1][0][0]
PG("update payment_records set provider_reference='PSREF2' where order_id=(select id from orders where ref=%s)",(op2['ref'],))
check('paid-order settlement succeeds with gateway fee', SV("select settle_paystack('PSREF2',150000,'NGN','e9','{}'::jsonb,2250,false)")[1][0][0]=='paid', r)
check('commission 2.5% of 150000 = 3750; gateway fee 2250 separate; net 144000', PG("select commission_kobo, gateway_fee_kobo, seller_net_kobo, mode from platform_transactions where gross_kobo=150000 and commission_bps=250")[1][0]==(3750,2250,144000,'test'))
check('seller sees own transactions only', q('authenticated',A,"select count(*) from platform_transactions")[1][0][0]==2 and q('authenticated',B,"select count(*) from platform_transactions")[1][0][0]==0)
check('same order cannot produce two platform transactions', SV("select settle_paystack('PSREF2',150000,'NGN','e10','{}'::jsonb,2250,false)")[1][0][0]=='already_paid' and PG("select count(*) from platform_transactions")[1][0][0]==2)

print(f"\n{sum(res)}/{len(res)} checks passed"); sys.exit(0 if all(res) else 1)
