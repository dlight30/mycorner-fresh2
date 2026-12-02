// Creates REAL hosted-checkout links with YOUR Flutterwave TEST key so you can open them and see which methods the page offers.
// Nothing is charged by creating a link. Run it on your own machine (the key never leaves it):
//   FLW_SECRET_KEY=FLWSECK_TEST-... node scripts/flw-checkout-probe.mjs
const key = process.env.FLW_SECRET_KEY ?? "";
if (!key.startsWith("FLWSECK_TEST-")) { console.error("Set FLW_SECRET_KEY to a TEST key (FLWSECK_TEST-...)."); process.exit(1); }
const ALL = "card, ussd, banktransfer, account, internetbanking, nqr, enaira, opay"; // Flutterwave's documented NGN list
const cases = { "all NGN methods (payment_options sent)": ALL, "card only": "card", "no payment_options (dashboard decides)": undefined };
for (const [name, opts] of Object.entries(cases)) {
  const body = { tx_ref: `PROBE-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, amount: 1000, currency: "NGN", redirect_url: "http://localhost:3000/hq/billing",
    customer: { email: "probe@example.com", name: "Probe", phonenumber: "08012345678" }, customizations: { title: "MyCorner probe", description: name }, ...(opts ? { payment_options: opts } : {}) };
  const r = await fetch("https://api.flutterwave.com/v3/payments", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  console.log(`\n${name}\n  sent payment_options: ${opts ?? "(none)"}\n  http ${r.status}  ${j.status}: ${j.message}\n  link: ${j?.data?.link ?? "-"}`);
}
console.log("\nOpen each link. If 'all NGN methods' still shows only Card, the dashboard preference is overriding the request: fix it in Dashboard > Settings. If a method is missing everywhere, it is not enabled on your merchant account (contact Flutterwave).");
