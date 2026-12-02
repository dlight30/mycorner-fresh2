import { post } from "./client";
import { toNaira } from "./client";
import { joinOptions } from "./payment-options";

export type SplitSubaccount = { id: string; transaction_charge_type: "flat"; transaction_charge: number };

/**
 * Seller split: MyCorner's commission is a FLAT amount (naira) taken per transaction; the subaccount (seller) receives the rest minus Flutterwave's fee.
 * We always send transaction_charge_type + transaction_charge explicitly and never rely on the subaccount's stored default.
 */
export function splitFor(subaccountId: string, commissionKobo: number): SplitSubaccount[] {
  return [{ id: subaccountId, transaction_charge_type: "flat", transaction_charge: toNaira(Math.max(0, Math.round(commissionKobo))) }];
}

export type InitArgs = {
  txRef: string; amountKobo: number; email: string; name?: string; phone?: string; redirectUrl: string;
  options: readonly string[]; meta: Record<string, string>; title: string; description?: string;
  paymentPlan?: number; subaccounts?: SplitSubaccount[];
};
/** Hosted Flutterwave Standard checkout (POST /v3/payments). Returns the hosted link; the customer pays on Flutterwave's page. */
export async function initCheckout(a: InitArgs) {
  const body: Record<string, unknown> = {
    tx_ref: a.txRef, amount: toNaira(a.amountKobo), currency: "NGN", redirect_url: a.redirectUrl, payment_options: joinOptions(a.options),
    customer: { email: a.email, ...(a.name ? { name: a.name } : {}), ...(a.phone ? { phonenumber: a.phone } : {}) },
    customizations: { title: a.title, ...(a.description ? { description: a.description } : {}) }, meta: a.meta,
  };
  if (a.paymentPlan) body.payment_plan = a.paymentPlan;
  if (a.subaccounts?.length) body.subaccounts = a.subaccounts;
  const r = await post("/payments", body);
  const link = r.json?.data?.link;
  return { ok: r.ok && typeof link === "string" && /^https:\/\//.test(link), link: link as string | undefined, http: r.http };
}
