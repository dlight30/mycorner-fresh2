import { isLocalHost, isPreviewHost, siteUrl } from "./site-url";

/** The address the visitor is actually on (handles proxies). Payment callbacks must return here, where their login cookie lives. */
export function requestOrigin(req: Request): string {
  const h = req.headers;
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  if (!host) return new URL(req.url).origin;
  const proto = (h.get("x-forwarded-proto") ?? (/^(localhost|127\.)/.test(host) ? "http" : "https")).split(",")[0].trim();
  return `${proto}://${host}`;
}

/** Where the signed-in dashboard lives, for return links that must land back in it (subscription payments return to /hq/billing).
 *  In production that is the configured canonical site, so a stray host header can never send someone somewhere else. On a developer's machine and on Vercel preview
 *  deployments it stays the address the person is actually on, so local development and previews keep working with their own login cookie. */
export function platformOrigin(req: Request): string {
  const origin = requestOrigin(req);
  try { const host = new URL(origin).host; return isLocalHost(host) || isPreviewHost(host) ? origin : siteUrl().origin; } catch { return siteUrl().origin; }
}
