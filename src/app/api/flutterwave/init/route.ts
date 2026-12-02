import { NextResponse } from "next/server";
import { requestOrigin } from "@/lib/origin";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { PAYMENT_OPTIONS, flwInitCheckout, flwLog, flwMode, flwReady, flwSettle } from "@/lib/flutterwave";

/** Start Flutterwave hosted checkout for one business order. The amount, customer and seller come from OUR database, never from the browser. */
export async function POST(req: Request) {
  const { ref, secret } = await req.json().catch(() => ({}));
  if (typeof ref !== "string" || typeof secret !== "string") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  if (!flwReady()) return NextResponse.json({ error: "Online payment is not available right now." }, { status: 503 });
  const { data: o } = await createClient().rpc("get_order", { p_ref: ref, p_secret: secret });
  if (!o) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (o.payment_method !== "flutterwave" || o.payment_status === "paid" || o.status === "cancelled") return NextResponse.json({ error: "This order cannot be paid online." }, { status: 409 });
  if (o.currency !== "NGN" || !o.customer_email) return NextResponse.json({ error: "Online payment needs an NGN order and an email address." }, { status: 422 });
  const admin = adminClient();
  const { data: row } = await admin.from("orders").select("id, business_id, customer_phone").eq("ref", o.ref).single();
  const { data: st } = await admin.from("business_delivery_settings").select("allow_online, flutterwave_subaccount_id").eq("user_id", row!.business_id).single();
  if (!st?.allow_online) return NextResponse.json({ error: "This business has turned off online payment." }, { status: 409 });
  const sub = st.flutterwave_subaccount_id as string | null;
  // Live mode only runs with the seller's own subaccount, so seller money never sits in the platform account.
  if (flwMode() === "live" && !sub) return NextResponse.json({ error: "Online payment is not set up for this business yet." }, { status: 409 });

  // The customer may already have paid on an earlier link. Ask Flutterwave about the reference we stored BEFORE opening a new payment session;
  // only a clear "not paid" (pending / failed) lets a new session start. If we cannot tell, we do not ask them to pay again.
  const { data: prev, error: prevErr } = await admin.from("payment_records").select("provider_reference, status").eq("order_id", row!.id).maybeSingle();
  if (prevErr) { flwLog("error", "init_precheck_db_error", { orderRef: o.ref, pgCode: prevErr.code, pgMessage: String(prevErr.message).slice(0, 300) }); return NextResponse.json({ error: "We could not check this order's payment status just now. Please wait a moment and try again. Do not pay again until this order shows Paid or Awaiting payment." }, { status: 503 }); }
  if (prev?.provider_reference && prev.status !== "paid") {
    const earlier = await flwSettle({ txRef: prev.provider_reference, eventId: `init-precheck:${prev.provider_reference}:${Date.now()}` });
    if (earlier === "paid" || earlier === "already_paid") return NextResponse.json({ error: "This order has already been paid. Refresh the page to see it." }, { status: 409 });
    if (earlier !== "pending" && earlier !== "failed") {
      flwLog("error", "init_blocked_unconfirmed_earlier_payment", { orderRef: o.ref, txRef: prev.provider_reference, result: earlier });
      return NextResponse.json({ error: "We are still confirming an earlier payment for this order. You have not been asked to pay twice. Please wait a few minutes, refresh this page, or contact the business." }, { status: 409 });
    }
  }

  const { data: bps } = await admin.rpc("plan_commission_bps", { uid: row!.business_id });
  const amountKobo = Math.round(Number(o.total) * 100);
  const commissionKobo = sub ? Math.round((amountKobo * ((bps as number) ?? 0)) / 10000) : 0;
  const txRef = `MCFW-${o.ref}-${crypto.randomUUID().slice(0, 8)}`;
  const base = requestOrigin(req);
  // Flutterwave appends status, tx_ref and transaction_id to this URL, so it carries no query string of its own. The private order token (when there is one) rides in the path.
  const back = `${base}/api/flutterwave/return/order/${encodeURIComponent(o.ref)}${secret.length > 40 && /^[0-9a-f]{64}$/.test(secret) ? `/${secret}` : ""}`;

  const r = await flwInitCheckout({
    tx_ref: txRef, amount: amountKobo / 100, currency: "NGN", redirect_url: back,
    customer: { email: o.customer_email, name: o.customer_name, ...(row!.customer_phone ? { phonenumber: row!.customer_phone } : {}) },
    payment_options: PAYMENT_OPTIONS,
    customizations: { title: "MyCorner", description: `Order ${o.ref} from ${o.business?.name ?? "a MyCorner business"}` },
    meta: { order_ref: o.ref, purpose: "order" },
    // Split: the seller's subaccount receives the sale minus My Corner's flat commission (transaction_charge_type "flat" = platform keeps that amount).
    ...(sub ? { subaccounts: [{ id: sub, ...(commissionKobo > 0 ? { transaction_charge_type: "flat", transaction_charge: commissionKobo / 100 } : {}) }] } : {}),
  });
  if (!r.ok) { console.error(`[flutterwave/init] order checkout failed: mode=${flwMode()} http=${r.http} message=${JSON.stringify(r.message)}`); return NextResponse.json({ error: "Could not start the payment. Please try again." }, { status: 502 }); }

  // The reference MUST be saved before the customer is sent to Flutterwave. A payment we cannot match back to this order is never presented as started.
  const saved = await admin.from("payment_records").update({ provider_reference: txRef, status: "awaiting_payment" }).eq("order_id", row!.id).neq("status", "paid").select("id");
  if (saved.error || !saved.data?.length) {
    if (!saved.error) {
      // Nothing was updated: either the order was paid in the meantime, or it has no payment record.
      const { data: now } = await admin.from("payment_records").select("status").eq("order_id", row!.id).maybeSingle();
      if (now?.status === "paid") return NextResponse.json({ error: "This order has already been paid. Refresh the page to see it." }, { status: 409 });
    }
    flwLog("error", "init_reference_not_saved", { orderRef: o.ref, txRef, rowsUpdated: saved.data?.length ?? 0, pgCode: saved.error?.code, pgMessage: saved.error ? String(saved.error.message).slice(0, 300) : undefined });
    return NextResponse.json({ error: "We could not start your payment safely, and you have not been charged. Please try again in a moment." }, { status: 503 });
  }
  // The reference is saved, so settlement can find this payment whatever happens next; a failure to update the order's own label is logged, not fatal.
  const labelled = await admin.from("orders").update({ payment_status: "awaiting_payment" }).eq("id", row!.id).neq("payment_status", "paid");
  if (labelled.error) flwLog("error", "init_order_status_not_updated", { orderRef: o.ref, txRef, pgCode: labelled.error.code, pgMessage: String(labelled.error.message).slice(0, 300) });
  return NextResponse.json({ url: r.link });
}
