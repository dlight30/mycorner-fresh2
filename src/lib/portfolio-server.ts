import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { PP, Project } from "@/lib/portfolio";
import { getEntitlements } from "@/lib/plans-server";
import { adminClient } from "@/lib/supabase/admin";
import { requireExperience } from "@/lib/account-server";

/** Pass `ent` when the page already loaded the entitlements, so they are not fetched twice. */
export async function getUsage(sb: ReturnType<typeof createClient>, uid: string, ent?: Awaited<ReturnType<typeof getEntitlements>>) {
  const [{ count }, e] = await Promise.all([sb.from("portfolio_media").select("id", { count: "exact", head: true }).eq("user_id", uid), ent !== undefined ? ent : getEntitlements(sb, "portfolio")]);
  return { used: count ?? 0, limit: (e?.image_limit ?? 0) as number };
}
/** Cached for the length of one request only: the section layout and the page both call this, and the profile row is now read once. */
export const requirePortfolioUser = cache(async () => {
  const { sb, user, profile } = await requireExperience("portfolio");
  const { data: pf } = await sb.from("portfolio_profiles").select("*").eq("user_id", user.id).maybeSingle();
  return { sb, user, profile, pf: pf as PP | null };
});
export const getPortfolio = cache(async (username: string) => {
  const sb = createClient();
  const u = username.toLowerCase();
  let pf = (await sb.from("public_portfolios").select("*").eq("username", u).maybeSingle()).data as PP | null;
  let preview = false;
  if (!pf) {
    const { data: { user } } = await sb.auth.getUser();
    if (user) {
      const { data: me } = await sb.from("profiles").select("portfolio_username").eq("user_id", user.id).maybeSingle();
      const { data: own } = await sb.from("portfolio_profiles").select("*").eq("user_id", user.id).maybeSingle();
      if (own && me?.portfolio_username === u) { pf = own as PP; preview = true; }
    }
  }
  if (!pf) return null;
  const { data } = await sb.from("portfolio_projects").select("*, portfolio_media(*), portfolio_external_links(*)").eq("user_id", pf.user_id).order("sort_order");
  const projects = ((data ?? []) as Project[]).sort((a, b) => Number(b.featured) - Number(a.featured) || a.sort_order - b.sort_order);
  return { pf, projects, preview };
});

/**
 * The template a visitor should actually see. If the owner's plan has lapsed, a premium template falls back to the free default
 * on the live page. Their stored choice and all content are untouched, so renewing restores it. Fails open: an outage here
 * must never take a published site down.
 */
export async function renderableTemplate(uid: string, template: PP["template"]): Promise<PP["template"]> {
  try {
    const a = adminClient();
    const { data: plan } = await a.rpc("entitled_plan", { uid, p_kind: "portfolio" });
    const { data: row } = await a.from("subscription_plans").select("features").eq("id", plan).maybeSingle();
    const allowed = row?.features?.templates;
    return Array.isArray(allowed) && !allowed.includes(template) ? "gallery" : template;
  } catch { return template; }
}
