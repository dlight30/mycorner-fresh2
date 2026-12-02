import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { flwLog, flwReady, flwSettle } from "@/lib/flutterwave";
export async function POST(req: Request) {
  const { ref, secret } = await req.json().catch(() => ({}));
  if (typeof ref !== "string" || typeof secret !== "string") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const sb = createClient();
  let { data } = await sb.rpc("get_order", { p_ref: ref, p_secret: secret });
  if (!data) return NextResponse.json({ error: "We could not find an order with those details." }, { status: 404 });
  if (data.payment_method === "flutterwave" && ["awaiting_payment", "failed"].includes(data.payment_status) && data.status !== "cancelled" && flwReady()) {
    // The customer may already have paid. Ask Flutterwave (never the browser) and let the database settle it once. Whatever happens here is for the server log only;
    // the customer always gets the order as it now stands, and is never told to pay again because of a problem on our side.
    try {
      const admin = adminClient();
      const { data: o, error: oErr } = await admin.from("orders").select("id").eq("ref", data.ref).single();
      if (oErr || !o) flwLog("error", "lookup_order_row_missing", { orderRef: data.ref, pgCode: oErr?.code, pgMessage: oErr ? String(oErr.message).slice(0, 300) : "no row" });
      else {
        // Latest reference that was actually saved for this order (never fails on more than one payment row, and ignores rows with no reference yet).
        const { data: prs, error: prErr } = await admin.from("payment_records").select("provider_reference").eq("order_id", o.id).not("provider_reference", "is", null).order("updated_at", { ascending: false }).limit(1);
        const txRef = prs?.[0]?.provider_reference as string | undefined;
        if (prErr) flwLog("error", "lookup_payment_record_error", { orderRef: data.ref, pgCode: prErr.code, pgMessage: String(prErr.message).slice(0, 300) });
        else if (!txRef) flwLog("info", "lookup_no_flutterwave_reference", { orderRef: data.ref, paymentStatus: data.payment_status });
        else {
          const result = await flwSettle({ txRef, eventId: `verify:${txRef}:${Date.now()}` });
          if (result !== "pending" && result !== "paid" && result !== "already_paid") flwLog("error", "lookup_settlement_not_completed", { orderRef: data.ref, txRef, result });
          data = (await sb.rpc("get_order", { p_ref: ref, p_secret: secret })).data ?? data;
        }
      }
    } catch (e) { flwLog("error", "lookup_retry_threw", { orderRef: data.ref, error: e instanceof Error ? `${e.name}: ${e.message}`.slice(0, 300) : String(e).slice(0, 300) }); }
  }
  return NextResponse.json(data);
}
