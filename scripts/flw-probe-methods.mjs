#!/usr/bin/env node
// Creates TEST-mode Flutterwave hosted checkout links to find out which NGN payment methods this merchant account offers.
// Usage: FLW_SECRET_KEY=FLWSECK_TEST-... node scripts/flw-probe-methods.mjs [amountNaira]
// Refuses live keys. Creates links only (nobody is charged). The secret key is never printed. Needs outbound HTTPS to api.flutterwave.com (Node 18+).
const key = process.env.FLW_SECRET_KEY ?? "";
if (!key.startsWith("FLWSECK_TEST-")) { console.error("Set FLW_SECRET_KEY to a TEST secret key (FLWSECK_TEST-...). Live keys are refused."); process.exit(1); }
const amount = Number(process.argv[2] ?? 5000);
const METHODS = ["card", "ussd", "banktransfer", "account", "internetbanking", "nqr", "enaira", "opay"];
const probes = [{ label: "NO payment_options (dashboard decides)", options: null }, { label: `ALL: ${METHODS.join(", ")}`, options: METHODS.join(", ") }, ...METHODS.map((m) => ({ label: `ONLY ${m}`, options: m }))];
const run = Date.now().toString(36);
for (const [i, p] of probes.entries()) {
  const body = { tx_ref: `PROBE-${run}-${i}`, amount, currency: "NGN", redirect_url: "https://example.com/probe", customer: { email: "flw-probe@example.com", name: "Probe" }, customizations: { title: "MyCorner method probe" }, ...(p.options ? { payment_options: p.options } : {}) };
  let out;
  try { const res = await fetch("https://api.flutterwave.com/v3/payments", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) }); const json = await res.json().catch(() => ({})); out = { http: res.status, status: json.status ?? null, message: json.message ?? null, link: json.data?.link ?? null }; }
  catch (e) { out = { http: 0, status: "network_error", message: String(e?.message ?? e), link: null }; }
  console.log(`\n[${i + 1}/${probes.length}] ${p.label}\n  sent payment_options: ${p.options ? JSON.stringify(p.options) : "<omitted>"}  currency=${body.currency} amount=${body.amount}\n  API: http=${out.http} status=${out.status} message=${JSON.stringify(out.message)}\n  link: ${out.link ?? "<none>"}`);
}
console.log("\nNow open each link and record which methods the page offers. Link created + page shows no method/error for a single method => method not enabled for this merchant (account restriction). HTTP 4xx from the API => request problem (code).");
