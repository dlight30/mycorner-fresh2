import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { flwReady, flwMode } from "@/lib/flutterwave/config";
import { verifyByRef } from "@/lib/flutterwave/verify";
import { settleOrder } from "@/lib/flutterwave/settle";
import { type ChargeView } from "@/lib/bank-pay";

export const fail = (error: string, status: number) => Response.json({ error }, { status });
/** A pending Mono charge older than this may be replaced by a new one. (Flutterwave documents no expiry for the Mono page; this is our own conservative limit.) */
export const MONO_RESTART_AFTER_MS = 30 * 60 * 1000;

/** The order the customer proves they own (reference + private token or phone), and that may be paid online. */
export async function payableOrder(ref: unknown, secret: unknown) {
  if (typeof ref !== "string" || typeof secret !== "string") return { err: fail("Invalid request.", 400) } as const;
  if (!flwReady()) return { err: fail("Online payment is not available right now.", 503) } as const;
  const { data: o } = await createClient().rpc("get_order", { p_ref: ref, p_secret: secret });
  if (!o) return { err: fail("Order not found.", 404) } as const;
  if (o.payment_method !== "flutterwave" || o.status === "cancelled") return { err: fail("This order cannot be paid online.", 409) } as const;
  if (o.currency !== "NGN" || !o.customer_email) return { err: fail("Online payment needs an NGN order and an email address.", 422) } as const;
  const admin = adminClient();
  const { data: row } = await admin.from("orders").select("id, business_id").eq("ref", o.ref).single();
  const { data: rec } = await admin.from("payment_records").select("status, provider_reference, charge_channel, provider_payload, updated_at").eq("order_id", row!.id).maybeSingle();
  return { o, admin, orderId: row!.id as string, businessId: row!.business_id as string, rec } as const;
}

/** Is this order settled in OUR database? The only thing "success" is ever based on. */
export async function isPaid(orderId: string) {
  const { data } = await adminClient().from("payment_records").select("status").eq("order_id", orderId).maybeSingle();
  return data?.status === "paid";
}

/**
 * Where is the Mono charge behind this reference? Flutterwave is asked; a success triggers the idempotent settlement and the customer only sees
 * success once OUR database says paid. "Flutterwave has no record yet" is pending (the customer may not have authorised), never paid.
 */
export async function monoState(orderId: string, reference: string, redirect?: string | null): Promise<ChargeView> {
  if (await isPaid(orderId)) return { stage: "success" };
  const v = await verifyByRef(reference);
  if (!v.ok) return { stage: "unknown", message: "We could not confirm your payment yet. Please wait a moment." };
  if (v.found && v.txRef === reference) {
    if (v.status === "successful") {
      const r = await settleOrder(v);
      if (await isPaid(orderId)) return { stage: "success" };
      if (r === "amount_mismatch") return { stage: "failed", message: "The amount received did not match your order, so it was not accepted. Contact the business." };
      if (r === "order_cancelled") return { stage: "failed", message: "This order was cancelled." };
      return { stage: "pending", message: "Waiting for your bank to confirm." };
    }
    if (v.status === "failed") { await settleOrder(v); return { stage: "failed", message: "Your bank did not complete this payment." }; }
  }
  const url = typeof redirect === "string" && /^https:\/\//.test(redirect) ? redirect : undefined;
  return url ? { stage: "open_url", url, message: "Continue to your bank to authorise the payment." } : { stage: "pending", message: "Waiting for your bank to confirm." };
}

export { flwMode };
