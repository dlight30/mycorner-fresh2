import { post, toNaira, clip } from "./client";

/** Pay with Bank (Nigeria): POST /v3/charges?type=mono. The customer is sent to Mono's own bank-authorisation page, where THEY pick their bank. We never list banks. */
export async function monoCharge(a: { txRef: string; amountKobo: number; email: string; name?: string; phone?: string }) {
  const r = await post("/charges?type=mono", { tx_ref: a.txRef, amount: toNaira(a.amountKobo), currency: "NGN", email: a.email, ...(a.name ? { fullname: a.name } : {}), ...(a.phone ? { phone_number: a.phone } : {}) });
  const url = r.json?.data?.meta?.authorization?.redirect;
  return { ok: r.ok, url: typeof url === "string" && /^https:\/\//.test(url) ? (url as string) : undefined, message: clip(r.json?.message, ""), status: String(r.json?.data?.status ?? "").toLowerCase() };
}
