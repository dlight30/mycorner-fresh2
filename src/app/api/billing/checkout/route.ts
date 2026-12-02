import { NextResponse } from "next/server";
import { platformOrigin } from "@/lib/origin";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { PAYMENT_OPTIONS, flwInitCheckout, flwMode, flwReady } from "@/lib/flutterwave";

/** Start Flutterwave hosted checkout for one subscription period. One payment = one billing period (no automatic renewal). Price and promotion come from the database. */
export async function POST(req: Request) {
  const { plan_id, interval } = await req.json().catch(() => ({}));
  const { data: { user } } = await createClient().auth.getUser();
  if (!user || !user.email) return NextResponse.json({ error: "Sign in to subscribe." }, { status: 401 });
  if (typeof plan_id !== "string" || !["monthly", "annual"].includes(interval)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  if (!flwReady()) { console.error(`[billing/checkout] not ready: flwMode=${flwMode()} serviceRoleKeySet=${!!process.env.SUPABASE_SERVICE_ROLE_KEY}`); return NextResponse.json({ error: "Subscription payments are not configured yet." }, { status: 503 }); }
  const admin = adminClient(); const txRef = `MCSUB-${crypto.randomUUID()}`;
  // Stores the expected amount, currency, user and plan BEFORE the customer is sent to Flutterwave. Verification later compares against this row.
  const { data: amountKobo, error } = await admin.rpc("start_subscription_payment", { p_user: user.id, p_plan: plan_id, p_interval: interval, p_reference: txRef });
  if (error) { const m = error.message.startsWith("BILLING: ") ? error.message.slice(9) : null; return NextResponse.json({ error: m ?? "Could not start the payment." }, { status: m ? 422 : 500 }); }
  const { data: plan } = await admin.from("subscription_plans").select("name").eq("id", plan_id).single();
  const meta = (user.user_metadata ?? {}) as { full_name?: string; name?: string };
  const name = (meta.full_name || meta.name || user.email.split("@")[0]).slice(0, 80);
  const r = await flwInitCheckout({
    tx_ref: txRef, amount: Number(amountKobo) / 100, currency: "NGN", redirect_url: `${platformOrigin(req)}/api/flutterwave/return/subscription`,
    customer: { email: user.email, name },
    payment_options: PAYMENT_OPTIONS,
    customizations: { title: "MyCorner", description: `${plan?.name ?? "Subscription"} (${interval === "monthly" ? "1 month" : "1 year"})` },
    meta: { purpose: "subscription", plan_id, interval },
  });
  if (!r.ok) { console.error(`[billing/checkout] Flutterwave init failed: mode=${flwMode()} plan=${plan_id} interval=${interval} http=${r.http} message=${JSON.stringify(r.message)}`); await admin.rpc("fail_subscription_payment", { p_ref: txRef, p_reason: "init_failed" }); return NextResponse.json({ error: "Could not start the payment. Please try again." }, { status: 502 }); }
  return NextResponse.json({ url: r.link });
}
