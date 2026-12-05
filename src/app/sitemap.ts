import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { absoluteUrl } from "@/lib/site-url";
import { LANDING_PAGES, landingPath } from "@/lib/landing-pages";
/** Served at /sitemap.xml: the main pages, the marketing landing pages, plus every published portfolio and business page, all on the canonical https://www.mycorner.sbs origin.
 *  Published pages are read from the same public views the live pages use (anonymous access, nothing private). If that lookup fails the main pages are still listed and the failure is logged. */
export const revalidate = 3600;
const LIMIT = 5000;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [{ url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 }, { url: absoluteUrl("/pricing"), changeFrequency: "monthly", priority: 0.6 }, ...LANDING_PAGES.map((p) => ({ url: absoluteUrl(landingPath(p.slug)), changeFrequency: "monthly" as const, priority: 0.8 }))];
  try {
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
    const seen = new Set<string>(entries.map((e) => e.url)); // a username can never duplicate a main or landing page URL
    for (const view of ["public_portfolios", "public_businesses"] as const) {
      const { data, error } = await sb.from(view).select("username").order("username").limit(LIMIT);
      if (error) { console.error(`[sitemap] could not list ${view}: ${error.message}`); continue; }
      if ((data?.length ?? 0) >= LIMIT) console.error(`[sitemap] ${view} returned ${LIMIT} rows, the lookup limit: later pages are missing from the sitemap. Raise LIMIT (the sitemap format allows 50,000 URLs per file) or paginate.`);
      for (const r of data ?? []) { const u = String(r.username ?? "").toLowerCase(); const url = u ? absoluteUrl(`/${encodeURIComponent(u)}`) : ""; if (url && !seen.has(url)) { seen.add(url); entries.push({ url, changeFrequency: "weekly", priority: 0.5 }); } }
    }
  } catch (e) { console.error("[sitemap] could not list published pages:", e); }
  return entries;
}
