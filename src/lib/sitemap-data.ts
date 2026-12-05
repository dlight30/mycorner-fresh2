import { createClient } from "@supabase/supabase-js";
import { absoluteUrl } from "@/lib/site-url";
import { LANDING_PAGES, landingPath } from "@/lib/landing-pages";
import { assignSlugs, productPath } from "@/lib/product-slug";
import { isIndexableProduct } from "@/lib/product-seo";

/** Google allows 50,000 URLs and 50 MB per sitemap file. Each file here holds at most 10,000, and /sitemap.xml is an index that lists the files. */
export const SITEMAP_CHUNK = 10000;
/** How long Supabase results are reused (same hour as the old sitemap's revalidate). A product published now is listed within about an hour. */
export const SITEMAP_REVALIDATE = 3600;
const PAGE = 1000; // PostgREST returns at most 1000 rows per request, so everything is read in pages of 1000 (the old .limit(5000) silently stopped at 1000)

export type Entry = { loc: string; lastmod?: string; changefreq?: "weekly" | "monthly"; priority?: number };

/** Anonymous, read-only: the same public views and "public items" policy the live pages use. Nothing private can be read with this client. */
function anon() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
    global: { fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, { ...init, next: { revalidate: SITEMAP_REVALIDATE } } as RequestInit) },
  });
}
type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;
/** Reads every row, 1000 at a time. A failed page is logged and what was read so far is returned, so the sitemap degrades instead of breaking. */
async function readAll<T>(label: string, page: (from: number, to: number) => Page<T>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) { console.error(`[sitemap] could not read ${label}: ${error.message}`); break; }
    rows.push(...(data ?? [])); if (!data || data.length < PAGE) break;
  }
  return rows;
}

/** Main pages, the marketing landing pages, and every published portfolio and business page (one entry per username). */
export async function getPageEntries(): Promise<Entry[]> {
  const entries: Entry[] = [{ loc: absoluteUrl("/"), changefreq: "weekly", priority: 1 }, { loc: absoluteUrl("/pricing"), changefreq: "monthly", priority: 0.6 }, ...LANDING_PAGES.map((p) => ({ loc: absoluteUrl(landingPath(p.slug)), changefreq: "monthly" as const, priority: 0.8 }))];
  try {
    const sb = anon(); const seen = new Set<string>();
    for (const view of ["public_portfolios", "public_businesses"] as const) {
      const rows = await readAll<{ username: string | null }>(view, (a, b) => sb.from(view).select("username").order("username").range(a, b));
      for (const r of rows) { const u = String(r.username ?? "").toLowerCase(); if (u && !seen.has(u)) { seen.add(u); entries.push({ loc: absoluteUrl(`/${encodeURIComponent(u)}`), changefreq: "weekly", priority: 0.5 }); } }
    }
  } catch (e) { console.error("[sitemap] could not list published pages:", e); }
  return dedupe(entries);
}

type Row = { id: string; user_id: string; name: string; description: string; available: boolean; created_at: string; updated_at: string | null; business_item_images: { id: string }[] };
/** Every public, indexable product of every published business, at the same URL the product page uses. Excluded: businesses that are not published (the database hides their rows), unavailable products, and thin products (see isIndexableProduct). */
export async function getProductEntries(): Promise<Entry[]> {
  try {
    const sb = anon();
    const biz = await readAll<{ user_id: string; username: string | null }>("public_businesses", (a, b) => sb.from("public_businesses").select("user_id, username").order("user_id").range(a, b));
    const owner = new Map<string, string>(); for (const r of biz) if (r.username) owner.set(r.user_id, r.username.toLowerCase());
    const rows = await readAll<Row>("business_items", (a, b) => sb.from("business_items").select("id, user_id, name, description, available, created_at, updated_at, business_item_images(id)").order("created_at").order("id").range(a, b));
    const byBiz = new Map<string, Row[]>(); for (const r of rows) if (owner.has(r.user_id)) (byBiz.get(r.user_id) ?? byBiz.set(r.user_id, []).get(r.user_id)!).push(r);
    const entries: Entry[] = [];
    for (const [uid, list] of byBiz) {
      const slugs = assignSlugs(list); // from ALL of the business's products, exactly as the page does, so the URLs match
      for (const r of list) if (isIndexableProduct(r)) entries.push({ loc: absoluteUrl(productPath(owner.get(uid)!, slugs.get(r.id)!)), ...(r.updated_at ? { lastmod: new Date(r.updated_at).toISOString() } : {}) });
    }
    return dedupe(entries.sort((a, b) => a.loc.localeCompare(b.loc)));
  } catch (e) { console.error("[sitemap] could not list products:", e); return []; }
}

export function dedupe(list: Entry[]): Entry[] { const seen = new Set<string>(); return list.filter((e) => (seen.has(e.loc) ? false : (seen.add(e.loc), true))); }
export const chunkCount = (n: number) => Math.ceil(n / SITEMAP_CHUNK);
export const chunkOf = <T,>(list: T[], page: number): T[] => list.slice((page - 1) * SITEMAP_CHUNK, page * SITEMAP_CHUNK);
/** "3.xml" -> 3; anything else (or 0) -> null. */
export const pageNumber = (segment: string): number | null => { const m = /^([1-9]\d{0,5})\.xml$/.exec(segment); return m ? Number(m[1]) : null; };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const HEAD = '<?xml version="1.0" encoding="UTF-8"?>\n';
export function urlsetXml(list: Entry[]): string {
  return `${HEAD}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.map((e) => `<url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}${e.changefreq ? `<changefreq>${e.changefreq}</changefreq>` : ""}${e.priority != null ? `<priority>${e.priority}</priority>` : ""}</url>`).join("\n")}\n</urlset>\n`;
}
export function indexXml(locs: string[]): string {
  return `${HEAD}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locs.map((l) => `<sitemap><loc>${esc(l)}</loc></sitemap>`).join("\n")}\n</sitemapindex>\n`;
}
export const xmlResponse = (xml: string, status = 200) => new Response(xml, { status, headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": `public, s-maxage=${SITEMAP_REVALIDATE}, stale-while-revalidate=86400` } });
