import { post, toNaira } from "./client";
/** Flutterwave refund: POST /v3/transactions/:id/refund. Minimum NGN 100. Refunds take working days and finish via webhook. */
export async function refundTransaction(flwTxId: number, amountKobo: number, comment?: string) {
  const r = await post(`/transactions/${flwTxId}/refund`, { amount: toNaira(amountKobo), ...(comment ? { comments: comment.slice(0, 200) } : {}) });
  return { ok: r.ok, flwRefundId: Number(r.json?.data?.id) || null, status: String(r.json?.data?.status ?? ""), message: typeof r.json?.message === "string" ? r.json.message.slice(0, 200) : "" };
}
