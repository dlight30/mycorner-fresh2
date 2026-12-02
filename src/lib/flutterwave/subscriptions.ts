import { adminClient } from "@/lib/supabase/admin";
import { flwCall, post, put, toNaira } from "./client";

type PlanRow = { id: string; name: string; price_monthly_kobo: number | null; price_annual_kobo: number | null; flw_plan_monthly: number | null; flw_plan_annual: number | null; flw_plan_monthly_kobo: number | null; flw_plan_annual_kobo: number | null };

/**
 * The Flutterwave payment plan for (our plan, interval). Created on first use and remembered. If the admin changes a price, a NEW Flutterwave plan is
 * created at the new amount (a Flutterwave plan's amount is fixed), so renewals always match our price table. Returns the numeric Flutterwave plan id.
 */
export async function ensureFlwPlan(planId: string, interval: "monthly" | "annual"): Promise<number | null> {
  const admin = adminClient();
  const { data: p } = await admin.from("subscription_plans").select("id, name, price_monthly_kobo, price_annual_kobo, flw_plan_monthly, flw_plan_annual, flw_plan_monthly_kobo, flw_plan_annual_kobo").eq("id", planId).single();
  const plan = p as PlanRow | null; if (!plan) return null;
  const price = interval === "monthly" ? plan.price_monthly_kobo : plan.price_annual_kobo;
  const have = interval === "monthly" ? plan.flw_plan_monthly : plan.flw_plan_annual;
  const haveKobo = interval === "monthly" ? plan.flw_plan_monthly_kobo : plan.flw_plan_annual_kobo;
  if (!price || price <= 0) return null;
  if (have && haveKobo === price) return have;
  const r = await post("/payment-plans", { name: `MyCorner ${plan.name} (${interval})`, amount: toNaira(price), interval: interval === "monthly" ? "monthly" : "yearly", currency: "NGN" });
  const id = Number(r.json?.data?.id);
  if (!r.ok || !Number.isInteger(id)) return null;
  await admin.from("subscription_plans").update(interval === "monthly" ? { flw_plan_monthly: id, flw_plan_monthly_kobo: price } : { flw_plan_annual: id, flw_plan_annual_kobo: price }).eq("id", planId);
  return id;
}

export type FlwSubscription = { id: number; plan: number; email: string; status: string };
/** Active subscriptions Flutterwave holds for this customer email (subscriptions are tied to an email address). */
export async function listSubscriptions(email: string): Promise<{ ok: boolean; subs: FlwSubscription[] }> {
  const r = await flwCall(`/subscriptions?email=${encodeURIComponent(email)}`);
  if (!r.ok) return { ok: false, subs: [] };
  const subs = (Array.isArray(r.json?.data) ? r.json.data : []).map((s: any) => ({ id: Number(s.id), plan: Number(s.plan), email: String(s.customer?.customer_email ?? s.email ?? email).toLowerCase(), status: String(s.status ?? "").toLowerCase() })).filter((s: FlwSubscription) => Number.isInteger(s.id));
  return { ok: true, subs };
}
/** Stop future charges for this customer's subscription on `planId`. Looked up at cancel time, so it works even if the id was never stored. */
export async function cancelSubscription(email: string, planId: number): Promise<{ ok: boolean; found: boolean }> {
  const l = await listSubscriptions(email);
  if (!l.ok) return { ok: false, found: false };
  const targets = l.subs.filter((s) => s.plan === planId && s.status === "active");
  if (!targets.length) return { ok: true, found: false };
  let ok = true;
  for (const t of targets) { const r = await put(`/subscriptions/${t.id}/cancel`, {}); if (!r.ok) ok = false; }
  return { ok, found: true };
}
