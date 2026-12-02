import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { BP, Cat, Item, OrderSettings } from "@/lib/business";
import { getEntitlements } from "@/lib/plans-server";
import { adminClient } from "@/lib/supabase/admin";
import { requireExperience } from "@/lib/account-server";

/** Pass `ent` when the page already loaded the entitlements, so they are not fetched twice. */
export async function getBizUsage(sb: ReturnType<typeof createClient>, uid: string, ent?: Awaited<ReturnType<typeof getEntitlements>>) {
  const [{ count }, e] = await Promise.all([sb.from("business_items").select("id", { count: "exact", head: true }).eq("user_id", uid), ent !== undefined ? ent : getEntitlements(sb, "business")]);
  return { items: count ?? 0, limit: (e?.item_limit ?? 0) as number, perItem: (e?.images_per_item ?? 0) as number };
}
/** Cached for the length of one request only: the section layout and the page both call this, and the profile row is now read once. */
export const requireBusinessUser = cache(async () => {
  const { sb, user, profile } = await requireExperience("business");
  const { data: biz } = await sb.from("business_profiles").select("*").eq("user_id", user.id).maybeSingle();
  return { sb, user, profile, biz: biz as BP | null };
});
export const getBusiness = cache(async (username: string) => {
  const sb = createClient(); const u = username.toLowerCase();
  let biz = (await sb.from("public_businesses").select("*").eq("username", u).maybeSingle()).data as BP | null;
  let preview = false;
  if (!biz) {
    const { data: { user } } = await sb.auth.getUser();
    if (user) {
      const { data: me } = await sb.from("profiles").select("business_username").eq("user_id", user.id).maybeSingle();
      const { data: own } = await sb.from("business_profiles").select("*").eq("user_id", user.id).maybeSingle();
      if (own && me?.business_username === u) { biz = own as BP; preview = true; }
    }
  }
  if (!biz) return null;
  const [{ data: items }, { data: cats }, { data: settings }] = await Promise.all([
    sb.from("business_items").select("*, business_item_images(*), business_item_variants(*), business_item_addons(*)").eq("user_id", biz.user_id).order("sort_order"),
    sb.from("business_categories").select("*").eq("user_id", biz.user_id).order("sort_order"),
    preview ? sb.from("business_delivery_settings").select("*").eq("user_id", biz.user_id).maybeSingle() : sb.from("public_order_settings").select("*").eq("user_id", biz.user_id).maybeSingle(),
  ]);
  return { biz, items: (items ?? []) as Item[], cats: (cats ?? []) as Cat[], settings: (settings ?? null) as OrderSettings | null, preview };
});

/**
 * The template a visitor should actually see. If the owner's plan has lapsed, a premium template falls back to Classic on the live page.
 * Their stored template, brand settings and all content are untouched, so renewing restores it. Fails open: an outage here must never take a published site down.
 */
export async function renderableBizTemplate(uid: string, template: BP["template"]): Promise<NonNullable<BP["template"]>> {
  const t = template ?? "classic"; if (t === "classic") return t;
  try {
    const a = adminClient();
    const { data: plan } = await a.rpc("entitled_plan", { uid, p_kind: "business" });
    const { data: row } = await a.from("subscription_plans").select("features").eq("id", plan).maybeSingle();
    const allowed = row?.features?.templates;
    return Array.isArray(allowed) && !allowed.includes(t) ? "classic" : t;
  } catch { return t; }
}
