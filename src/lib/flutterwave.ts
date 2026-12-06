import crypto from "crypto";
import { adminClient } from "@/lib/supabase/admin";

/**
 * The ONLY Flutterwave integration in My Corner (Flutterwave v3, hosted Standard checkout). Server-side only: the secret key never reaches the browser.
 *   FLW_SECRET_KEY   server. FLWSECK_TEST-… (test) or FLWSECK-… (live).
 *   FLW_SECRET_HASH  server. The "secret hash" you set under Dashboard > Settings > Webhooks; Flutterwave echoes it in the `verif-hash` header.
 *   FLW_PUBLIC_KEY   not used by any server call here (hosted checkout needs only the secret key). Kept so it can be set if inline checkout is ever added.
 */
const API = "https://api.flutterwave.com/v3";
const secretKey = () => process.env.FLW_SECRET_KEY ?? "";

/**
 * Methods requested for every hosted checkout (comma + space separated, as the docs require). One list, one place.
 * Flutterwave honours this only when the dashboard preference that forces dashboard-chosen payment methods is switched OFF
 * (Settings > Business preferences: "Disable preferred payment methods" / "Enable Dashboard Payment Options"; the two doc pages word it differently).
 * Flutterwave also hides any method that does not apply to the currency or that the merchant account has not been enabled for.
 */
export const PAYMENT_OPTIONS = "card, ussd, banktransfer, account, internetbanking, nqr, enaira, opay";

/** off: no usable key. test: FLWSECK_TEST-… key. live: FLWSECK-… key. */
export function flwMode(): "off" | "test" | "live" {
  const k = secretKey();
  if (/^FLWSECK_TEST/.test(k)) return "test";
  if (/^FLWSECK-/.test(k)) return "live";
  return "off";
}
export const flwReady = () => flwMode() !== "off" && !!process.env.SUPABASE_SERVICE_ROLE_KEY;

/** Can this seller actually receive an online payment right now? Live money needs their own settlement subaccount; test mode does not. */
export async function sellerCanReceiveOnline(businessId: string): Promise<boolean> {
  const mode = flwMode(); if (mode === "off") return false; if (mode === "test") return true;
  const { data } = await adminClient().from("business_delivery_settings").select("flutterwave_subaccount_id").eq("user_id", businessId).maybeSingle();
  return !!data?.flutterwave_subaccount_id;
}

/** Short, safe text for a thrown error. Never includes request headers, so the secret key cannot appear in it. */
const errText = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message}` : String(e)).slice(0, 300);

/**
 * Server-log line for the payment flow. Callers pass ONLY references, ids, amounts, status words and database error codes/messages.
 * Never pass keys, headers, raw Flutterwave responses, card details or customer details (name, email, phone, address).
 */
export function flwLog(level: "info" | "error", event: string, fields: Record<string, unknown>) {
  console[level](`[flutterwave] ${event} ${JSON.stringify(fields)}`);
}

async function call(path: string, init?: RequestInit) {
  try {
    const res = await fetch(`${API}${path}`, { ...init, headers: { Authorization: `Bearer ${secretKey()}`, "Content-Type": "application/json" }, cache: "no-store", signal: AbortSignal.timeout(20000) });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok && json.status === "success", json, http: res.status, netError: undefined as string | undefined };
  } catch (e) { return { ok: false, json: {} as Record<string, unknown>, http: 0, netError: errText(e) }; }
}

/** POST /v3/payments. Returns Flutterwave's hosted checkout link (data.link) or a failure the caller can log. */
export async function flwInitCheckout(body: Record<string, unknown>): Promise<{ ok: true; link: string } | { ok: false; http: number; message: string }> {
  const r = await call("/payments", { method: "POST", body: JSON.stringify(body) });
  const link = (r.json as { data?: { link?: unknown } })?.data?.link;
  if (r.ok && typeof link === "string" && /^https:\/\//.test(link)) return { ok: true, link };
  return { ok: false, http: r.http, message: String((r.json as { message?: unknown })?.message ?? "no message").slice(0, 200) };
}

export type FlwTx = { id: number; tx_ref: string; flw_ref?: string; amount: number; currency: string; charged_amount?: number; app_fee?: number; status: string; processor_response?: string; payment_type?: string };
const toKobo = (n: unknown) => { const k = Math.round(Number(n) * 100); return Number.isFinite(k) ? k : -1; };
/** What we keep of a transaction. Deliberately no card details, customer details or IP address. */
const slim = (d: FlwTx) => ({ id: d.id, tx_ref: d.tx_ref, flw_ref: d.flw_ref ?? null, amount: d.amount, currency: d.currency, status: d.status, payment_type: d.payment_type ?? null, processor_response: d.processor_response ?? null, app_fee: d.app_fee ?? 0 });

/**
 * Only ever called when Flutterwave itself reports the transaction as failed. Never throws: a database problem here must not turn a verified
 * outcome into an exception. Rows that are already paid are never touched.
 */
async function markFailed(kind: "order" | "sub", ref: string, reason?: string) {
  try {
    const admin = adminClient();
    if (kind === "sub") {
      const { error } = await admin.rpc("fail_subscription_payment", { p_ref: ref, p_reason: reason ?? "failed" });
      if (error) flwLog("error", "mark_failed_db_error", { step: "rpc fail_subscription_payment", txRef: ref, pgCode: error.code, pgMessage: String(error.message).slice(0, 300) });
      return;
    }
    const { data: recs, error: selErr } = await admin.from("payment_records").select("order_id").eq("provider_reference", ref).neq("status", "paid");
    if (selErr) { flwLog("error", "mark_failed_db_error", { step: "select payment_records", txRef: ref, pgCode: selErr.code, pgMessage: String(selErr.message).slice(0, 300) }); return; }
    if (!recs?.length) return;
    const pr = await admin.from("payment_records").update({ status: "failed" }).eq("provider_reference", ref).neq("status", "paid");
    if (pr.error) flwLog("error", "mark_failed_db_error", { step: "update payment_records", txRef: ref, pgCode: pr.error.code, pgMessage: String(pr.error.message).slice(0, 300) });
    const od = await admin.from("orders").update({ payment_status: "failed" }).in("id", recs.map((r) => r.order_id)).neq("payment_status", "paid");
    if (od.error) flwLog("error", "mark_failed_db_error", { step: "update orders", txRef: ref, pgCode: od.error.code, pgMessage: String(od.error.message).slice(0, 300) });
  } catch (e) { flwLog("error", "mark_failed_threw", { txRef: ref, error: errText(e) }); }
}

/**
 * The one way a payment ever becomes "paid". NEVER trusts the browser or the webhook body:
 *   1. asks Flutterwave for the transaction (by transaction id, or by our tx_ref when the id is unknown),
 *   2. checks the reference is the one we expected,
 *   3. hands status, amount and currency to the database, which checks them against what we stored BEFORE redirecting the customer,
 *      and settles exactly once (idempotent; safe against the redirect, the webhook and page refreshes all arriving together).
 * Returns: paid | already_paid | duplicate | failed | pending | amount_mismatch | unknown_reference | order_cancelled | not_online_order | ref_mismatch | verify_failed | error
 * "error" and "verify_failed" mean "we could not find out", never "the payment failed": callers must treat them as retryable and must not tell the customer to pay again.
 * Every outcome other than a clean one is written to the server log (see flwLog) with the reference, the verification result and the database error code and message.
 */
export async function flwSettle(o: { id?: string | number; txRef?: string; eventId: string }): Promise<string> {
  const ctx = { txId: o.id != null ? String(o.id) : null, txRef: o.txRef ?? null, eventId: o.eventId };
  try { return await settleVerified(o, ctx); }
  catch (e) { flwLog("error", "settle_threw", { ...ctx, error: errText(e) }); return "error"; }
}

async function settleVerified(o: { id?: string | number; txRef?: string; eventId: string }, ctx: { txId: string | null; txRef: string | null; eventId: string }): Promise<string> {
  const v = o.id != null ? await call(`/transactions/${encodeURIComponent(String(o.id))}/verify`)
    : o.txRef ? await call(`/transactions/verify_by_reference?tx_ref=${encodeURIComponent(o.txRef)}`) : null;
  if (!v) { flwLog("error", "verify_failed", { ...ctx, reason: "no transaction id or reference to verify" }); return "verify_failed"; }
  // By reference, "no transaction found" just means the customer has not paid yet.
  if (!v.ok) {
    if (o.id == null && (v.http === 400 || v.http === 404)) return "pending";
    flwLog("error", "verify_failed", { ...ctx, http: v.http, flwMessage: String((v.json as { message?: unknown })?.message ?? "").slice(0, 200), netError: v.netError });
    return "verify_failed";
  }
  const d = (v.json as { data?: FlwTx }).data;
  if (!d || typeof d.tx_ref !== "string") { flwLog("error", "verify_failed", { ...ctx, http: v.http, reason: "response had no transaction data" }); return "verify_failed"; }
  const status = String(d.status ?? "").toLowerCase();
  const verification = { id: d.id, txRef: d.tx_ref, status, amountKobo: toKobo(d.amount), currency: d.currency, feeKobo: toKobo(d.app_fee ?? 0) };
  if (o.txRef && d.tx_ref !== o.txRef) { flwLog("error", "ref_mismatch", { ...ctx, verification }); return "ref_mismatch"; }
  const kind = d.tx_ref.startsWith("MCSUB-") ? "sub" : d.tx_ref.startsWith("MCFW-") ? "order" : null;
  if (!kind) { flwLog("error", "unknown_reference", { ...ctx, verification }); return "unknown_reference"; }
  if (status === "failed") { await markFailed(kind, d.tx_ref, d.processor_response); flwLog("info", "flutterwave_reports_failed", { ...ctx, verification }); return "failed"; }
  if (status !== "successful") { flwLog("info", "not_successful_yet", { ...ctx, verification }); return "pending"; }
  // A verified-successful payment from here on: whatever goes wrong below is OUR problem, never a reason to show the customer a failed payment.
  const args = { p_amount_kobo: toKobo(d.amount), p_currency: String(d.currency ?? ""), p_event_id: o.eventId, p_payload: slim(d), p_fee_kobo: Math.max(0, toKobo(d.app_fee ?? 0)) };
  const rpc = kind === "sub" ? "settle_flw_subscription" : "settle_flutterwave";
  const admin = adminClient();
  const { data, error } = kind === "sub"
    ? await admin.rpc(rpc, { p_ref: d.tx_ref, ...args })
    : await admin.rpc(rpc, { p_ref: d.tx_ref, ...args, p_live: flwMode() === "live" });
  if (error) {
    // 42883 / PGRST202: the function is not in the database (migration 021 not applied, or the API schema cache is stale).
    const missing = error.code === "42883" || error.code === "PGRST202";
    flwLog("error", "settlement_rpc_failed", { ...ctx, rpc, pgCode: error.code, pgMessage: String(error.message).slice(0, 300), pgHint: error.hint ? String(error.hint).slice(0, 200) : undefined, likelyCause: missing ? "settlement function missing: apply migration 021 / reload the API schema" : undefined, verification });
    return "error";
  }
  const result = typeof data === "string" ? data : null;
  if (result === null) { flwLog("error", "settlement_rpc_unexpected_result", { ...ctx, rpc, resultType: typeof data, verification }); return "error"; }
  if (result === "paid" || result === "already_paid" || result === "duplicate") flwLog("info", "settled", { ...ctx, rpc, result, verification });
  else flwLog("error", "settlement_refused", { ...ctx, rpc, result, verification });
  return result;
}

/** Webhook authenticity: Flutterwave sends the secret hash you configured in the `verif-hash` header. A request without a match is not from Flutterwave. */
export function validHash(header: string | null) {
  const s = process.env.FLW_SECRET_HASH ?? "";
  if (!s || !header) return false;
  const a = Buffer.from(header), b = Buffer.from(s);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Nigerian banks (GET /v3/banks/NG). */
export async function flwBanks(): Promise<{ name: string; code: string }[]> {
  const r = await call("/banks/NG");
  if (!r.ok || !Array.isArray((r.json as { data?: unknown }).data)) return [];
  return ((r.json as { data: { name?: unknown; code?: unknown }[] }).data).filter((b) => typeof b?.name === "string" && typeof b?.code === "string").map((b) => ({ name: String(b.name), code: String(b.code) })).sort((a, b) => a.name.localeCompare(b.name));
}
/** Asks the bank (via Flutterwave) whose account this is (POST /v3/accounts/resolve). */
export const flwResolveAccount = (accountNumber: string, bankCode: string) => call("/accounts/resolve", { method: "POST", body: JSON.stringify({ account_number: accountNumber, account_bank: bankCode }) });
/**
 * Creates a seller's settlement subaccount (POST /v3/subaccounts). The default split is a FLAT 0 for My Corner, so no hidden default cut is ever taken:
 * My Corner's commission is sent per order as an explicit flat transaction_charge. The subaccount id to use at checkout is data.subaccount_id (RS_…).
 */
export const flwCreateSubaccount = (b: { bankCode: string; accountNumber: string; businessName: string; businessMobile: string; businessEmail: string }) =>
  call("/subaccounts", { method: "POST", body: JSON.stringify({ account_bank: b.bankCode, account_number: b.accountNumber, business_name: b.businessName, business_mobile: b.businessMobile, business_email: b.businessEmail, country: "NG", split_type: "flat", split_value: 0 }) });

/**
 * Finds an existing collection subaccount for a bank account (GET /v3/subaccounts?account_bank=&account_number=).
 * Used only to recover when Flutterwave answers "a subaccount with the account number and bank already exists" to a create call.
 * Returns the RS_… id, or "" when none matches exactly.
 */
export async function flwFindSubaccount(accountNumber: string, bankCode: string): Promise<string> {
  const r = await call(`/subaccounts?account_bank=${encodeURIComponent(bankCode)}&account_number=${encodeURIComponent(accountNumber)}`);
  const list = (r.json as { data?: unknown }).data;
  if (!r.ok || !Array.isArray(list)) return "";
  const hit = (list as { account_number?: unknown; account_bank?: unknown; subaccount_id?: unknown }[]).find((d) => String(d?.account_number) === accountNumber && String(d?.account_bank) === bankCode && /^RS_[A-Za-z0-9]+$/.test(String(d?.subaccount_id ?? "")));
  return hit ? String(hit.subaccount_id) : "";
}
