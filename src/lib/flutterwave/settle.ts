import { adminClient } from "@/lib/supabase/admin";
import { flwMode, REF_ORDER, REF_SUBSCRIPTION } from "./config";
import type { Verified } from "./verify";

/** What we store of a verified transaction: no card details, no customer contact data beyond what the order already holds. */
const safe = (v: Verified) => ({ id: v.id, tx_ref: v.txRef, flw_ref: v.raw?.flw_ref ?? null, amount: v.raw?.amount ?? null, currency: v.currency, status: v.status, payment_type: v.paymentType, processor_response: v.raw?.processor_response ?? null, created_at: v.raw?.created_at ?? null });
/** One event id per transaction + status, so a webhook and a browser-triggered verification of the same payment can never both be applied. */
export const eventId = (v: Verified) => `flw:${v.id}:${v.status}`;

/** Results that mean "Flutterwave has not finished": the webhook answers non-200 so Flutterwave retries (3 times, 30 minutes apart). */
export const RETRYABLE = new Set(["error", "verify_failed", "pending", "new", "processing", "queued", ""]);

/** ORDER payment, from a transaction we ourselves just verified with Flutterwave. Amount, currency and reference come from the verification, not from the caller. */
export async function settleOrder(v: Verified): Promise<string> {
  const admin = adminClient();
  if (v.status === "failed") { await admin.rpc("fail_flutterwave_attempt", { p_ref: v.txRef }); return "failed"; }
  if (v.status !== "successful") return v.status || "pending";
  const { data, error } = await admin.rpc("settle_flutterwave_order", { p_ref: v.txRef, p_tx_id: v.id, p_amount_kobo: v.amountKobo, p_currency: v.currency, p_event_id: eventId(v), p_payload: safe(v), p_fee_kobo: v.feeKobo, p_live: flwMode() === "live" });
  return error ? "error" : (data as string);
}
/** FIRST payment of a subscription (our MCSUB- reference). */
export async function settleSubscription(v: Verified): Promise<string> {
  const admin = adminClient();
  if (v.status === "failed") { await admin.rpc("fail_subscription_payment", { p_ref: v.txRef, p_reason: String(v.raw?.processor_response ?? "failed").slice(0, 120) }); return "failed"; }
  if (v.status !== "successful") return v.status || "pending";
  const { data, error } = await admin.rpc("settle_flutterwave_subscription", { p_ref: v.txRef, p_tx_id: v.id, p_amount_kobo: v.amountKobo, p_currency: v.currency, p_event_id: eventId(v), p_payload: {}, p_fee_kobo: v.feeKobo, p_email: v.email });
  return error ? "error" : (data as string);
}
/** A charge Flutterwave created itself for an existing payment plan (no reference of ours). Matched by verified email + exact plan price; see settle_flutterwave_renewal. */
export async function settleRenewal(v: Verified): Promise<string> {
  const admin = adminClient();
  if (!v.email) return "unknown_customer";
  if (v.status === "failed") { await admin.rpc("mark_flutterwave_past_due", { p_email: v.email, p_amount_kobo: v.amountKobo }); return "failed"; }
  if (v.status !== "successful") return v.status || "pending";
  const { data, error } = await admin.rpc("settle_flutterwave_renewal", { p_email: v.email, p_tx_id: v.id, p_ref: `FLWR-${v.id}`, p_amount_kobo: v.amountKobo, p_currency: v.currency, p_event_id: eventId(v), p_fee_kobo: v.feeKobo });
  return error ? "error" : (data as string);
}
/** Route a verified transaction by the reference prefix WE gave it. Only card payments can be plan renewals. */
export async function settleVerified(v: Verified): Promise<{ kind: "order" | "subscription" | "renewal" | "ignored"; result: string }> {
  if (v.txRef.startsWith(REF_ORDER)) return { kind: "order", result: await settleOrder(v) };
  if (v.txRef.startsWith(REF_SUBSCRIPTION)) return { kind: "subscription", result: await settleSubscription(v) };
  if (v.paymentType === "card") return { kind: "renewal", result: await settleRenewal(v) };
  return { kind: "ignored", result: "ignored" };
}
