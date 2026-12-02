import { NextResponse } from "next/server";
import { fail, isPaid, monoState, payableOrder, MONO_RESTART_AFTER_MS } from "@/lib/bank-charge";
import { monoProblem } from "@/lib/bank-pay";
import { capabilities } from "@/lib/flutterwave/capabilities";
import { REF_ORDER } from "@/lib/flutterwave/config";
import { monoCharge } from "@/lib/flutterwave/bank";

/**
 * Pay with Bank (Mono) for ONE order. Available only where capabilities() says so: Mono documents no split parameter, so live seller orders are refused here
 * (the money would otherwise land in the platform account). Starting is atomic (claim_mono_charge): one order can never be debited by two parallel starts.
 */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const p = await payableOrder(b?.ref, b?.secret); if ("err" in p) return p.err;
  const { o, admin, orderId, businessId, rec } = p;
  const { data: st } = await admin.from("business_delivery_settings").select("allow_online, flw_subaccount_id").eq("user_id", businessId).single();
  if (!st?.allow_online) return fail("This business has turned off online payment.", 409);
  if (!capabilities(!!st.flw_subaccount_id).mono) return fail("Pay with bank is not available for this business yet. Please choose another payment method.", 409);
  const problem = monoProblem(Number(o.total)); if (problem) return fail(problem, 422);

  if (rec?.status === "paid") return NextResponse.json({ stage: "success" });
  // An earlier Mono charge exists: ask Flutterwave where it is. Never start a second debit while the first could still complete.
  if (rec?.charge_channel === "bank" && rec.provider_reference) {
    const redirect = (rec.provider_payload as { mono_redirect?: string } | null)?.mono_redirect ?? null;
    const view = await monoState(orderId, rec.provider_reference, redirect);
    if (view.stage === "success") return NextResponse.json(view);
    const old = Date.now() - new Date(String(rec.updated_at)).getTime() > MONO_RESTART_AFTER_MS;
    if ((view.stage === "pending" || view.stage === "open_url" || view.stage === "unknown") && !old) return NextResponse.json({ ...view, resumed: true });
  }
  const reference = `${REF_ORDER}${o.ref}-${crypto.randomUUID().slice(0, 8)}`;
  const { data: claim } = await admin.rpc("claim_mono_charge", { p_order: orderId, p_expected_ref: rec?.provider_reference ?? null, p_new_ref: reference });
  if (claim === "already_paid") return NextResponse.json({ stage: "success" });
  if (claim === "conflict") return fail("A payment for this order is already being started. Wait a moment and check again.", 409);
  if (claim !== "claimed") return fail("This order cannot be paid online.", 409);

  const r = await monoCharge({ txRef: reference, amountKobo: Math.round(Number(o.total) * 100), email: o.customer_email, name: o.customer_name, phone: o.customer_phone });
  if (!r.ok || !r.url) { await admin.rpc("fail_flutterwave_attempt", { p_ref: reference }); return NextResponse.json({ stage: "failed", message: r.message || "We could not start this bank payment. Please try again." }); }
  await admin.rpc("save_mono_redirect", { p_ref: reference, p_url: r.url });
  return NextResponse.json({ stage: "open_url", url: r.url, message: "Continue to your bank to authorise the payment." });
}
