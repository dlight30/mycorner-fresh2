// Unit + route tests for the Flutterwave integration. Flutterwave is a scripted stand-in for api.flutterwave.com (global fetch is replaced),
// so this proves OUR logic (modes, secrets, webhook auth, payloads, verification mapping, capability gating), NOT Flutterwave's behaviour.
// Nothing here moves money or touches a real bank. Run: npx tsx tests/flutterwave.test.ts
import assert from "node:assert/strict";
process.env.SUPABASE_SERVICE_ROLE_KEY = "svc"; process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:1"; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
let pass = 0; const t = (name: string, fn: () => void | Promise<void>) => Promise.resolve().then(fn).then(() => { pass++; }, (e) => { console.log("FAIL", name, "\n ", e?.message ?? e); process.exitCode = 1; });
const env = (o: Record<string, string | undefined>) => { for (const k of ["FLW_SECRET_KEY", "FLW_PUBLIC_KEY", "FLW_SECRET_HASH", "FLW_LIVE_PAYMENTS_APPROVED", "FLW_SPLIT_PAYMENT_OPTIONS"]) delete process.env[k]; Object.assign(process.env, o); };
type Call = { url: string; method: string; body: any; auth: string };
let calls: Call[] = []; let script: (url: string, method: string, body: any) => { status?: number; json: any } = () => ({ json: {} });
globalThis.fetch = (async (url: any, init: any = {}) => {
  const body = init.body ? JSON.parse(init.body) : undefined; calls.push({ url: String(url), method: init.method ?? "GET", body, auth: init.headers?.Authorization });
  const r = script(String(url), init.method ?? "GET", body); return new Response(JSON.stringify(r.json), { status: r.status ?? 200 });
}) as any;

(async () => {
  const cfg = await import("../src/lib/flutterwave/config"); const caps = await import("../src/lib/flutterwave/capabilities");
  const hook = await import("../src/lib/flutterwave/webhooks"); const co = await import("../src/lib/flutterwave/checkout");
  const ver = await import("../src/lib/flutterwave/verify"); const bank = await import("../src/lib/flutterwave/bank"); const bp = await import("../src/lib/bank-pay");
  const po = await import("../src/lib/flutterwave/payment-options"); const ref = await import("../src/lib/flutterwave/refunds"); const sa = await import("../src/lib/flutterwave/subaccounts"); const settle = await import("../src/lib/flutterwave/settle");

  // ---- mode / credentials ----
  await t("no key -> off", () => { env({}); assert.equal(cfg.flwMode(), "off"); assert.equal(cfg.flwReady(), false); });
  await t("test key -> test", () => { env({ FLW_SECRET_KEY: "FLWSECK_TEST-abc-X" }); assert.equal(cfg.flwMode(), "test"); });
  await t("live key WITHOUT approval -> off (live money cannot switch on by accident)", () => { env({ FLW_SECRET_KEY: "FLWSECK-abc-X" }); assert.equal(cfg.flwMode(), "off"); });
  await t("live key WITH approval -> live", () => { env({ FLW_SECRET_KEY: "FLWSECK-abc-X", FLW_LIVE_PAYMENTS_APPROVED: "true" }); assert.equal(cfg.flwMode(), "live"); });
  await t("test secret + live public key (mismatch) -> off", () => { env({ FLW_SECRET_KEY: "FLWSECK_TEST-abc-X", FLW_PUBLIC_KEY: "FLWPUBK-abc-X" }); assert.equal(cfg.flwMode(), "off"); });
  await t("matching test public key is fine", () => { env({ FLW_SECRET_KEY: "FLWSECK_TEST-abc-X", FLW_PUBLIC_KEY: "FLWPUBK_TEST-abc-X" }); assert.equal(cfg.flwMode(), "test"); });
  await t("garbage key -> off", () => { env({ FLW_SECRET_KEY: "sk_test_paystackkey" }); assert.equal(cfg.flwMode(), "off"); });

  // ---- webhook authentication ----
  await t("webhook: correct verif-hash accepted", () => { env({ FLW_SECRET_HASH: "s3cret-hash" }); assert.equal(hook.validWebhook("s3cret-hash"), true); });
  await t("webhook: wrong / missing / different-length hash rejected", () => { env({ FLW_SECRET_HASH: "s3cret-hash" }); for (const h of ["nope", "", null, "s3cret-hash2", "S3CRET-HASH"]) assert.equal(hook.validWebhook(h as any), false, String(h)); });
  await t("webhook: no configured secret rejects everything (even an empty header)", () => { env({}); assert.equal(hook.validWebhook(""), false); assert.equal(hook.validWebhook("anything"), false); });
  const route = await import("../src/app/api/flutterwave/webhook/route");
  const post = (headers: Record<string, string>, body: string) => route.POST(new Request("http://x/api/flutterwave/webhook", { method: "POST", headers, body }));
  await t("webhook route: 401 without a valid hash and Flutterwave is never called", async () => { env({ FLW_SECRET_KEY: "FLWSECK_TEST-k", FLW_SECRET_HASH: "h" }); calls = [];
    assert.equal((await post({}, JSON.stringify({ event: "charge.completed", data: { id: 1 } }))).status, 401); assert.equal((await post({ "verif-hash": "bad" }, "{}")).status, 401); assert.equal(calls.length, 0); });
  await t("webhook route: valid hash + malformed body -> 400", async () => { assert.equal((await post({ "verif-hash": "h" }, "not json")).status, 400); });
  await t("webhook route: charge.completed is RE-VERIFIED with Flutterwave by id (body status is never trusted)", async () => { calls = [];
    script = (url) => url.includes("/transactions/777/verify") ? { json: { status: "success", data: { id: 777, tx_ref: "MCO-FAKE-1", status: "pending", amount: 100, currency: "NGN", payment_type: "bank_transfer", customer: { email: "a@x.co" } } } } : { json: {} };
    const r = await post({ "verif-hash": "h" }, JSON.stringify({ event: "charge.completed", data: { id: 777, status: "successful", tx_ref: "MCO-FAKE", amount: 999999 } }));
    assert.ok(calls.some((c) => c.url.endsWith("/transactions/777/verify") && c.auth === "Bearer FLWSECK_TEST-k")); assert.equal(r.status, 500, "pending verification must make Flutterwave retry"); });
  await t("webhook route: unknown transaction at Flutterwave -> 200 (nothing to retry); Flutterwave unreachable -> 500 (retry)", async () => {
    script = () => ({ status: 400, json: { status: "error", message: "No transaction was found for this id", data: null } }); assert.equal((await post({ "verif-hash": "h" }, JSON.stringify({ event: "charge.completed", data: { id: 5 } }))).status, 200);
    script = () => ({ status: 503, json: {} }); assert.equal((await post({ "verif-hash": "h" }, JSON.stringify({ event: "charge.completed", data: { id: 5 } }))).status, 500); });
  await t("webhook route: unrelated events and missing ids are acknowledged without any call", async () => { calls = []; assert.equal((await post({ "verif-hash": "h" }, JSON.stringify({ event: "transfer.completed", data: { id: 1 } }))).status, 200); assert.equal((await post({ "verif-hash": "h" }, JSON.stringify({ event: "charge.completed", data: {} }))).status, 200); assert.equal(calls.length, 0); });

  // ---- verification mapping ----
  await t("verify: amounts converted to kobo exactly, fees summed, email lower-cased, status lower-cased", async () => { env({ FLW_SECRET_KEY: "FLWSECK_TEST-k" });
    script = () => ({ json: { status: "success", data: { id: 9, tx_ref: "MCO-1", status: "SUCCESSFUL", amount: 1234.56, currency: "ngn", app_fee: 18.5, merchant_fee: 0.5, payment_type: "card", customer: { email: "Ada@X.co" } } } });
    const v = await ver.verifyById(9); assert.deepEqual([v.found, v.status, v.amountKobo, v.currency, v.feeKobo, v.email, v.txRef], [true, "successful", 123456, "NGN", 1900, "ada@x.co", "MCO-1"]); });
  await t("verify by reference: not found is ok:true/found:false (pending), outage is ok:false", async () => {
    script = () => ({ status: 400, json: { status: "error", message: "No transaction was found for this transaction reference", data: null } }); let v = await ver.verifyByRef("MCO-x"); assert.deepEqual([v.ok, v.found], [true, false]);
    script = () => ({ status: 500, json: {} }); v = await ver.verifyByRef("MCO-x"); assert.deepEqual([v.ok, v.found], [false, false]); });
  await t("verify by reference calls the documented endpoint with an encoded reference", async () => { calls = []; script = () => ({ json: {} }); await ver.verifyByRef("MCO-a b&c"); assert.ok(calls[0].url.endsWith("/transactions/verify_by_reference?tx_ref=MCO-a%20b%26c")); });

  // ---- settlement routing and non-success results never settle ----
  await t("non-successful verified statuses are never settled (no RPC attempted before failing/pending)", async () => {
    for (const status of ["pending", "new", "processing", "abandoned", ""]) { const v = { ...(await ver.verifyById(0)), found: true, ok: true, txRef: "MCO-1", status, amountKobo: 100, currency: "NGN", id: 1, email: "a@x.co", paymentType: "card", feeKobo: 0, raw: {} } as any;
      for (const fn of [settle.settleOrder, settle.settleSubscription, settle.settleRenewal]) assert.ok(["pending", "new", "processing", "abandoned"].includes(await fn(v)), status); } });
  await t("retryable set covers in-progress results only", () => { for (const s of ["pending", "error", "verify_failed", "processing"]) assert.ok(settle.RETRYABLE.has(s), s); for (const s of ["paid", "duplicate", "already_paid", "amount_mismatch", "failed", "unknown_reference"]) assert.ok(!settle.RETRYABLE.has(s), s); });
  await t("event id is per transaction+status (webhook and browser verification collapse to one)", () => assert.equal(settle.eventId({ id: 42, status: "successful" } as any), "flw:42:successful"));
  await t("an unknown reference prefix that is not a card payment is ignored, never settled", async () => { const r = await settle.settleVerified({ found: true, ok: true, txRef: "OTHER-1", status: "successful", paymentType: "bank_transfer", id: 1, amountKobo: 1, currency: "NGN", email: "a@x.co", feeKobo: 0, raw: {} } as any); assert.equal(r.kind, "ignored"); });

  // ---- checkout payloads ----
  await t("seller order checkout: split sent with an EXPLICIT flat commission in naira, card only, redirect + meta", async () => { calls = [];
    script = () => ({ json: { status: "success", data: { link: "https://checkout.flutterwave.com/v3/hosted/pay/abc" } } });
    const r = await co.initCheckout({ txRef: "MCO-1", amountKobo: 150050, email: "a@x.co", name: "Ada", redirectUrl: "https://shop.example/order/MC-1", options: ["card"], meta: { order_ref: "MC-1" }, title: "Shop", subaccounts: co.splitFor("RS_ABC", 12345) });
    assert.equal(r.ok, true); const b = calls[0].body; assert.equal(calls[0].url, "https://api.flutterwave.com/v3/payments");
    assert.deepEqual(b.subaccounts, [{ id: "RS_ABC", transaction_charge_type: "flat", transaction_charge: 123.45 }]); assert.equal(b.amount, 1500.5); assert.equal(b.currency, "NGN"); assert.equal(b.payment_options, "card"); assert.equal(b.tx_ref, "MCO-1"); assert.equal(b.payment_plan, undefined); });
  await t("commission is clamped to >= 0 and rounded to whole kobo", () => { assert.equal(co.splitFor("RS_A", -5)[0].transaction_charge, 0); assert.equal(co.splitFor("RS_A", 100.4)[0].transaction_charge, 1); });
  await t("subscription checkout: payment plan, NO subaccounts (subscription money goes to MyCorner)", async () => { calls = [];
    script = () => ({ json: { status: "success", data: { link: "https://checkout.flutterwave.com/x" } } });
    await co.initCheckout({ txRef: "MCSUB-1", amountKobo: 600000, email: "u@x.co", redirectUrl: "https://app/hq/billing", options: ["card"], meta: {}, title: "t", paymentPlan: 4321 });
    assert.equal(calls[0].body.payment_plan, 4321); assert.equal(calls[0].body.subaccounts, undefined); assert.equal(calls[0].body.amount, 6000); });
  await t("a non-https or missing link is a failure, never a redirect", async () => { for (const link of [undefined, "http://evil", "javascript:alert(1)"]) { script = () => ({ json: { status: "success", data: { link } } }); assert.equal((await co.initCheckout({ txRef: "a", amountKobo: 100, email: "a@x.co", redirectUrl: "https://x", options: ["card"], meta: {}, title: "t" })).ok, false, String(link)); } });
  await t("API errors surface as failures", async () => { script = () => ({ status: 400, json: { status: "error", message: "bad" } }); assert.equal((await co.initCheckout({ txRef: "a", amountKobo: 100, email: "a@x.co", redirectUrl: "https://x", options: ["card"], meta: {}, title: "t" })).ok, false); });

  // ---- Pay with Bank (Mono) ----
  await t("mono charge uses the documented endpoint/fields and returns only an https redirect", async () => { calls = [];
    script = () => ({ json: { status: "success", data: { status: "pending", meta: { authorization: { mode: "redirect", redirect: "https://mono.co/auth/xyz" } } } } });
    const r = await bank.monoCharge({ txRef: "MCO-2", amountKobo: 250000, email: "a@x.co", name: "Ada Obi", phone: "08012345678" });
    assert.equal(calls[0].url, "https://api.flutterwave.com/v3/charges?type=mono"); assert.deepEqual(calls[0].body, { tx_ref: "MCO-2", amount: 2500, currency: "NGN", email: "a@x.co", fullname: "Ada Obi", phone_number: "08012345678" });
    assert.equal((calls[0].body as any).subaccounts, undefined, "Mono documents no split parameter, so none is sent"); assert.equal(r.url, "https://mono.co/auth/xyz"); });
  await t("mono: a non-https redirect is discarded", async () => { script = () => ({ json: { status: "success", data: { meta: { authorization: { redirect: "http://evil" } } } } }); assert.equal((await bank.monoCharge({ txRef: "a", amountKobo: 100000, email: "a@x.co" })).url, undefined); });
  await t("mono eligibility: >= ₦200, whole naira only", () => { assert.notEqual(bp.monoProblem(199), ""); assert.equal(bp.monoProblem(200), ""); assert.notEqual(bp.monoProblem(250.5), ""); assert.notEqual(bp.monoProblem(NaN), ""); });
  await t("charge status -> stage; unrecognised is unfinished, never success", () => { const m: Record<string, string> = { successful: "success", pending: "pending", failed: "failed", cancelled: "failed", weird: "unknown", "": "unknown" }; for (const [k, v] of Object.entries(m)) assert.equal(bp.stageOf(k), v, k); assert.equal(bp.isLive("unknown"), true); assert.equal(bp.isLive("success"), false); assert.equal(bp.isLive("failed"), false); });

  // ---- capability gating (the seller-settlement safety rule) ----
  const ALL = "card, ussd, banktransfer, account, internetbanking, nqr, enaira, opay";
  await t("capabilities: off", () => { env({}); const c = caps.capabilities(true); assert.deepEqual([c.card, c.mono, c.any, c.options.length], [false, false, false, 0]); });
  await t("capabilities: test mode offers every documented NGN method, without a subaccount", () => { env({ FLW_SECRET_KEY: "FLWSECK_TEST-k" }); const c = caps.capabilities(false); assert.equal(po.joinOptions(c.options), ALL); assert.equal(c.mono, true); });
  const live = { FLW_SECRET_KEY: "FLWSECK-k", FLW_LIVE_PAYMENTS_APPROVED: "true" };
  await t("capabilities: LIVE without a seller subaccount -> nothing (seller money never silently lands on the platform)", () => { env(live); const c = caps.capabilities(false); assert.deepEqual([c.card, c.mono, c.any, c.options.length], [false, false, false, 0]); });
  await t("capabilities: LIVE seller order defaults to card only until split support is confirmed; Pay with Bank unavailable", () => { env(live); const c = caps.capabilities(true); assert.deepEqual([...c.options], ["card"]); assert.equal(c.mono, false); assert.ok(c.monoNote); });
  await t("capabilities: LIVE seller order offers exactly the operator-confirmed documented methods (unknown values dropped)", () => { env({ ...live, FLW_SPLIT_PAYMENT_OPTIONS: "card, banktransfer, ussd, mpesa, bogus" }); assert.deepEqual([...caps.capabilities(true).options], ["card", "ussd", "banktransfer"]); });

  // ---- payment_options policy and format ----
  await t("payment_options is a comma + space list (the documented format), never comma-only", () => { assert.equal(po.joinOptions(["card", "banktransfer"]), "card, banktransfer"); assert.ok(!po.joinOptions(["card", "ussd", "opay"]).includes(",u")); });
  await t("documented NGN set is exactly card ussd banktransfer account internetbanking nqr enaira opay", () => assert.equal(po.joinOptions(po.NGN_OPTIONS), ALL));
  await t("parseOptions never invents: other-currency and unknown values are dropped", () => { assert.deepEqual(po.parseOptions("mpesa, card, nonsense, CARD, opay"), ["card", "opay"]); assert.deepEqual(po.parseOptions(""), []); assert.deepEqual(po.parseOptions(undefined), []); });
  await t("purposes: recurring = card only; one-off subscription and platform orders = all NGN methods", () => { env({}); assert.deepEqual(po.optionsFor("subscription_recurring"), ["card"]); assert.equal(po.joinOptions(po.optionsFor("subscription_once")), ALL); assert.equal(po.joinOptions(po.optionsFor("order_platform")), ALL); assert.deepEqual(po.optionsFor("order_split"), ["card"]); });
  await t("hosted checkout request carries the full NGN list, NGN currency, customer name/phone/email and description", async () => { calls = []; script = () => ({ json: { status: "success", data: { link: "https://checkout.flutterwave.com/v3/hosted/pay/flwlnk-1" } } });
    const r = await co.initCheckout({ txRef: "MCSUB-1", amountKobo: 500000, email: "u@x.co", name: "Ada Obi", phone: "08012345678", redirectUrl: "https://app/hq/billing", options: po.optionsFor("subscription_once"), meta: {}, title: "MyCorner", description: "MyCorner subscription (one period)" });
    const b = calls[0].body; assert.equal(r.link, "https://checkout.flutterwave.com/v3/hosted/pay/flwlnk-1"); assert.equal(b.payment_options, ALL); assert.equal(b.currency, "NGN"); assert.equal(b.amount, 5000);
    assert.deepEqual(b.customer, { email: "u@x.co", name: "Ada Obi", phonenumber: "08012345678" }); assert.equal(b.customizations.description, "MyCorner subscription (one period)"); assert.equal(b.payment_plan, undefined); assert.equal(b.subaccounts, undefined); });
  await t("recurring subscription request: card only + payment_plan, no subaccounts", async () => { calls = []; script = () => ({ json: { status: "success", data: { link: "https://checkout.flutterwave.com/x" } } });
    await co.initCheckout({ txRef: "MCSUB-2", amountKobo: 600000, email: "u@x.co", redirectUrl: "https://app/hq/billing", options: po.optionsFor("subscription_recurring"), meta: {}, title: "t", paymentPlan: 99 }); assert.equal(calls[0].body.payment_options, "card"); assert.equal(calls[0].body.payment_plan, 99); assert.equal(calls[0].body.subaccounts, undefined); });
  await t("live seller order request: confirmed methods + explicit flat split", async () => { env({ ...live, FLW_SPLIT_PAYMENT_OPTIONS: "card, banktransfer" }); calls = []; script = () => ({ json: { status: "success", data: { link: "https://checkout.flutterwave.com/y" } } });
    await co.initCheckout({ txRef: "MCO-9", amountKobo: 100000, email: "a@x.co", redirectUrl: "https://s/o", options: po.optionsFor(po.orderPurpose(true)), meta: {}, title: "Shop", subaccounts: co.splitFor("RS_Z", 5000) });
    assert.equal(calls[0].body.payment_options, "card, banktransfer"); assert.deepEqual(calls[0].body.subaccounts, [{ id: "RS_Z", transaction_charge_type: "flat", transaction_charge: 50 }]); });

  // ---- refunds / subaccounts ----
  await t("refund hits the documented endpoint with the amount in naira", async () => { env({ FLW_SECRET_KEY: "FLWSECK_TEST-k" }); calls = []; script = () => ({ json: { status: "success", data: { id: 55, status: "completed" } } });
    const r = await ref.refundTransaction(1001, 250000, "damaged"); assert.equal(calls[0].url, "https://api.flutterwave.com/v3/transactions/1001/refund"); assert.deepEqual(calls[0].body, { amount: 2500, comments: "damaged" }); assert.equal(r.flwRefundId, 55); });
  await t("refund API refusal is reported, not swallowed", async () => { script = () => ({ status: 400, json: { status: "error", message: "Amount should be above NGN100" } }); const r = await ref.refundTransaction(1, 5000); assert.equal(r.ok, false); assert.match(r.message, /NGN100/); });
  await t("subaccount creation sends a neutral flat/0 default and reads RS_ id", async () => { calls = []; script = () => ({ json: { status: "success", data: { id: 77, subaccount_id: "RS_AAA111" } } });
    const r = await sa.saveSubaccount({ businessName: "Shop", bankCode: "044", accountNumber: "0690000037", mobile: "08012345678" }); assert.equal(calls[0].method, "POST"); assert.equal(calls[0].body.split_type, "flat"); assert.equal(calls[0].body.split_value, 0); assert.deepEqual([r.ok, r.subaccountId, r.numericId], [true, "RS_AAA111", 77]);
    await sa.saveSubaccount({ businessName: "Shop", bankCode: "044", accountNumber: "0690000037", mobile: "0801", numericId: 77 }); assert.equal(calls[1].method, "PUT"); assert.ok(calls[1].url.endsWith("/subaccounts/77")); });
  await t("duplicate subaccount is detected", async () => { script = () => ({ status: 400, json: { status: "error", message: "A subaccount with the account number and bank already exists" } }); const r = await sa.saveSubaccount({ businessName: "S", bankCode: "044", accountNumber: "0690000037", mobile: "0801" }); assert.deepEqual([r.ok, r.duplicate], [false, true]); });
  await t("banks come from Flutterwave, never a hardcoded list; resolve returns the bank's account name", async () => { script = (u) => u.endsWith("/banks/NG") ? { json: { status: "success", data: [{ id: 1, code: "044", name: "Access Bank" }, { code: "", name: "bad" }] } } : { json: { status: "success", data: { account_name: "ADA OBI" } } };
    assert.deepEqual(await sa.banksNG(), [{ name: "Access Bank", code: "044" }]); assert.equal((await sa.resolveAccount("0690000032", "044")).name, "ADA OBI"); script = () => ({ status: 500, json: {} }); assert.deepEqual(await sa.banksNG(), []); });
  await t("the secret key is only ever sent as a bearer token to api.flutterwave.com", () => { for (const c of calls) { assert.ok(c.url.startsWith("https://api.flutterwave.com/v3/"), c.url); assert.ok(!JSON.stringify(c.body ?? {}).includes("FLWSECK"), "secret in body"); } });
  console.log(`flutterwave tests: ${pass} passed${process.exitCode ? ", SOME FAILED" : ""}`);
})();
