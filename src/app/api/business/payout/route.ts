import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { flwBanks, flwCreateSubaccount, flwMode, flwResolveAccount } from "@/lib/flutterwave";
import { can } from "@/lib/plans";
import { getEntitlements } from "@/lib/plans-server";
import { hasExperience } from "@/lib/profile";

const err = (error: string, status: number) => NextResponse.json({ error }, { status });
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
  const { data: biz } = await sb.from("business_profiles").select("name, currency, whatsapp").eq("user_id", user.id).maybeSingle();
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
  if (!r.ok || !name) return err("We could not verify that account. Check the bank and number and try again.", 422);
  if (action === "resolve") return NextResponse.json({ account_name: name });

  // The browser never decides the account name: the owner must confirm the one the bank returned just now.
  if (String(b.confirm_name ?? "").trim().toLowerCase() !== name.toLowerCase()) return err("The account name changed. Check the account again.", 409);

  // Flutterwave needs a business contact number for a subaccount. It comes from the business profile, never from the browser.
  const wa = String(o.biz.whatsapp ?? "").replace(/\D/g, ""); const mobile = wa.startsWith("234") ? `0${wa.slice(3)}` : wa;
  if (!/^0\d{10}$/.test(mobile)) return err("Add your business WhatsApp or phone number to your business profile first, then save the payout account.", 422);

  // A changed account gets a fresh subaccount; the old one simply stops being used.
  const admin = adminClient();
  const s = await flwCreateSubaccount({ businessName: o.biz.name, bankCode, accountNumber: number, businessMobile: mobile });
  const code = String((s.json as { data?: { subaccount_id?: unknown } })?.data?.subaccount_id ?? "");
  if (!s.ok || !/^RS_[A-Za-z0-9]+$/.test(code)) return err("Flutterwave could not save that payout account. Please try again.", 502);

  const row = { user_id: o.user.id, bank_code: bankCode, bank_name: bank.name, account_name: name, account_last4: number.slice(-4), flutterwave_subaccount_id: code };
  const a = await admin.from("business_payout_accounts").upsert(row, { onConflict: "user_id" });
  const c = await admin.from("business_delivery_settings").upsert({ user_id: o.user.id, flutterwave_subaccount_id: code }, { onConflict: "user_id" });
  if (a.error || c.error) return err("The payout account was verified but could not be saved. Please try again.", 500);
  return NextResponse.json({ ok: true, account: { bank_name: bank.name, account_name: name, account_last4: row.account_last4 } });
}
