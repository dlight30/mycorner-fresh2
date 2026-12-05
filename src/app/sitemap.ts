import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { absoluteUrl } from "@/lib/site-url";
import { LANDING_PAGES, landingPath } from "@/lib/landing-pages";
/** Served at /sitemap.xml: the main pages, the marketing landing pages, plus every published portfolio and business page, all on the canonical https://mycorner.sbs origin.
 *  Published pages are read from the same public views the live pages use (anonymous access, nothing private). If that lookup fails the main pages are still listed and the failure is logged. */
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [{ url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 }, { url: absoluteUrl("/pricing"), changeFrequency: "monthly", priority: 0.6 }, ...LANDING_PAGES.map((p) => ({ url: absoluteUrl(landingPath(p.slug)), changeFrequency: "monthly" as const, priority: 0.8 }))];
  try {
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
    const seen = new Set<string>();
    for (const view of ["public_portfolios", "public_businesses"] as const) {
      const { data, error } = await sb.from(view).select("username").limit(5000);
      if (error) { console.error(`[sitemap] could not list ${view}: ${error.message}`); continue; }
      for (const r of data ?? []) { const u = String(r.username ?? "").toLowerCase(); if (u && !seen.has(u)) { seen.add(u); entries.push({ url: absoluteUrl(`/${encodeURIComponent(u)}`), changeFrequency: "weekly", priority: 0.5 }); } }
    }
  } catch (e) { console.error("[sitemap] could not list published pages:", e); }
  return entries;
}
