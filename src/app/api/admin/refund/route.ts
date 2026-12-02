import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { flwReady } from "@/lib/flutterwave/config";
import { refundTransaction } from "@/lib/flutterwave/refunds";

/** Admin-only refund of ONE Flutterwave payment (order or subscription). Amount is capped at the verified payment and at what is not already being refunded. */
export async function POST(req: Request) {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { data: isAdmin } = await sb.rpc("is_admin");
  if (isAdmin !== true) return NextResponse.json({ error: "Admins only." }, { status: 403 });
  if (!flwReady()) return NextResponse.json({ error: "Flutterwave is not configured." }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  const kind = b.kind === "order" || b.kind === "subscription" ? b.kind : null; const id = String(b.id ?? "");
  const amountKobo = Math.round(Number(b.amount_naira) * 100); const reason = typeof b.reason === "string" ? b.reason.slice(0, 200) : null;
  if (!kind || !/^[0-9a-f-]{36}$/i.test(id) || !Number.isFinite(amountKobo) || amountKobo < 10000) return NextResponse.json({ error: "Enter a valid amount (minimum ₦100)." }, { status: 400 });
  const admin = adminClient();
  let txId: number | null = null; let paidKobo = 0; let orderId: string | null = null; let spId: string | null = null;
  if (kind === "order") {
    const { data: r } = await admin.from("payment_records").select("order_id, status, provider, flw_transaction_id, amount").eq("order_id", id).maybeSingle();
    if (!r || r.status !== "paid" || r.provider !== "flutterwave" || !r.flw_transaction_id) return NextResponse.json({ error: "Only a paid Flutterwave order payment can be refunded here." }, { status: 409 });
    txId = Number(r.flw_transaction_id); paidKobo = Math.round(Number(r.amount) * 100); orderId = r.order_id;
  } else {
    const { data: r } = await admin.from("subscription_payments").select("id, status, provider, flw_transaction_id, amount_kobo").eq("id", id).maybeSingle();
    if (!r || r.status !== "success" || r.provider !== "flutterwave" || !r.flw_transaction_id) return NextResponse.json({ error: "Only a successful Flutterwave subscription payment can be refunded here." }, { status: 409 });
    txId = Number(r.flw_transaction_id); paidKobo = Number(r.amount_kobo); spId = r.id;
  }
  const { data: prior } = await admin.from("payment_refunds").select("amount_kobo").eq("flw_transaction_id", txId).neq("status", "failed");
  const already = (prior ?? []).reduce((n, x) => n + Number(x.amount_kobo), 0);
  if (already + amountKobo > paidKobo) return NextResponse.json({ error: "That would refund more than was paid." }, { status: 422 });
  const f = await refundTransaction(txId!, amountKobo, reason ?? undefined);
  if (!f.ok) return NextResponse.json({ error: f.message || "Flutterwave could not start that refund." }, { status: 502 });
  await admin.from("payment_refunds").insert({ kind, order_id: orderId, subscription_payment_id: spId, flw_transaction_id: txId, flw_refund_id: f.flwRefundId, amount_kobo: amountKobo, reason, requested_by: user.id });
  return NextResponse.json({ ok: true });
}
