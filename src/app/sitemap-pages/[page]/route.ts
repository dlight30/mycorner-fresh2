import { SITEMAP_REVALIDATE, chunkOf, getPageEntries, pageNumber, urlsetXml, xmlResponse } from "@/lib/sitemap-data";
/** /sitemap-pages/1.xml, /sitemap-pages/2.xml ... listed by /sitemap.xml. "sitemap-pages" contains a hyphen, so no username can ever collide with it. */
export const revalidate = SITEMAP_REVALIDATE;
export async function GET(_req: Request, { params }: { params: { page: string } }) {
  const n = pageNumber(params.page); const list = n ? chunkOf(await getPageEntries(), n) : [];
  if (!n || (!list.length && n > 1)) return new Response("Not found", { status: 404 });
  return xmlResponse(urlsetXml(list));
}
