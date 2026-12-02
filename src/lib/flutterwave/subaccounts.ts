import { flwCall, post, put } from "./client";

/** Active Nigerian banks from Flutterwave (settlement banks for seller payout). Never hardcoded. */
export async function banksNG(): Promise<{ name: string; code: string }[]> {
  const r = await flwCall("/banks/NG");
  if (!r.ok) return [];
  return (Array.isArray(r.json?.data) ? r.json.data : []).filter((b: any) => b?.code && b?.name).map((b: any) => ({ name: String(b.name), code: String(b.code) }));
}
/** Asks the bank (via Flutterwave) whose account this is. Sandbox only resolves Flutterwave's test accounts. */
export async function resolveAccount(accountNumber: string, bankCode: string) {
  const r = await post("/accounts/resolve", { account_number: accountNumber, account_bank: bankCode });
  return { ok: r.ok, name: String(r.json?.data?.account_name ?? "").trim() };
}
/**
 * Seller settlement subaccount. split_type "flat" with value 0 is a deliberately neutral default (no hidden cut);
 * MyCorner's real commission is sent per transaction (see splitFor), never stored on the subaccount.
 */
export async function saveSubaccount(a: { businessName: string; bankCode: string; accountNumber: string; mobile: string; numericId?: number | null }) {
  const body = { account_bank: a.bankCode, account_number: a.accountNumber, business_name: a.businessName, business_mobile: a.mobile, country: "NG", split_type: "flat", split_value: 0 };
  const r = a.numericId ? await put(`/subaccounts/${a.numericId}`, body) : await post("/subaccounts", body);
  const d = r.json?.data;
  return { ok: r.ok, subaccountId: String(d?.subaccount_id ?? ""), numericId: Number(d?.id) || a.numericId || null, duplicate: /already exists/i.test(String(r.json?.message ?? "")) };
}
