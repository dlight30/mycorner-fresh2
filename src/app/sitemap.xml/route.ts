import { absoluteUrl } from "@/lib/site-url";
import { SITEMAP_REVALIDATE, chunkCount, getPageEntries, getProductEntries, indexXml, xmlResponse } from "@/lib/sitemap-data";
/** Served at /sitemap.xml, the address already submitted to Google. It is now a sitemap INDEX listing the real files:
 *  /sitemap-pages/N.xml (main pages, landing pages, published business and portfolio pages) and /sitemap-products/N.xml (public product pages).
 *  Each file holds at most 10,000 URLs (Google's limit is 50,000), and new files appear on their own as the site grows. Nothing is typed in by hand. */
export const revalidate = SITEMAP_REVALIDATE;
export async function GET() {
  const [pages, products] = await Promise.all([getPageEntries(), getProductEntries()]);
  const locs = [...Array.from({ length: Math.max(1, chunkCount(pages.length)) }, (_, i) => absoluteUrl(`/sitemap-pages/${i + 1}.xml`)), ...Array.from({ length: chunkCount(products.length) }, (_, i) => absoluteUrl(`/sitemap-products/${i + 1}.xml`))];
  return xmlResponse(indexXml(locs));
}
