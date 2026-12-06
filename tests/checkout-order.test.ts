// Checkout tests: the full-name bug ("Enter your full name." + "Back to the shop" the moment the checkout page opened).
// Cause: the page asks /api/orders for a price QUOTE before the customer has typed anything, and place_order validates the customer's name first.
// The real route handler (src/app/api/orders/route.ts) and the real form rules (src/lib/orders.ts) run unchanged. Only the edges are replaced:
// next/server is a minimal shim, and place_order is an in-memory stand-in that applies the SAME customer rules as public.place_order_core
// (supabase/migrations/004_orders.sql lines ~137-146: btrim, name 2-80 chars, phone 7-15 digits, optional email shape, delivery address >= 5, order of checks).
// The real SQL is covered by supabase/tests/orders_test.py (needs a local Postgres). Run: npx tsx tests/checkout-order.test.ts
import assert from "node:assert/strict";
import Module from "node:module";

let pass = 0; const t = async (name: string, fn: () => void | Promise<void>) => { try { await fn(); pass++; } catch (e: any) { console.log("FAIL", name, "\n  ", e?.message ?? e); process.exitCode = 1; } };
const fakeNext = { NextResponse: { json: (body: unknown, init?: { status?: number }) => new Response(JSON.stringify(body), { status: init?.status ?? 200, headers: { "content-type": "application/json" } }) } };
type Call = { fn: string; args: any };
let rpcCalls: Call[] = []; let flwOn = true;
const bad = (m: string) => ({ data: null, error: { message: "ORDER: " + m } });
// Mirrors the validation order of place_order_core.
function placeOrder(a: any) {
  rpcCalls.push({ fn: "place_order", args: a });
  const c = a.p_customer ?? {}; const name = String(c.name ?? "").trim(), phone = String(c.phone ?? "").trim(), digits = phone.replace(/\D/g, ""), email = String(c.email ?? "").trim() || null, addr = String(c.address ?? "").trim() || null;
  if (name.length < 2 || name.length > 80) return bad("Enter your full name.");
  if (digits.length < 7 || digits.length > 15) return bad("Enter a valid phone number.");
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return bad("Enter a valid email address.");
  if (a.p_fulfilment === "delivery" && (!addr || addr.length < 5)) return bad("Enter your delivery address.");
  if (!a.p_lines?.length) return bad("Your cart is empty.");
  const sub = 2500, fee = a.p_fulfilment === "delivery" ? 500 : 0;
  if (!a.p_commit) return { data: { lines: [{ name: "Tee", qty: 1, unit_price: sub, line_total: sub, variants: [], addons: [] }], subtotal: sub, delivery_fee: fee, total: sub + fee, currency: "NGN" }, error: null };
  return { data: { ref: "MC-TEST000001", token: "tok", total: sub + fee, duplicate: false }, error: null };
}
const M: any = Module; const load = M._load;
M._load = function (request: string, ...rest: any[]) {
  if (request === "next/server") return fakeNext;
  if (/(?:^@\/|\/)lib\/supabase\/server$/.test(request)) return { createClient: () => ({ rpc: async (fn: string, a: any) => placeOrder(a) }) };
  if (/(?:^@\/|\/)lib\/flutterwave$/.test(request)) return { flwReady: () => flwOn };
  return load.call(this, request, ...rest);
};

const ITEM = "11111111-1111-4111-8111-111111111111", KEY = "22222222-2222-4222-8222-222222222222";
const lines = [{ item_id: ITEM, qty: 1, variant_ids: [], addon_ids: [] }];
const full = (over: Record<string, unknown> = {}) => ({ name: "Ada Obi", phone: "0801 234 5678", email: "", address: "12 Palm St", instructions: "", ...over });
const body = (over: Record<string, unknown> = {}) => ({ username: "vant", customer: full(), fulfilment: "delivery", method: "cash", lines, key: KEY, ...over });
const post = async (route: any, b: unknown) => { const res = await route.POST(new Request("https://mycorner.sbs/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) })); return { status: res.status, json: await res.json() as any }; };
const sent = () => rpcCalls[rpcCalls.length - 1].args;

(async () => {
  const route = await import("../src/app/api/orders/route");
  const { cleanCustomer, customerProblem } = await import("../src/lib/orders");

  await t("REGRESSION: the quote the checkout page requests on load (customer {}, quote true) now prices the cart instead of failing with 'Enter your full name.'", async () => {
    rpcCalls = []; const r = await post(route, { username: "vant", customer: {}, fulfilment: "collection", method: "cash", lines, quote: true });
    assert.equal(r.status, 200, JSON.stringify(r.json)); assert.equal(r.json.total, 2500); assert.equal(sent().p_commit, false);
    for (const f of ["delivery", "collection"]) { const q = await post(route, { username: "vant", customer: {}, fulfilment: f, method: "cash", lines, quote: true }); assert.equal(q.status, 200, f); }
  });

  await t("quote never uses or stores customer input: the placeholder is sent whatever the browser supplied, and nothing is committed", async () => {
    rpcCalls = []; await post(route, { username: "vant", customer: full({ name: "Real Person" }), fulfilment: "delivery", method: "cash", lines, quote: true });
    assert.equal(sent().p_commit, false); assert.notEqual(sent().p_customer.name, "Real Person");
  });

  await t("ORDER: a full name with spaces reaches the backend intact, and the order is created", async () => {
    rpcCalls = []; const r = await post(route, body({ customer: full({ name: "Chukwuemeka Ọbi-Adeyemi Jr" }) }));
    assert.equal(r.status, 200); assert.equal(r.json.ref, "MC-TEST000001"); assert.equal(sent().p_commit, true); assert.equal(sent().p_customer.name, "Chukwuemeka Ọbi-Adeyemi Jr"); assert.equal(sent().p_key, KEY);
  });

  await t("leading and trailing spaces are removed; inner spaces are kept", async () => {
    rpcCalls = []; const r = await post(route, body({ customer: full({ name: "   Ada   Obi  \t" }) }));
    assert.equal(r.status, 200); assert.equal(sent().p_customer.name, "Ada   Obi");
  });

  await t("many leading spaces cannot push a real name past the length limit (trimmed before it is cut)", async () => {
    rpcCalls = []; const r = await post(route, body({ customer: full({ name: " ".repeat(120) + "Ada Obi" }) }));
    assert.equal(r.status, 200); assert.equal(sent().p_customer.name, "Ada Obi");
  });

  await t("EMPTY, whitespace-only, one-character and missing names are still rejected with the clear message (validation is NOT removed)", async () => {
    for (const name of ["", "   ", "A", undefined]) {
      const r = await post(route, body({ customer: full({ name }) })); assert.equal(r.status, 422, JSON.stringify(name)); assert.equal(r.json.error, "Enter your full name.");
    }
    const r = await post(route, body({ customer: undefined })); assert.equal(r.status, 422); assert.equal(r.json.error, "Enter your full name.");
  });

  await t("other customer rules still apply to a real order: phone, delivery address, email", async () => {
    assert.equal((await post(route, body({ customer: full({ phone: "123" }) }))).json.error, "Enter a valid phone number.");
    assert.equal((await post(route, body({ customer: full({ address: "  " }) }))).json.error, "Enter your delivery address.");
    assert.equal((await post(route, body({ customer: full({ email: "nope" }) }))).json.error, "Enter a valid email address.");
    assert.equal((await post(route, body({ fulfilment: "collection", customer: full({ address: "" }) }))).status, 200);
  });

  await t("payment methods: cash and transfer orders work; online (flutterwave) needs an email, returns the token the init step uses, and is refused when Flutterwave is not configured", async () => {
    assert.equal((await post(route, body({ method: "cash" }))).status, 200); assert.equal((await post(route, body({ method: "transfer" }))).status, 200);
    const noMail = await post(route, body({ method: "flutterwave" })); assert.equal(noMail.status, 422); assert.match(noMail.json.error, /email/i);
    rpcCalls = []; const ok = await post(route, body({ method: "flutterwave", customer: full({ email: "  ada@example.com " }) }));
    assert.equal(ok.status, 200); assert.equal(ok.json.token, "tok"); assert.equal(sent().p_method, "flutterwave"); assert.equal(sent().p_customer.email, "ada@example.com");
    flwOn = false; const off = await post(route, body({ method: "flutterwave", customer: full({ email: "ada@example.com" }) })); flwOn = true; assert.equal(off.status, 400);
  });

  await t("a real order still needs a valid key; quotes do not", async () => {
    assert.equal((await post(route, body({ key: "not-a-uuid" }))).status, 400);
    assert.equal((await post(route, { username: "vant", fulfilment: "collection", method: "cash", lines, quote: true })).status, 200);
  });

  await t("FORM RULES (src/lib/orders.ts, used by CheckoutForm): names with spaces pass; empty / spaces-only / 1 char fail with 'Enter your full name.'", () => {
    const o = { delivery: true, online: false };
    assert.equal(customerProblem(full(), o), ""); assert.equal(customerProblem(full({ name: "  Ada Obi  " }), o), ""); assert.equal(customerProblem(full({ name: "Ada" }), o), "");
    for (const name of ["", "   ", "A", " A "]) assert.equal(customerProblem(full({ name }), o), "Enter your full name.", JSON.stringify(name));
    assert.equal(customerProblem(full({ phone: "12" }), o), "Enter a valid phone number."); assert.equal(customerProblem(full({ address: "x" }), o), "Enter your delivery address.");
    assert.equal(customerProblem(full({ address: "" }), { delivery: false, online: false }), "");
    assert.equal(customerProblem(full({ email: "" }), { delivery: false, online: true }), "Enter your email address to pay online.");
    assert.equal(customerProblem(full({ email: " ada@example.com " }), { delivery: false, online: true }), "", "an email with stray spaces is accepted once trimmed");
  });

  await t("the payload the form submits carries the trimmed name", () => {
    const c = cleanCustomer(full({ name: "  Ada Obi ", phone: " 0801 234 5678 ", email: " a@b.co " }));
    assert.equal(c.name, "Ada Obi"); assert.equal(c.phone, "0801 234 5678"); assert.equal(c.email, "a@b.co");
  });

  console.log(`${pass} passed${process.exitCode ? " (with FAILURES above)" : ", 0 failed"}`);
})();
