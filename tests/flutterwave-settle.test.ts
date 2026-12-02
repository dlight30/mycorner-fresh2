// Checks flwSettle(): how a verified Flutterwave transaction is turned into settle_flutterwave arguments, how every failure is reported (and logged safely),
// and that a problem on OUR side is never reported as a failed payment.
// It fakes Flutterwave's API and Supabase's REST API by replacing fetch, so no network, keys or database are needed.
// Run: npx tsx tests/flutterwave-settle.test.ts
// NOT covered here: the SQL inside settle_flutterwave itself (see supabase/tests/flutterwave_settle_test.py).
import assert from "node:assert/strict";
const FLW_KEY = "FLWSECK_TEST-0123456789abcdef-X"; const SVC_KEY = "service-role-secret-xyz";
process.env.FLW_SECRET_KEY = FLW_KEY; process.env.SUPABASE_SERVICE_ROLE_KEY = SVC_KEY; process.env.NEXT_PUBLIC_SUPABASE_URL = "http://supabase.test";
import { flwSettle } from "../src/lib/flutterwave";

type Call = { method: string; url: string; body: unknown };
type Reply = { status?: number; json?: unknown } | "throw";
let calls: Call[] = []; let logs: string[] = [];
let flw: (url: string) => Reply = () => ({ status: 500, json: {} });
let sb: (method: string, url: string, body: unknown) => Reply = () => ({ status: 200, json: [] });
const realFetch = globalThis.fetch; const realInfo = console.info; const realError = console.error;
function install() {
  calls = []; logs = [];
  console.info = (...a: unknown[]) => { logs.push(a.join(" ")); }; console.error = (...a: unknown[]) => { logs.push(a.join(" ")); };
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url; const method = (init?.method ?? (typeof input === "object" && "method" in input ? input.method : "GET")).toUpperCase();
    let body: unknown = undefined; if (typeof init?.body === "string") { try { body = JSON.parse(init.body); } catch { body = init.body; } }
    calls.push({ method, url, body });
    const r = url.startsWith("https://api.flutterwave.com/") ? flw(url) : sb(method, url, body);
    if (r === "throw") throw new TypeError("fetch failed");
    return new Response(JSON.stringify(r.json ?? {}), { status: r.status ?? 200, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
}
function restore() { globalThis.fetch = realFetch; console.info = realInfo; console.error = realError; }

const tx = (o: Record<string, unknown> = {}) => ({ status: "success", message: "Transaction fetched successfully", data: { id: 777, tx_ref: "MCFW-MC-ABCDEFGHIJ-1a2b3c4d", flw_ref: "FLW-MOCK-1", amount: 1500.5, currency: "NGN", charged_amount: 1500.5, app_fee: 22.5, status: "successful", payment_type: "card", processor_response: "Approved", customer: { email: "buyer@example.com", name: "Buyer Name", phone_number: "0800" }, card: { first_6digits: "539983", last_4digits: "8381" }, ip: "1.2.3.4", ...o } });
const REF = "MCFW-MC-ABCDEFGHIJ-1a2b3c4d";
const rpcCalls = () => calls.filter((c) => c.url.includes("/rest/v1/rpc/"));
const rpcName = (c: Call) => c.url.split("/rpc/")[1].split("?")[0];
const results: { name: string; ok: boolean; err?: string }[] = [];
async function t(name: string, fn: () => Promise<void>) { install(); try { await fn(); results.push({ name, ok: true }); } catch (e) { results.push({ name, ok: false, err: (e as Error).message }); } finally { restore(); } }
const lastLog = (event: string) => { const l = logs.find((x) => x.startsWith(`[flutterwave] ${event} `)); return l ? JSON.parse(l.slice(`[flutterwave] ${event} `.length)) : null; };

(async () => {
  await t("verified success is converted to the arguments settle_flutterwave expects", async () => {
    flw = () => ({ status: 200, json: tx() }); sb = () => ({ status: 200, json: "paid" });
    const r = await flwSettle({ id: 777, txRef: REF, eventId: "ev-1" });
    assert.equal(r, "paid"); const c = rpcCalls(); assert.equal(c.length, 1); assert.equal(rpcName(c[0]), "settle_flutterwave");
    const b = c[0].body as Record<string, unknown>;
    assert.deepEqual(Object.keys(b).sort(), ["p_amount_kobo", "p_currency", "p_event_id", "p_fee_kobo", "p_live", "p_payload", "p_ref"]);
    assert.equal(b.p_ref, REF); assert.equal(b.p_amount_kobo, 150050); assert.equal(b.p_currency, "NGN"); assert.equal(b.p_event_id, "ev-1"); assert.equal(b.p_fee_kobo, 2250); assert.equal(b.p_live, false);
    const payload = b.p_payload as Record<string, unknown>; const s = JSON.stringify(payload);
    assert.ok(!s.includes("buyer@example.com") && !s.includes("539983") && !s.includes("1.2.3.4") && !s.includes("Buyer Name"), "payload must hold no customer, card or IP data");
  });
  await t("amounts with floating-point noise become exact kobo", async () => {
    for (const [naira, kobo] of [[19.99, 1999], [0.29, 29], [1234.56, 123456], [100, 10000], [4.35, 435]] as const) {
      flw = () => ({ status: 200, json: tx({ amount: naira, app_fee: 0 }) }); sb = () => ({ status: 200, json: "paid" });
      calls = []; await flwSettle({ id: 777, eventId: "ev" }); assert.equal((rpcCalls()[0].body as { p_amount_kobo: number }).p_amount_kobo, kobo, `${naira}`);
    }
  });
  await t("a live key marks the transaction live", async () => {
    process.env.FLW_SECRET_KEY = "FLWSECK-live0123456789-X"; flw = () => ({ status: 200, json: tx() }); sb = () => ({ status: 200, json: "paid" });
    try { await flwSettle({ id: 777, eventId: "ev" }); assert.equal((rpcCalls()[0].body as { p_live: boolean }).p_live, true); } finally { process.env.FLW_SECRET_KEY = FLW_KEY; }
  });
  await t("subscription references use settle_flw_subscription (no p_live)", async () => {
    flw = () => ({ status: 200, json: tx({ tx_ref: "MCSUB-11111111-2222-3333-4444-555555555555" }) }); sb = () => ({ status: 200, json: "paid" });
    assert.equal(await flwSettle({ id: 777, eventId: "ev" }), "paid"); assert.equal(rpcName(rpcCalls()[0]), "settle_flw_subscription"); assert.ok(!("p_live" in (rpcCalls()[0].body as object)));
  });
  await t("settlement function missing: returns error (not failed) and logs rpc name, code, message, reference, verification", async () => {
    flw = () => ({ status: 200, json: tx() });
    sb = () => ({ status: 404, json: { code: "PGRST202", message: "Could not find the function public.settle_flutterwave(p_amount_kobo, ...) in the schema cache", details: "Searched for the function ...", hint: "Perhaps you meant ..." } });
    assert.equal(await flwSettle({ id: 777, txRef: REF, eventId: "ev-2" }), "error");
    const l = lastLog("settlement_rpc_failed"); assert.ok(l, "must log settlement_rpc_failed");
    assert.equal(l.rpc, "settle_flutterwave"); assert.equal(l.pgCode, "PGRST202"); assert.match(l.pgMessage, /Could not find the function/); assert.equal(l.txRef, REF); assert.equal(l.verification.status, "successful"); assert.equal(l.verification.amountKobo, 150050); assert.match(l.likelyCause, /migration 021/);
    assert.ok(!calls.some((c) => c.url.includes("/payment_records") || c.url.includes("/orders")), "must not touch order or payment rows");
  });
  await t("postgres error is preserved (code and message) and returned as error", async () => {
    flw = () => ({ status: 200, json: tx() }); sb = () => ({ status: 400, json: { code: "23514", message: 'new row for relation "orders" violates check constraint "orders_payment_method_check"', details: "Failing row contains (secret customer name, 0800...)" } });
    assert.equal(await flwSettle({ id: 777, eventId: "ev-3" }), "error"); const l = lastLog("settlement_rpc_failed"); assert.equal(l.pgCode, "23514"); assert.match(l.pgMessage, /orders_payment_method_check/);
    assert.ok(!logs.join("\n").includes("secret customer name"), "row details (customer data) must not reach the log");
  });
  await t("Supabase unreachable after a verified payment: error, never failed, nothing marked failed", async () => {
    flw = () => ({ status: 200, json: tx() }); sb = () => "throw";
    assert.equal(await flwSettle({ id: 777, eventId: "ev-4" }), "error"); assert.ok(lastLog("settlement_rpc_failed") || lastLog("settle_threw"));
    assert.ok(!calls.some((c) => c.method === "PATCH"), "no row may be written as failed");
  });
  await t("Flutterwave verify error: verify_failed with http status logged, no settlement attempted", async () => {
    flw = () => ({ status: 500, json: { status: "error", message: "Internal error" } });
    assert.equal(await flwSettle({ id: 777, eventId: "ev-5" }), "verify_failed"); const l = lastLog("verify_failed"); assert.equal(l.http, 500); assert.equal(rpcCalls().length, 0); assert.ok(!calls.some((c) => c.method === "PATCH"));
  });
  await t("Flutterwave unreachable: verify_failed with the network error logged", async () => {
    flw = () => "throw"; assert.equal(await flwSettle({ id: 777, eventId: "ev-6" }), "verify_failed"); const l = lastLog("verify_failed"); assert.equal(l.http, 0); assert.match(l.netError, /fetch failed/); assert.equal(rpcCalls().length, 0);
  });
  await t("by reference, 'no transaction found' means pending, quietly", async () => {
    flw = () => ({ status: 400, json: { status: "error", message: "No transaction was found for this id" } });
    assert.equal(await flwSettle({ txRef: REF, eventId: "ev-7" }), "pending"); assert.equal(logs.length, 0); assert.equal(rpcCalls().length, 0);
  });
  await t("a different reference than expected is refused (ref_mismatch) before settlement", async () => {
    flw = () => ({ status: 200, json: tx({ tx_ref: "MCFW-MC-ZZZZZZZZZZ-deadbeef" }) });
    assert.equal(await flwSettle({ id: 777, txRef: REF, eventId: "ev-8" }), "ref_mismatch"); assert.equal(rpcCalls().length, 0); assert.ok(lastLog("ref_mismatch"));
  });
  await t("a transaction that is not successful yet stays pending and is not settled", async () => {
    flw = () => ({ status: 200, json: tx({ status: "pending" }) }); assert.equal(await flwSettle({ id: 777, eventId: "ev-9" }), "pending"); assert.equal(rpcCalls().length, 0);
  });
  await t("Flutterwave-reported failure marks only unpaid rows failed", async () => {
    flw = () => ({ status: 200, json: tx({ status: "failed" }) });
    sb = (m) => (m === "GET" ? { status: 200, json: [{ order_id: "o-1" }] } : { status: 204, json: undefined });
    assert.equal(await flwSettle({ id: 777, eventId: "ev-10" }), "failed");
    const patches = calls.filter((c) => c.method === "PATCH"); assert.equal(patches.length, 2); assert.ok(patches.every((p) => /neq\.paid/.test(decodeURIComponent(p.url)) || /not\.eq\.paid/.test(decodeURIComponent(p.url))), "every failed-marking write must exclude paid rows");
    assert.equal(rpcCalls().length, 0);
  });
  await t("a database error while marking failed does not throw and is logged", async () => {
    flw = () => ({ status: 200, json: tx({ status: "failed" }) }); sb = (m) => (m === "GET" ? { status: 200, json: [{ order_id: "o-1" }] } : { status: 500, json: { code: "XX000", message: "boom" } });
    assert.equal(await flwSettle({ id: 777, eventId: "ev-11" }), "failed"); assert.ok(lastLog("mark_failed_db_error"));
  });
  await t("database refusals are returned as-is and logged as refused; clean outcomes are info", async () => {
    flw = () => ({ status: 200, json: tx() });
    for (const res of ["amount_mismatch", "unknown_reference", "order_cancelled", "not_online_order"]) { logs = []; sb = () => ({ status: 200, json: res }); assert.equal(await flwSettle({ id: 777, eventId: "e" }), res); assert.equal(lastLog("settlement_refused").result, res); }
    for (const res of ["already_paid", "duplicate", "paid"]) { logs = []; sb = () => ({ status: 200, json: res }); assert.equal(await flwSettle({ id: 777, eventId: "e" }), res); assert.equal(lastLog("settled").result, res); assert.equal(lastLog("settlement_refused"), null); }
  });
  await t("an unexpected (non-text) database result is an error, not a payment outcome", async () => {
    flw = () => ({ status: 200, json: tx() }); sb = () => ({ status: 200, json: null }); assert.equal(await flwSettle({ id: 777, eventId: "ev-12" }), "error"); assert.ok(lastLog("settlement_rpc_unexpected_result"));
  });
  await t("no secret key, service key, card, email or IP ever reaches the log", async () => {
    flw = () => ({ status: 200, json: tx() }); sb = () => ({ status: 400, json: { code: "XX000", message: "boom" } }); await flwSettle({ id: 777, eventId: "ev-13" });
    flw = () => "throw"; await flwSettle({ id: 777, eventId: "ev-14" });
    const all = logs.join("\n"); for (const bad of [FLW_KEY, SVC_KEY, "buyer@example.com", "539983", "8381", "1.2.3.4", "Buyer Name", "Bearer"]) assert.ok(!all.includes(bad), `log leaked ${bad}`);
  });

  let fails = 0; for (const r of results) { if (!r.ok) fails++; console.log(`${r.ok ? "PASS" : "FAIL"} ${r.name}${r.ok ? "" : `\n     -> ${r.err}`}`); }
  console.log(`\n${results.length - fails}/${results.length} passed`); process.exit(fails ? 1 : 0);
})();
