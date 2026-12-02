import type { MetadataRoute } from "next";
import { absoluteUrl, siteUrl } from "@/lib/site-url";
/** Served at /robots.txt. The "$" keeps /hq from also blocking a person whose page is called /hqsomething. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/hq$", "/hq/", "/admin$", "/admin/", "/api/", "/login$", "/signup$", "/forgot-password$", "/reset-password$", "/onboarding$", "/order/"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: siteUrl().origin,
  };
}
