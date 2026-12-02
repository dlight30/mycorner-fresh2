import { flwCall, toKobo } from "./client";

export type Verified = {
  ok: boolean; found: boolean; id: number; txRef: string; status: string; amountKobo: number; currency: string; feeKobo: number;
  email: string; paymentType: string; raw: any;
};
const none: Verified = { ok: false, found: false, id: 0, txRef: "", status: "", amountKobo: 0, currency: "", feeKobo: 0, email: "", paymentType: "", raw: null };
function shape(d: any): Verified {
  return { ok: true, found: true, id: Number(d.id), txRef: String(d.tx_ref ?? ""), status: String(d.status ?? "").toLowerCase(), amountKobo: toKobo(d.amount), currency: String(d.currency ?? "").toUpperCase(),
    feeKobo: toKobo(Number(d.app_fee ?? 0) + Number(d.merchant_fee ?? 0)), email: String(d.customer?.email ?? "").toLowerCase(), paymentType: String(d.payment_type ?? ""), raw: d };
}
/** Verify by Flutterwave transaction id (data.id from the webhook). The returned tx_ref/amount/currency/status are what we trust, never the webhook body. */
export async function verifyById(id: number | string): Promise<Verified> {
  const r = await flwCall(`/transactions/${encodeURIComponent(String(id))}/verify`);
  return r.ok && r.json?.data ? shape(r.json.data) : { ...none, ok: r.http === 400 || r.http === 404 };
}
/** Verify by OUR tx_ref. found:false with ok:true means Flutterwave has no such transaction (yet): treat as pending, never as paid. */
export async function verifyByRef(txRef: string): Promise<Verified> {
  const r = await flwCall(`/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`);
  if (r.ok && r.json?.data) return shape(r.json.data);
  return { ...none, ok: r.http === 400 || r.http === 404 };
}
