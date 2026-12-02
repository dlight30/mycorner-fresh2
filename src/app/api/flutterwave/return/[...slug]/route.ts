import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/admin";
import { flwReady, flwSettle } from "@/lib/flutterwave";
import { platformOrigin, requestOrigin } from "@/lib/origin";

/**
 * Where Flutterwave sends the customer after checkout (the redirect_url): /api/flutterwave/return/order/<ref>[/<token>] or /api/flutterwave/return/subscription.
 * The query string (status, tx_ref, transaction_id) is NOT proof of payment. It only tells us which transaction to verify with Flutterwave.
 * Only the verified outcome decides what the customer sees. Order ref and token are matched against strict patterns before being used in the redirect.
 */
export async function GET(req: Request, { params }: { params: { slug: string[] } }) {
  const [kind, ref, token] = params.slug ?? [];
  const q = new URL(req.url).searchParams;
  const id = q.get("transaction_id"); const txRef = q.get("tx_ref");
  let result = "pending";
  if (flwReady()) {
    if (id && /^\d{1,20}$/.test(id)) result = await flwSettle({ id, txRef: txRef && /^MC(FW|SUB)-[\w-]{4,80}$/.test(txRef) ? txRef : undefined, eventId: `verify:${id}:${Date.now()}` });
    else if (txRef && /^MC(FW|SUB)-[\w-]{4,80}$/.test(txRef)) result = await flwSettle({ txRef, eventId: `verify:${txRef}:${Date.now()}` });
    else if (q.get("status") === "cancelled") result = "abandoned";
  }
  if (kind === "order" && ref && /^MC-[A-Z0-9]{10}$/.test(ref)) {
    const t = token && /^[0-9a-f]{64}$/.test(token) ? `?t=${token}` : "";
    return NextResponse.redirect(new URL(`/order/${ref}${t}`, requestOrigin(req)), 303);
  }
  if (kind === "subscription") {
    let k = "";
    if (txRef && /^MCSUB-[0-9a-fA-F-]{36}$/.test(txRef)) {
      const { data } = await adminClient().from("subscription_payments").select("subscription_plans(kind)").eq("reference", txRef).maybeSingle();
      const pl = (data as { subscription_plans: { kind: string } | null } | null)?.subscription_plans;
      if (pl?.kind === "portfolio" || pl?.kind === "business") k = `&kind=${pl.kind}`;
    }
    return NextResponse.redirect(new URL(`/hq/billing?result=${encodeURIComponent(result)}${k}`, platformOrigin(req)), 303);
  }
  return NextResponse.redirect(new URL("/", requestOrigin(req)), 303);
}
