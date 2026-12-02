import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Entitlements, Plan } from "@/lib/plans";
import type { Kind } from "@/lib/profile";
/** Plan, limits and features for ONE experience. Portfolio and Business each have their own subscription. */
export async function getEntitlements(sb: ReturnType<typeof createClient>, kind: Kind): Promise<Entitlements | null> { const { data } = await sb.rpc("my_entitlements", { p_kind: kind }); return (data as Entitlements | null) ?? null; }
export async function getPlans(sb: ReturnType<typeof createClient>, kind?: string): Promise<Plan[]> {
  let q = sb.from("subscription_plans").select("*").eq("active", true).order("sort_order"); if (kind) q = q.eq("kind", kind);
  return ((await q).data ?? []) as Plan[];
}
export async function requireAdmin() {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data } = await sb.rpc("is_admin"); if (!data) notFound(); return { sb, user };
}
/** Promotions running right now. Empty if none, or before migration 011 is applied. Signed-in users only see ones they can actually get. */
export async function getPromos(sb: ReturnType<typeof createClient>): Promise<import("@/lib/plans").Promo[]> {
  const { data, error } = await sb.rpc("active_promotions"); return error ? [] : ((data ?? []) as import("@/lib/plans").Promo[]).map((p) => ({ ...p, promo_price_kobo: Number(p.promo_price_kobo), regular_price_kobo: Number(p.regular_price_kobo) }));
}
