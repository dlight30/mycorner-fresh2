import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { siteUrl, wwwAlias } from "@/lib/site-url";

const ROOT = (process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "").toLowerCase();
const APP_HOSTS = (process.env.NEXT_PUBLIC_APP_HOSTS ?? "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
const PASS = ["/api", "/order/", "/_next", "/favicon"];
/** Icon and manifest files are the same on every host, so customer domains and subdomains must not rewrite them into a tenant page (that would 404 the browser-tab icon). */
const ICON_FILES = new Set(["/icon.png", "/apple-icon.png", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest"]);
/** The canonical site (NEXT_PUBLIC_SITE_URL, https://mycorner.sbs) and its www twin. The twin is redirected to the canonical host below; the canonical host is never redirected, so there is no loop. */
const SITE = siteUrl(); const WWW = wwwAlias(SITE);
/** app: normal My Corner site. sub: username.rootdomain. custom: a connected customer domain. */
function classify(hostHeader: string): { kind: "app" } | { kind: "sub"; username: string } | { kind: "custom"; host: string } {
  const host = hostHeader.split(":")[0].toLowerCase();
  if (host === SITE.hostname || host === WWW) return { kind: "app" }; // the main site works whatever NEXT_PUBLIC_ROOT_DOMAIN / NEXT_PUBLIC_APP_HOSTS say
  if (!host || host === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.endsWith(".localhost") || host.endsWith(".vercel.app") || APP_HOSTS.includes(host)) return { kind: "app" };
  if (ROOT && (host === ROOT || host === `www.${ROOT}`)) return { kind: "app" };
  if (ROOT && host.endsWith(`.${ROOT}`)) { const sub = host.slice(0, -(ROOT.length + 1)); return /^[a-z0-9_]{3,20}$/.test(sub) ? { kind: "sub", username: sub } : { kind: "app" }; }
  return ROOT || APP_HOSTS.length ? { kind: "custom", host } : { kind: "app" };
}
async function resolveDomain(host: string): Promise<string | null> {
  try {
    const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/resolve_domain`, { method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_host: host }) });
    const j = await r.json(); return typeof j === "string" ? j : null;
  } catch { return null; }
}
export async function middleware(req: NextRequest) {
  const p = req.nextUrl.pathname; const hostHeader = req.headers.get("host") ?? "";
  // www.mycorner.sbs -> mycorner.sbs, permanently (308 keeps the method), keeping the path and the whole query string.
  if (WWW && hostHeader.split(":")[0].toLowerCase() === WWW) { const to = req.nextUrl.clone(); to.protocol = SITE.protocol; to.hostname = SITE.hostname; to.port = SITE.port; return NextResponse.redirect(to, 308); }
  const t = classify(hostHeader);
  if (t.kind !== "app") {
    // Tenant hosts only ever serve that tenant's public page, never the dashboard.
    if (ICON_FILES.has(p) || PASS.some((x) => p.startsWith(x))) return NextResponse.next();
    const username = t.kind === "sub" ? t.username : await resolveDomain(t.host);
    if (!username) return new NextResponse("This domain is not connected to a My Corner page.", { status: 404 });
    if (["/hq", "/login", "/signup", "/forgot-password", "/reset-password", "/onboarding", "/admin"].some((x) => p.startsWith(x))) return NextResponse.redirect(new URL(p, SITE));
    if (p === `/${username}` || p.startsWith(`/${username}/`)) return NextResponse.next();
    const url = req.nextUrl.clone(); url.pathname = `/${username}${p === "/" ? "" : p}`; return NextResponse.rewrite(url);
  }
  if (!["/hq", "/onboarding", "/login", "/signup", "/admin"].some((x) => p === x || p.startsWith(`${x}/`))) return NextResponse.next();
  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value)); res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  const authPage = p === "/login" || p === "/signup";
  if (!user && !authPage) return NextResponse.redirect(new URL(p === "/hq" || p === "/onboarding" ? "/login" : `/login?next=${encodeURIComponent(p + req.nextUrl.search)}`, req.url));
  if (user && authPage) return NextResponse.redirect(new URL("/hq", req.url));
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
