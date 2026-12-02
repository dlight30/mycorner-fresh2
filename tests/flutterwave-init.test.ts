// Route-level tests for hosted-checkout initialisation: POST /api/flutterwave/init (orders) and POST /api/billing/checkout (subscriptions).
// The two real route handlers run unchanged. Only their edges are replaced: Flutterwave is a scripted stand-in for api.flutterwave.com (global fetch),
// and the two Supabase client modules are in-memory fakes. So this proves WHAT WE SEND to Flutterwave and what we hand back to the browser,
// NOT how Flutterwave's hosted page then renders. That last step depends on your Flutterwave account and can only be checked in a real (test-mode) checkout.
// Run: npx tsx tests/flutterwave-init.test.ts
import assert from "node:assert/strict";
import Module from "node:module";
process.env.SUPABASE_SERVICE_ROLE_KEY = "svc"; process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:1"; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
let pass = 0; const t = (name: string, fn: () => void | Promise<void>) => Promise.resolve().then(fn).then(() => { pass++; }, (e) => { console.log("FAIL", name, "\n  ", e?.message ?? e); process.exitCode = 1; });
const FLW_ENV = ["FLW_SECRET_KEY", "FLW_PUBLIC_KEY", "FLW_SECRET_HASH", "FLW_LIVE_PAYMENTS_APPROVED", "FLW_BANK_TRANSFER_SPLIT_CONFIRMED", "FLW_ALL_METHODS_SPLIT_CONFIRMED"];
const env = (o: Record<string, string | undefined>) => { for (const k of FLW_ENV) delete process.env[k]; Object.assign(process.env, o); };
const TEST = { FLW_SECRET_KEY: "FLWSECK_TEST-k" };
const LIVE = { FLW_SECRET_KEY: "FLWSECK-k", FLW_LIVE_PAYMENTS_APPROVED: "true" };

// ---- in-memory stand-ins for the two Supabase client modules ----
type Db = { order: any; user: any; rows: Record<string, any>; rpc: Record<string, any>; rpcCalls: { name: string; args: any }[] };
let db: Db;
const builder = (table: string) => { const b: any = { select: () => b, eq: () => b, update: () => b, single: async () => ({ data: db.rows[table] ?? null, error: null }), maybeSingle: async () => ({ data: db.rows[table] ?? null, error: null }), then: (res: any, rej: any) => Promise.resolve({ data: null, error: null }).then(res, rej) }; return b; };
const fakeAdmin = { adminClient: () => ({ from: builder, rpc: async (name: string, args: any) => { db.rpcCalls.push({ name, args }); return { data: db.rpc[name] ?? null, error: null }; } }) };
const fakeServer = { createClient: () => ({ rpc: async (name: string, args: any) => ({ data: name === "get_order" ? db.order : null, error: null }), auth: { getUser: async () => ({ data: { user: db.user } }) } }) };
const M: any = Module; const load = M._load;
M._load = function (request: string, ...rest: any[]) { const m = /(?:^@\/|\/)lib\/supabase\/(server|admin)$/.exec(request); if (m) return m[1] === "server" ? fakeServer : fakeAdmin; return load.call(this, request, ...rest); };

// ---- scripted api.flutterwave.com ----
type Call = { url: string; method: string; body: any; auth: string };
let calls: Call[] = []; let script: (url: string) => { status?: number; json: any };
const LINK = "https://checkout.flutterwave.com/v3/hosted/pay/flwlnk-test";
const ok = () => ({ json: { status: "success", message: "Hosted Link", data: { link: LINK } } });
globalThis.fetch = (async (url: any, init: any = {}) => { calls.push({ url: String(url), method: init.method ?? "GET", body: init.body ? JSON.parse(init.body) : undefined, auth: init.headers?.Authorization }); const r = script(String(url)); return new Response(JSON.stringify(r.json), { status: r.status ?? 200 }); }) as any;

const post = (host: string, path: string, body: unknown) => new Request(`https://${host}${path}`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-host": host, "x-forwarded-proto": host.startsWith("localhost") ? "http" : "https" }, body: JSON.stringify(body) });
const SECRET = "s".repeat(48);
const fresh = (over: { sub?: string | null; total?: number } = {}) => {
  calls = []; script = ok;
  db = { user: { id: "u1", email: "owner@example.com" }, rpcCalls: [],
    order: { ref: "MC-AB12", payment_method: "flutterwave", payment_status: "awaiting_payment", status: "new", currency: "NGN", customer_email: "ada@example.com", customer_name: "Ada Obi", total: over.total ?? 15000, business: { name: "Ada Bakes" } },
    rows: { orders: { id: "ord-1", business_id: "biz-1" }, business_delivery_settings: { allow_online: true, flw_subaccount_id: over.sub === undefined ? "RS_SELLER" : over.sub },
      subscription_payments: { promotion_id: null }, subscription_plans: { id: "pro", name: "Pro", price_monthly_kobo: 600000, price_annual_kobo: 6000000, flw_plan_monthly: 4321, flw_plan_annual: null, flw_plan_monthly_kobo: 600000, flw_plan_annual_kobo: null } },
    rpc: { plan_commission_bps: 500, register_flw_checkout: "registered", fail_flutterwave_attempt: null, start_subscription_payment: 600000, fail_subscription_payment: null } };
};
const sent = () => { assert.equal(calls.length, 1, "exactly one call to Flutterwave"); return calls[0]; };
const log = (label: string, body: any) => console.log(`  [${label}] payment_options sent: ${"payment_options" in body ? JSON.stringify(body.payment_options) : "(omitted: Flutterwave applies the dashboard-enabled methods)"}`);

(async () => {
  const init = await import("../src/app/api/flutterwave/init/route"); const bill = await import("../src/app/api/billing/checkout/route");
  const order = async (label: string) => { const res = await init.POST(post("shop.example", "/api/flutterwave/init", { ref: "MC-AB12", secret: SECRET })); const c = calls[0]; if (c) log(label, c.body); return { res, json: await res.json() as any }; };

  // ---- orders: what is sent, and that everything except the method list is correct and unchanged ----
  await t("ORDER (live, seller subaccount, nothing confirmed): card only; split, NGN, customer, redirect all correct; browser gets the hosted link", async () => {
    env(LIVE); fresh(); const { res, json } = await order("live / unconfirmed");
    assert.equal(res.status, 200); assert.equal(json.url, LINK);
    const c = sent(); assert.equal(c.url, "https://api.flutterwave.com/v3/payments"); assert.equal(c.method, "POST"); assert.equal(c.auth, "Bearer FLWSECK-k");
    const b = c.body; assert.equal(b.payment_options, "card"); assert.equal(b.currency, "NGN"); assert.equal(b.amount, 15000);
    assert.match(b.tx_ref, /^MCO-MC-AB12-[0-9a-f]{8}$/); assert.deepEqual(b.customer, { email: "ada@example.com", name: "Ada Obi" });
    assert.equal(b.redirect_url, `https://shop.example/order/MC-AB12?t=${SECRET}`); assert.equal(b.meta.order_ref, "MC-AB12"); assert.equal(b.payment_plan, undefined);
    assert.deepEqual(b.subaccounts, [{ id: "RS_SELLER", transaction_charge_type: "flat", transaction_charge: 750 }]);
    const reg = db.rpcCalls.find((r) => r.name === "register_flw_checkout")!; assert.equal(reg.args.p_ref, b.tx_ref); assert.equal(reg.args.p_commission_kobo, 75000); assert.equal(reg.args.p_subaccount, "RS_SELLER");
  });
  await t("ORDER (live): operator confirmed bank-transfer split -> exactly 'card, banktransfer' (comma + space, as documented)", async () => {
    env({ ...LIVE, FLW_BANK_TRANSFER_SPLIT_CONFIRMED: "true" }); fresh(); await order("live / bank transfer confirmed"); assert.equal(sent().body.payment_options, "card, banktransfer"); });
  await t("ORDER (live): operator confirmed split for ALL methods -> payment_options omitted so the dashboard-enabled set applies; split untouched", async () => {
    env({ ...LIVE, FLW_ALL_METHODS_SPLIT_CONFIRMED: "true" }); fresh(); const { json } = await order("live / all methods confirmed"); assert.equal(json.url, LINK);
    const b = sent().body; assert.equal("payment_options" in b, false); assert.deepEqual(b.subaccounts, [{ id: "RS_SELLER", transaction_charge_type: "flat", transaction_charge: 750 }]); assert.equal(b.currency, "NGN"); });
  await t("ORDER (test mode): payment_options omitted so the dashboard-enabled set applies", async () => { env(TEST); fresh(); await order("test mode"); assert.equal("payment_options" in sent().body, false); });
  await t("ORDER (live, NO seller subaccount): refused before Flutterwave is called (seller money never lands on the platform)", async () => {
    env({ ...LIVE, FLW_ALL_METHODS_SPLIT_CONFIRMED: "true" }); fresh({ sub: null }); const { res } = await order("live / no subaccount"); assert.equal(res.status, 409); assert.equal(calls.length, 0); });
  await t("ORDER: Flutterwave refusing the request marks the attempt failed and returns an error, never a redirect", async () => {
    env(TEST); fresh(); script = () => ({ status: 400, json: { status: "error", message: "bad" } }); const { res, json } = await order("flutterwave error");
    assert.equal(res.status, 502); assert.equal(json.url, undefined); assert.ok(db.rpcCalls.some((r) => r.name === "fail_flutterwave_attempt")); });
  await t("ORDER: a non-https hosted link is never handed to the browser", async () => {
    env(TEST); fresh(); script = () => ({ json: { status: "success", data: { link: "http://evil.example" } } }); const { res, json } = await order("bad link"); assert.equal(res.status, 502); assert.equal(json.url, undefined); });

  // ---- subscriptions ----
  const sub = async (label: string) => { const res = await bill.POST(post("localhost:3000", "/api/billing/checkout", { plan_id: "pro", interval: "monthly" })); const c = calls.at(-1); if (c) log(label, c.body); return { res, json: await res.json() as any }; };
  await t("SUBSCRIPTION (recurring, payment plan): card only (Flutterwave fixes plan payments to card), plan attached, NO subaccounts, paid to MyCorner", async () => {
    env(LIVE); fresh(); const { res, json } = await sub("subscription / recurring"); assert.equal(res.status, 200); assert.equal(json.url, LINK);
    const b = sent().body; assert.equal(b.payment_options, "card"); assert.equal(b.payment_plan, 4321); assert.equal(b.subaccounts, undefined); assert.equal(b.amount, 6000); assert.equal(b.currency, "NGN"); assert.match(b.tx_ref, /^MCSUB-/); assert.equal(b.redirect_url, "http://localhost:3000/hq/billing"); });
  await t("SUBSCRIPTION (one-off promo first payment, no plan): payment_options omitted so the dashboard-enabled set applies; still no subaccounts", async () => {
    env(LIVE); fresh(); db.rows.subscription_payments = { promotion_id: "promo-1" }; await sub("subscription / promo");
    const b = sent().body; assert.equal("payment_options" in b, false); assert.equal(b.payment_plan, undefined); assert.equal(b.subaccounts, undefined); assert.equal(b.amount, 6000); });

  // ---- no secret ever leaves the server ----
  await t("the secret key appears only in the Authorization header, never in a body or the response", async () => {
    env(LIVE); fresh(); const { json } = await order("secret check"); const c = sent(); assert.ok(!JSON.stringify(c.body).includes("FLWSECK")); assert.ok(!JSON.stringify(json).includes("FLWSECK")); });
  console.log(`flutterwave init tests: ${pass} passed${process.exitCode ? ", SOME FAILED" : ""}`);
})();
