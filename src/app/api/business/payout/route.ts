import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { flwBanks, flwCreateSubaccount, flwFindSubaccount, flwLog, flwMode, flwResolveAccount } from "@/lib/flutterwave";
import { can } from "@/lib/plans";
import { getEntitlements } from "@/lib/plans-server";
import { hasExperience } from "@/lib/profile";

const err = (error: string, status: number) => NextResponse.json({ error }, { status });
/** Server-log helpers. Never log keys, account numbers, emails, names or phone numbers: emails and digit runs in Flutterwave messages are masked before they are written. */
const redact = (v: unknown) => String(v ?? "").replace(/\S+@\S+/g, "[email]").replace(/\d{6,}/g, "[n]").slice(0, 200);
type Up = { http: number; json: unknown; netError?: string };
/** What kind of failure a Flutterwave answer is. Drives both the log and the status/message the browser gets. */
const kindOf = (r: { http: number }) => r.http === 0 ? "network" : r.http >= 500 ? "flutterwave_server_error" : r.http === 401 || r.http === 403 ? "auth_or_permission" : r.http === 429 ? "rate_limited" : r.http === 400 || r.http === 422 ? "validation" : "unexpected";
const flwFail = (stage: string, userId: string, bankCode: string, r: Up, extra: Record<string, unknown> = {}) => {
  const j = (r.json ?? {}) as { status?: unknown; message?: unknown };
  flwLog("error", "payout_failed", { stage, kind: kindOf(r), userId, bankCode, http: r.http, flwStatus: redact(j.status), flwMessage: redact(j.message), netError: r.netError ? redact(r.netError) : undefined, ...extra });
};
const pgFail = (stage: string, userId: string, e: { code?: string; message?: string }) => flwLog("error", "payout_failed", { stage, kind: "database", userId, pgCode: e.code, pgMessage: redact(e.message) });
/** Browser-facing answer for a failed Flutterwave call: safe text, and a status that says what kind of failure it was. */
const flwError = (r: { http: number }, invalid: [string, number], fallback: [string, number]) => {
  switch (kindOf(r)) {
    case "network": return err("We could not reach Flutterwave. Please try again in a few minutes.", 504);
    case "flutterwave_server_error": return err("Flutterwave is having trouble right now. Please try again in a few minutes.", 502);
    case "auth_or_permission": return err("Payout setup is not available right now. Please contact My Corner support.", 503);
    case "rate_limited": return err("Flutterwave is busy right now. Please try again in a minute.", 503);
    case "validation": return err(invalid[0], invalid[1]);
    default: return err(fallback[0], fallback[1]);
  }
};
const EMAIL = /^\S+@\S+\.\S+$/;
const validEmail = (v: unknown) => { const e = String(v ?? "").trim(); return e.length <= 254 && EMAIL.test(e) ? e : ""; };
let banks: { at: number; list: { name: string; code: string }[] } | null = null;
const bankList = async () => { if (!banks || Date.now() - banks.at > 36e5 || !banks.list.length) banks = { at: Date.now(), list: await flwBanks() }; return banks.list; };
// Best-effort brake on account lookups (per server instance): stops a signed-in user using this as an account-name lookup tool.
const hits = new Map<string, number[]>();
const throttled = (id: string) => { const now = Date.now(), h = (hits.get(id) ?? []).filter((t) => now - t < 6e5); h.push(now); hits.set(id, h); return h.length > 20; };

/** Signed-in business owner on a plan with online payments, NGN, Flutterwave configured. */
async function owner() {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser();
  if (!user) return { e: err("Sign in first.", 401) } as const;
  const { data: profile } = await sb.from("profiles").select("account_type, second_username").eq("user_id", user.id).maybeSingle();
  const { data: biz } = await sb.from("business_profiles").select("name, currency, whatsapp, contact_email").eq("user_id", user.id).maybeSingle();
  if (!profile || !hasExperience(profile, "business") || !biz) return { e: err("Payout accounts are for business accounts.", 403) } as const;
  if (!can(await getEntitlements(sb, "business"), "online_payments")) return { e: err("Online payments are part of a paid business plan.", 403) } as const;
  if (biz.currency !== "NGN") return { e: err("Online payment currently supports NGN only.", 400) } as const;
  if (flwMode() === "off") return { e: err("Online payment is not available yet.", 503) } as const;
  return { sb, user, biz } as const;
}

export async function GET() {
  const o = await owner(); if ("e" in o) return o.e;
  const { data: account } = await o.sb.from("business_payout_accounts").select("bank_name, account_name, account_last4").eq("user_id", o.user.id).not("flutterwave_subaccount_id", "is", null).maybeSingle();
  return NextResponse.json({ banks: await bankList(), account });
}

export async function POST(req: Request) {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return err("Invalid request.", 415);
  const o = await owner(); if ("e" in o) return o.e;
  if (throttled(o.user.id)) return err("Too many attempts. Please wait a few minutes.", 429);
  const b = await req.json().catch(() => ({}));
  const action = b.action, bankCode = String(b.bank_code ?? ""), number = String(b.account_number ?? "");
  if (action !== "resolve" && action !== "save") return err("Invalid request.", 400);
  if (!/^\d{10}$/.test(number)) return err("Enter the 10-digit account number.", 400);
  const bank = (await bankList()).find((x) => x.code === bankCode);
  if (!bank) return err("Choose a bank from the list.", 400);

  const r = await flwResolveAccount(number, bankCode);
  const name = String((r.json as { data?: { account_name?: unknown } })?.data?.account_name ?? "").trim();
  if (!r.ok || !name) {
    flwFail("resolve_account", o.user.id, bankCode, r);
    return flwError(r, ["We could not verify that account. Check the bank and number and try again.", 422], ["We could not verify that account. Check the bank and number and try again.", 422]);
  }
  if (action === "resolve") return NextResponse.json({ account_name: name });

  // The browser never decides the account name: the owner must confirm the one the bank returned just now.
  if (String(b.confirm_name ?? "").trim().toLowerCase() !== name.toLowerCase()) return err("The account name changed. Check the account again.", 409);

  // Flutterwave needs a business contact number for a subaccount. It comes from the business profile, never from the browser.
  const wa = String(o.biz.whatsapp ?? "").replace(/\D/g, ""); const mobile = wa.startsWith("234") ? `0${wa.slice(3)}` : wa;
  if (!/^0\d{10}$/.test(mobile)) return err("Add your business WhatsApp or phone number to your business profile first, then save the payout account.", 422);

  // Flutterwave also requires a business email ("business_email is required"). Business contact email first, the signed-in account's email second; never invented.
  const bizEmail = validEmail(o.biz.contact_email), acctEmail = validEmail(o.user.email); const email = bizEmail || acctEmail;
  if (!email) return err("Add a valid contact email to your business profile first, then save the payout account.", 422);

  // A changed account gets a fresh subaccount; the old one simply stops being used.
  const admin = adminClient();
  const s = await flwCreateSubaccount({ businessName: o.biz.name, bankCode, accountNumber: number, businessMobile: mobile, businessEmail: email });
  let code = String((s.json as { data?: { subaccount_id?: unknown } })?.data?.subaccount_id ?? "");
  if (!s.ok || !/^RS_[A-Za-z0-9]+$/.test(code)) {
    // Flutterwave refuses a second subaccount for the same bank account ("...already exists"). That happens when an earlier save created it but the
    // database write failed, or when an owner switches back to an account used before. The existing subaccount is the right one to reuse.
    code = "";
    const extra = { emailSource: bizEmail ? "business_profile" : "account" };
    if (/already exists/i.test(String((s.json as { message?: unknown })?.message ?? ""))) {
      code = await flwFindSubaccount(number, bankCode);
      if (!code) { flwFail("find_existing_subaccount", o.user.id, bankCode, s, extra); return err("This bank account is already registered with Flutterwave but could not be linked automatically. Please contact My Corner support.", 409); }
    } else {
      flwFail(s.ok ? "create_subaccount_response" : "create_subaccount", o.user.id, bankCode, s, extra);
      return flwError(s, ["Flutterwave rejected the payout details. Check your business name, contact email and phone number on your business profile, then try again.", 422], ["Flutterwave could not save that payout account. Please try again.", 502]);
    }
  }

  // One bank account, one business: the subaccount id is unique in our database, so refuse clearly (instead of a database error) when another business already uses it.
  const used = await admin.from("business_payout_accounts").select("user_id").eq("flutterwave_subaccount_id", code).neq("user_id", o.user.id).limit(1);
  if (used.error) pgFail("check_subaccount_in_use", o.user.id, used.error);
  if (used.data?.length) return err("That bank account is already linked to another My Corner business. Use a different account or contact support.", 409);

  const row = { user_id: o.user.id, bank_code: bankCode, bank_name: bank.name, account_name: name, account_last4: number.slice(-4), flutterwave_subaccount_id: code };
  const a = await admin.from("business_payout_accounts").upsert(row, { onConflict: "user_id" });
  const c = await admin.from("business_delivery_settings").upsert({ user_id: o.user.id, flutterwave_subaccount_id: code }, { onConflict: "user_id" });
  if (a.error || c.error) {
    if (a.error) pgFail("save_payout_account", o.user.id, a.error);
    if (c.error) pgFail("save_delivery_settings", o.user.id, c.error);
    if (a.error?.code === "23505") return err("That bank account is already linked to another My Corner business. Use a different account or contact support.", 409);
    return err("The payout account was verified but could not be saved. Please try again.", 500);
  }
  return NextResponse.json({ ok: true, account: { bank_name: bank.name, account_name: name, account_last4: row.account_last4 } });
}
