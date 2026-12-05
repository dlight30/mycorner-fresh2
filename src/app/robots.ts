import type { MetadataRoute } from "next";
import { absoluteUrl, siteUrl } from "@/lib/site-url";
/** Served at /robots.txt.
 *  - Blocked from crawling: the dashboard (/hq), admin, the API and order pages. They need a sign-in or a private link, and nothing public links to them.
 *  - NOT blocked: /login, /signup, /forgot-password, /reset-password and /onboarding. They are linked from public pages, so Google must be able to fetch them to see
 *    their "noindex" tag (a page blocked here can still appear in results as a bare URL). Each one also sends an X-Robots-Tag: noindex header (next.config.mjs).
 *  The "$" keeps /hq from also blocking a person whose page is called /hqsomething. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/hq$", "/hq/", "/admin$", "/admin/", "/api/", "/order/"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: siteUrl().origin,
  };
}
