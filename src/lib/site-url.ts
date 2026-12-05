/**
 * The one place My Corner's own address is read, validated and turned into URLs.
 *
 * NEXT_PUBLIC_SITE_URL is the canonical origin, for example https://www.mycorner.sbs (no path, no trailing words, no markdown).
 *  - Not set (or empty): safe defaults, logged once in production so the gap is visible: https://www.mycorner.sbs in production, http://localhost:3000 in development.
 *  - Set but malformed: this THROWS a SiteUrlError that names the variable, shows the bad value and says what to write. It is never silently repaired, and `new URL()` is never
 *    handed an unchecked string, so the vague "TypeError: Invalid URL" cannot come from configuration any more. Because the root layout reads it, a bad value fails the build.
 *
 * Next only inlines a NEXT_PUBLIC_ variable when it is written out literally (`process.env.NEXT_PUBLIC_SITE_URL`), which is why it is read in exactly one place below.
 */
export const DEFAULT_SITE_URL = "https://www.mycorner.sbs";
const DEV_SITE_URL = "http://localhost:3000";

export class SiteUrlError extends Error { constructor(message: string) { super(message); this.name = "SiteUrlError"; } }

/** localhost, 127.x.x.x, *.localhost, ::1 and bare IPs: a developer's machine. */
export const isLocalHost = (host: string) => { const h = host.split(":")[0].toLowerCase(); return h === "localhost" || h.endsWith(".localhost") || /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || host.startsWith("[::1]"); };
/** Vercel's own deployment addresses (previews and the project's *.vercel.app URL). */
export const isPreviewHost = (host: string) => host.split(":")[0].toLowerCase().endsWith(".vercel.app");

/** Validates a site address. Returns the bare origin as a URL, or throws SiteUrlError explaining exactly what is wrong. */
export function parseSiteUrl(raw: string, name = "NEXT_PUBLIC_SITE_URL"): URL {
  const v = raw.trim();
  const fail = (why: string, hint = "") => { throw new SiteUrlError(`${name} is ${JSON.stringify(v)}, ${why}. Set it to the full address including https://, for example ${DEFAULT_SITE_URL}.${hint ? ` ${hint}` : ""}`); };
  if (/^\[.*\]\(.*\)$/.test(v)) fail("which looks like a pasted markdown link", "Paste the plain address only, with no [brackets] or (parentheses).");
  let u: URL;
  try { u = new URL(v); } catch {
    return fail("which is not a valid absolute URL", /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?$/i.test(v) ? `It is missing the protocol: use https://${v.replace(/^www\./i, "")}${/^www\./i.test(v) ? " (the primary domain; the www address redirects to it)" : ""}` : "");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") fail(`which uses the protocol "${u.protocol}"`, "Only https:// (or http:// for localhost) is allowed.");
  if (u.protocol === "http:" && !isLocalHost(u.host)) fail("which uses http for a public host", "Production must use https://.");
  if (u.pathname !== "/" || u.search || u.hash) fail("which includes a path, query or #fragment", "Give only the site address, with nothing after the domain.");
  return new URL(u.origin);
}

let cached: URL | undefined;
/** The canonical origin of this deployment. */
export function siteUrl(): URL {
  if (cached) return cached;
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (raw === undefined || raw.trim() === "") {
    const prod = process.env.NODE_ENV === "production";
    if (prod) console.warn(`[site-url] NEXT_PUBLIC_SITE_URL is not set, so ${DEFAULT_SITE_URL} is being used. Set it in your hosting environment variables.`);
    return (cached = new URL(prod ? DEFAULT_SITE_URL : DEV_SITE_URL));
  }
  return (cached = parseSiteUrl(raw));
}

/** An absolute URL on the canonical site, from a same-site path such as "/pricing". Anything that could point elsewhere is rejected. */
export function absoluteUrl(path = "/"): string {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) throw new SiteUrlError(`absoluteUrl() needs a same-site path starting with a single "/", got ${JSON.stringify(path)}.`);
  return new URL(path, siteUrl()).toString();
}

/** The "www." twin of the canonical host, or null when there is none to redirect (localhost, an IP, or a canonical host that already starts with www.). */
export function wwwAlias(site: URL = siteUrl()): string | null {
  return isLocalHost(site.host) || isPreviewHost(site.host) || site.hostname.startsWith("www.") ? null : `www.${site.hostname}`;
}

/** True when the request is for the canonical site itself (apex or its www twin, or localhost in development), as opposed to a customer's own domain. */
export function isPlatformHost(host: string | null | undefined): boolean {
  if (!host) return false; const h = host.split(":")[0].toLowerCase(), s = siteUrl();
  return h === s.hostname || h === wwwAlias(s) || (isLocalHost(h) && isLocalHost(s.host));
}

/** The host to show people for their published address: the canonical domain, except on a developer's machine or a preview deployment, where it is the host they are on. */
export function publicHost(requestHost: string | null | undefined): string {
  const h = requestHost ?? ""; return h && (isLocalHost(h) || isPreviewHost(h)) ? h : siteUrl().host;
}

/** The canonical https address of a published page, or undefined when the request came in on a customer's own domain (their domain is their canonical). */
export function pageCanonical(username: string, requestHost: string | null | undefined): string | undefined {
  return isPlatformHost(requestHost) ? absoluteUrl(`/${encodeURIComponent(username.toLowerCase())}`) : undefined;
}
