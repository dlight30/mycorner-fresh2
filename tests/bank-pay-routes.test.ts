// Route-level tests for Paystack Pay with Bank: banks, charge, OTP/PIN/birthday submit, status polling, verification, duplicates and webhook retries.
// Paystack is a scripted stand-in for api.paystack.co and Supabase is an in-memory fake, so this proves OUR logic, not Paystack's behaviour.
// The real SQL (atomic claim, idempotent settlement) is tested separately in supabase/tests/bank_charge_test.py. No live bank transaction is made here.
// Run: npx tsx tests/bank-pay-routes.test.ts
import assert from "node:assert/strict";
import crypto from "node:crypto";
import path from "node:path";

process.env.PAYSTACK_SECRET_KEY = "sk_test_fakekey123"; process.env.SUPABASE_SERVICE_ROLE_KEY = "svc"; process.env.NEXT_PUBLIC_SUPABASE_URL = "http://x"; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
let fails = 0, passes = 0; const ok = (c: boolean, m: string, extra?: unknown) => { if (c) passes++; else { fails++; console.log("FAIL", m, extra ?? ""); } };

// ---------- in-memory database (mirrors the SQL rules; the SQL itself is tested in Python) ----------
const total = 1500; const order = { id: "o1", ref: "MC-TEST000001", business_id: "b1", status: "new", payment_status: "awaiting_payment", total };
const rec: { status: string; provider_reference: string | null; charge_channel: string | null } = { status: "awaiting_payment", provider_reference: null, charge_channel: null };
const events = new Set<string>(); let settledCount = 0;
const reset = () => { order.payment_status = "awaiting_payment"; order.status = "new"; Object.assign(rec, { status: "awaiting_payment", provider_reference: null, charge_channel: null }); events.clear(); settledCount = 0; };
function rpc(name: string, a: any) {
  if (name === "get_order") return { data: a.p_ref.toUpperCase() === order.ref && a.p_secret === "tok123" ? { ref: order.ref, payment_method: "paystack", status: order.status, payment_status: order.payment_status, currency: "NGN", customer_email: "a@x.co", total } : null };
  if (name === "plan_commission_bps") return { data: 0 };
  if (name === "claim_bank_charge") {
    if (order.status === "cancelled") return { data: "not_payable" }; if (rec.status === "paid") return { data: "already_paid" };
    if ((rec.provider_reference ?? null) !== (a.p_expected_ref ?? null)) return { data: "conflict" };
    Object.assign(rec, { provider_reference: a.p_new_ref, charge_channel: "bank", status: "awaiting_payment" }); return { data: "claimed" };
  }
  if (name === "settle_paystack") {
    if (events.has(a.p_event_id)) return { data: "duplicate" }; events.add(a.p_event_id);
    if (rec.provider_reference !== a.p_ref) return { data: "unknown_reference" }; if (rec.status === "paid") return { data: "already_paid" };
    if (a.p_amount_kobo !== total * 100 || a.p_currency !== "NGN") { rec.status = "failed"; return { data: "amount_mismatch" }; }
    rec.status = "paid"; order.payment_status = "paid"; settledCount++; return { data: "paid" };
  }
  return { data: null, error: new Error("unexpected rpc " + name) };
}
function builder(table: string) {
  const f: Record<string, any> = {}; let upd: any = null;
  const run = (single = false) => {
    if (upd) { if (table === "payment_records" && f.provider_reference === rec.provider_reference && rec.status !== "paid") Object.assign(rec, upd); if (table === "orders" && order.payment_status !== "paid") Object.assign(order, upd); return { data: null, error: null }; }
    if (table === "orders") return { data: { id: order.id, business_id: order.business_id } };
    if (table === "payment_records") return { data: single ? (f.provider_reference || f.order_id ? { ...rec, order_id: order.id } : null) : [{ order_id: order.id }] };
    if (table === "business_delivery_settings") return { data: { allow_online: true, paystack_subaccount_code: null } };
    return { data: null };
  };
  const b: any = { select: () => b, update: (u: any) => { upd = u; return b; }, eq: (c: string, v: any) => { f[c] = v; return b; }, neq: () => b, in: () => b, single: async () => run(true), maybeSingle: async () => run(true), then: (res: any, rej: any) => Promise.resolve(run()).then(res, rej) };
  return b;
}
const stub = (rel: string, exports: any) => { const p = require.resolve(path.join(__dirname, "..", rel)); require.cache[p] = { id: p, filename: p, loaded: true, exports } as any; };
stub("src/lib/supabase/admin.ts", { adminClient: () => ({ from: builder, rpc: async (n: string, a: any) => rpc(n, a) }) });
stub("src/lib/supabase/server.ts", { createClient: () => ({ rpc: async (n: string, a: any) => rpc(n, a) }) });

// ---------- scripted Paystack ----------
type R = [number, any];
const ps: Record<string, (body: any, url: string) => R> = {};
const calls: { method: string; url: string; body: any }[] = []; const count = (s: string) => calls.filter((c) => c.url.includes(s)).length;
const LIST = (banks: any[]): R => [200, { status: true, data: banks, meta: {} }];
const BANKS = [{ name: "Zenith Bank", code: "057", slug: "zenith-bank", active: true }, { name: "Access Bank", code: "044", slug: "access-bank", active: true }, { name: "Kuda Microfinance Bank", code: "50211", slug: "kuda-microfinance-bank", active: true }, { name: "Old Bank", code: "999", slug: "old", active: false }];
const verifyOk = (status = "success"): R => [200, { status: true, data: { status, amount: total * 100, currency: "NGN", fees: 100 } }];
globalThis.fetch = (async (input: any, init?: any) => {
  const url = String(input); const method = init?.method ?? "GET"; const body = init?.body ? JSON.parse(init.body) : undefined; calls.push({ method, url, body });
  assert.ok(init?.headers?.Authorization?.startsWith("Bearer sk_test_"), "secret is sent only server-side in the Authorization header");
  let r: R;
  if (url.includes("/bank?")) r = ps.banks(body, url); else if (url.endsWith("/charge") && method === "POST") r = ps.charge(body, url); else if (url.includes("/charge/submit_")) r = ps.submit(body, url);
  else if (url.includes("/charge/")) r = ps.state(body, url); else if (url.includes("/transaction/verify/")) r = ps.verify(body, url); else r = [404, { status: false, message: "no route " + url }];
  return new Response(JSON.stringify(r[1]), { status: r[0], headers: { "Content-Type": "application/json" } });
}) as any;
const defaults = () => { Object.assign(ps, { banks: () => LIST(BANKS), charge: (b: any) => [200, { status: true, message: "Charge attempted", data: { reference: b.reference, status: "pending" } }], submit: (b: any) => [200, { status: true, data: { reference: b.reference, status: "success" } }], state: () => [404, { status: false, message: "Charge not found" }], verify: () => verifyOk("abandoned") }); };

const api = (p: string) => require(path.join(__dirname, "..", "src/app/api/paystack", p, "route.ts"));
const post = async (mod: string, body: any) => { const res: Response = await api(mod).POST(new Request("http://t/x", { method: "POST", body: JSON.stringify(body) })); const text = await res.text(); return { status: res.status, j: JSON.parse(text || "{}"), raw: text }; };
const base = { ref: order.ref, secret: "tok123" };
const charge = (over: any = {}) => post("bank-charge", { ...base, bank_code: "057", account_number: "0123456789", ...over });
const leak: string[] = []; const noLeak = (r: { raw: string }) => { if (r.raw.includes("sk_test_") || r.raw.includes("0123456789")) leak.push(r.raw); };

(async () => {
  // 1 ── Banks: filter used, no hardcoded list, Kuda/inactive hidden, error and empty states
  defaults(); let r: any = await (api("banks").GET() as Promise<Response>); let j = await r.json();
  ok(calls.some((c) => c.url.includes("pay_with_bank=true")), "banks are fetched with pay_with_bank=true");
  ok(r.status === 200 && j.banks.map((b: any) => b.name).join() === "Access Bank,Zenith Bank", "banks come from Paystack, sorted; inactive and phone+token (Kuda) banks hidden", j);
  ps.banks = () => [500, { status: false, message: "boom" }]; // module cache is warm (1h); prove the error path with a cold cache below
  ps.banks = () => LIST(BANKS);

  // 2 ── Validation happens before anything reaches Paystack
  reset(); defaults(); calls.length = 0;
  ok((await charge({ account_number: "12345" })).status === 400, "short account number rejected");
  ok((await charge({ account_number: "01234abc89" })).status === 400, "non-digit account number rejected");
  ok((await charge({ bank_code: "" })).status === 400, "missing bank rejected");
  ok((await charge({ bank_code: "000" })).status === 400 && count("/charge") === 0, "bank not in Paystack's pay-with-bank list rejected, nothing charged");
  ok((await charge({ bank_code: "50211" })).status === 400, "Kuda (needs phone+token) is not accepted by this flow");
  ok((await charge({ secret: "wrong" })).status === 404 && count("/charge") === 0, "wrong order secret -> 404, nothing charged");
  ok((await charge({ account_number: "0123-456-789" })).status !== 400, "pasted account number with dashes is cleaned and accepted"); reset(); calls.length = 0;

  // 3 ── OTP required: charge -> send_otp -> wrong OTP (retry) -> right OTP -> VERIFIED success
  ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: "send_otp", display_text: "Enter the OTP sent to 080****1234" } }];
  r = await charge(); noLeak(r);
  ok(r.j.stage === "otp" && /OTP/.test(r.j.message), "OTP-required state surfaced with the bank's own text", r.j);
  const sent = calls.find((c) => c.url.endsWith("/charge"))!.body;
  ok(sent.bank.code === "057" && sent.bank.account_number === "0123456789" && sent.amount === 150000 && sent.currency === "NGN" && sent.reference.startsWith("MCPS-MC-TEST000001-") && sent.email === "a@x.co", "charge sent with bank code, account, kobo amount and server-made reference", sent);
  ok(rec.provider_reference === sent.reference && rec.charge_channel === "bank", "reference tied to the order's payment record before money can move");
  ps.submit = () => [400, { status: false, message: "Invalid OTP" }];
  r = await post("bank-submit", { ...base, kind: "otp", value: "000000" }); noLeak(r);
  ok(r.j.stage === "otp" && r.j.retry === true && r.j.message === "Invalid OTP" && order.payment_status !== "paid", "wrong OTP: same step again, Paystack's message shown, order NOT paid", r.j);
  ok((await post("bank-submit", { ...base, kind: "otp", value: "12" })).status === 400, "malformed OTP rejected before reaching Paystack");
  await post("bank-submit", { ...base, kind: "otp", value: "123456", reference: "MCPS-OTHER" });
  const submitCall = () => calls.filter((c) => c.url.includes("submit_otp")).pop()!;
  ok(submitCall().body.reference === sent.reference, "OTP is submitted against OUR stored reference, never a client-supplied one");
  ps.submit = (b) => [200, { status: true, data: { reference: b.reference, status: "success" } }]; ps.verify = () => verifyOk();
  r = await post("bank-submit", { ...base, kind: "otp", value: "123456" }); noLeak(r);
  ok(r.j.stage === "success" && order.payment_status === "paid" && rec.status === "paid" && settledCount === 1, "right OTP -> verified with Paystack -> settled once", r.j);
  ok(count("/transaction/verify/") >= 1, "server-side verify endpoint was called before marking paid");

  // 4 ── Paystack says success but verification disagrees: never shown as paid
  reset(); defaults(); ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: "success" } }]; ps.verify = () => verifyOk("pending");
  r = await charge();
  ok(r.j.stage === "pending" && order.payment_status !== "paid" && settledCount === 0, "charge says success but verify says pending -> stays pending, not paid", r.j);
  ps.verify = () => [200, { status: true, data: { status: "success", amount: 100, currency: "NGN" } }];
  r = await post("bank-status", base);
  ok(r.j.stage === "failed" && order.payment_status !== "paid", "amount mismatch from Paystack is refused", r.j);

  // 5 ── Pending flow with polling to success
  reset(); defaults(); ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: "pending" } }];
  r = await charge(); ok(r.j.stage === "pending", "pending state", r.j);
  ps.state = (_b, url) => [200, { status: true, data: { reference: url.split("/charge/")[1], status: "pending" } }];
  r = await post("bank-status", base); ok(r.j.stage === "pending" && order.payment_status !== "paid", "poll while pending stays pending", r.j);
  ps.verify = () => verifyOk(); r = await post("bank-status", base);
  ok(r.j.stage === "success" && order.payment_status === "paid", "poll after bank confirms -> verified success", r.j);
  ok((await post("bank-status", base)).j.stage === "success" && settledCount === 1, "polling again after paid is harmless (still settled exactly once)");

  // 6 ── Other authentication states
  for (const [st, want] of [["send_pin", "pin"], ["send_birthday", "birthday"], ["send_phone", "phone"]] as const) {
    reset(); defaults(); ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: st, display_text: "x" } }];
    r = await charge(); ok(r.j.stage === want, `${st} -> ${want} prompt`, r.j);
  }
  reset(); defaults(); ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: "open_url", url: "https://bank.example/auth" } }];
  r = await charge(); ok(r.j.stage === "open_url" && r.j.url === "https://bank.example/auth", "open_url state carries the bank's https link", r.j);
  reset(); ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: "open_url", url: "javascript:alert(1)" } }];
  r = await charge(); ok(r.j.stage !== "open_url" && !r.raw.includes("javascript:"), "non-https redirect link is never passed to the browser", r.j);
  reset(); ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: "some_new_state" } }];
  r = await charge(); ok(r.j.stage === "unknown" && order.payment_status !== "paid", "an unrecognised Paystack state is treated as unfinished, never paid", r.j);
  reset(); defaults(); ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: "send_pin" } }]; await charge();
  ok((await post("bank-submit", { ...base, kind: "pin", value: "12" })).status === 400 && (await post("bank-submit", { ...base, kind: "birthday", value: "2999-01-01" })).status === 400, "PIN / birthday validated before submitting");

  // 7 ── Failure, timeout and retry (new reference, no double charge)
  reset(); defaults(); ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: "failed", display_text: "Insufficient funds" } }];
  r = await charge(); const firstRef = rec.provider_reference;
  ok(r.j.stage === "failed" && /Insufficient/.test(r.j.message) && order.payment_status !== "paid", "failed state with the bank's reason", r.j);
  ps.verify = () => verifyOk("failed"); ps.state = (_b, url) => [200, { status: true, data: { reference: url.split("/charge/")[1], status: "failed" } }];
  ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: "send_otp" } }];
  r = await charge(); ok(r.j.stage === "otp" && rec.provider_reference !== firstRef, "retry after failure starts a fresh charge with a new reference", r.j);
  reset(); defaults(); ps.charge = () => [400, { status: false, message: "Invalid account number" }];
  r = await charge(); ok(r.j.stage === "failed" && /Invalid account/.test(r.j.message) && order.payment_status !== "paid", "Paystack rejecting the details -> failed with its message", r.j);
  ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: "timeout" } }]; reset();
  r = await charge(); ok(r.j.stage === "timeout" && order.payment_status !== "paid", "timeout state", r.j);

  // 8 ── Duplicate submissions: five at once -> one Paystack charge
  reset(); defaults(); calls.length = 0; ps.charge = (b) => [200, { status: true, data: { reference: b.reference, status: "send_otp" } }];
  ps.state = (_b, url) => [200, { status: true, data: { reference: url.split("/charge/")[1], status: "send_otp" } }]; ps.verify = () => verifyOk("abandoned");
  const burst = await Promise.all([1, 2, 3, 4, 5].map(() => charge()));
  ok(calls.filter((c) => c.method === "POST" && c.url.endsWith("/charge")).length === 1, "5 simultaneous submissions reach Paystack's charge endpoint exactly once", calls.filter((c) => c.method === "POST").length);
  ok(burst.every((b) => [200, 409].includes(b.status)), "the other submissions get a safe answer, not an error page");
  calls.length = 0; r = await charge();
  ok(r.j.stage === "otp" && r.j.resumed === true && calls.filter((c) => c.method === "POST").length === 0, "submitting again while a charge is open RESUMES it instead of debiting twice", r.j);
  ps.state = () => [500, { status: false }]; r = await charge();
  ok(r.status === 409 && calls.filter((c) => c.method === "POST").length === 0, "cannot confirm the earlier attempt -> refuses to start another (no double debit)", r);
  reset(); rec.status = "paid"; order.payment_status = "paid"; calls.length = 0; r = await charge();
  ok(r.j.stage === "success" && count("/charge") === 0, "already-paid order: no new charge");

  // 9 ── Webhook: signature, settlement, retries and idempotency
  reset(); defaults(); rec.provider_reference = "MCPS-MC-TEST000001-abcd1234"; rec.charge_channel = "bank"; ps.verify = () => verifyOk();
  const wh = api("webhook"); const send = async (payload: any, key = "sk_test_fakekey123") => { const raw = JSON.stringify(payload); const sig = crypto.createHmac("sha512", key).update(raw).digest("hex"); const res: Response = await wh.POST(new Request("http://t/w", { method: "POST", body: raw, headers: { "x-paystack-signature": sig } })); return res.status; };
  const ev = { event: "charge.success", data: { id: 777, reference: "MCPS-MC-TEST000001-abcd1234" } };
  ok(await send(ev, "wrong_key") === 401 && settledCount === 0, "webhook with a bad signature is rejected");
  ok(await send(ev) === 200 && order.payment_status === "paid" && settledCount === 1, "valid charge.success webhook settles the bank order");
  ok(await send(ev) === 200 && settledCount === 1, "same webhook delivered again (retry) settles nothing twice");
  ok(await send({ ...ev, data: { ...ev.data, id: 778 } }) === 200 && settledCount === 1, "different event for an already-paid order settles nothing twice");
  reset(); rec.provider_reference = "MCPS-MC-TEST000001-abcd1234"; ps.verify = () => verifyOk("pending");
  ok(await send({ ...ev, data: { ...ev.data, id: 900 } }) === 500, "webhook while Paystack still says pending asks Paystack to retry later");
  ok(order.payment_status !== "paid", "...and the order is not paid");

  // 10 ── Banks: cold-cache error path (separate module instance)
  for (const k of Object.keys(require.cache)) if (k.includes("bank-charge") || k.includes("/paystack/banks/")) delete require.cache[k];
  ps.banks = () => [500, { status: false }]; r = await (api("banks").GET() as Promise<Response>);
  ok(r.status === 502, "Paystack bank list failing -> clear error (UI offers retry), never an empty list shown as 'no banks'");
  for (const k of Object.keys(require.cache)) if (k.includes("bank-charge") || k.includes("/paystack/banks/")) delete require.cache[k];
  ps.banks = () => LIST([]); r = await (api("banks").GET() as Promise<Response>); j = await r.json();
  ok(r.status === 200 && Array.isArray(j.banks) && j.banks.length === 0, "genuinely empty list -> 200 with [] (UI shows the empty state)");

  ok(leak.length === 0, "no response ever contained the Paystack secret or the full account number", leak);
  console.log(fails ? `\n${fails} FAILED, ${passes} passed` : `\nall ${passes} route checks passed`); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
