// ONE-OFF, run BEFORE you remove the Paystack webhook/keys. Existing Paystack subscriptions are not converted to Flutterwave; if they are left
// running, Paystack keeps charging cards with nobody listening, so customers would pay without their plan being extended.
// This stops those charges (the plan stays active to the end of the period already paid for). Dry run by default.
//   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... PAYSTACK_SECRET_KEY=... node scripts/disable-legacy-paystack-subscriptions.mjs [--apply]
// PAYSTACK_SECRET_KEY is read only by this script. The app itself no longer uses it.
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, PAYSTACK_SECRET_KEY: pk } = process.env; const apply = process.argv.includes("--apply");
if (!url || !key || (apply && !pk)) { console.error("Missing env vars (see header)."); process.exit(1); }
const h = { apikey: key, Authorization: `Bearer ${key}` };
const rows = await (await fetch(`${url}/rest/v1/subscriptions?provider=eq.paystack&paystack_subscription_code=not.is.null&select=user_id,kind,status,current_period_end,paystack_subscription_code,paystack_email_token`, { headers: h })).json();
console.log(`${rows.length} legacy Paystack recurring subscription(s). ${apply ? "APPLYING" : "DRY RUN (add --apply)"}`);
for (const s of rows) {
  if (!s.paystack_email_token) { console.log(`SKIP ${s.paystack_subscription_code}: no email token stored; disable it in the Paystack dashboard.`); continue; }
  if (!apply) { console.log(`would disable ${s.paystack_subscription_code} (${s.kind}, ${s.status}, paid until ${s.current_period_end})`); continue; }
  const r = await fetch("https://api.paystack.co/subscription/disable", { method: "POST", headers: { Authorization: `Bearer ${pk}`, "Content-Type": "application/json" }, body: JSON.stringify({ code: s.paystack_subscription_code, token: s.paystack_email_token }) });
  console.log(`${r.ok ? "disabled" : "FAILED "} ${s.paystack_subscription_code}`);
}
