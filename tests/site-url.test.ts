// Checks the site address helper: strict validation with clear errors, the canonical https://mycorner.sbs behaviour, and the www redirect rules.
// Run: npx tsx tests/site-url.test.ts
import assert from "node:assert/strict";
process.env.NEXT_PUBLIC_SITE_URL = "https://mycorner.sbs";
import { SiteUrlError, absoluteUrl, isPlatformHost, pageCanonical, parseSiteUrl, publicHost, siteUrl, wwwAlias } from "../src/lib/site-url";
let fails = 0; const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log("FAIL", m); } };
const bad = (v: string, mention: string) => { try { parseSiteUrl(v); ok(false, `should reject ${v}`); } catch (e) { ok(e instanceof SiteUrlError && e.message.includes("NEXT_PUBLIC_SITE_URL") && e.message.includes(mention), `error for ${v}: ${(e as Error).message}`); } };

// Valid values come back as a bare origin.
assert.equal(parseSiteUrl("https://mycorner.sbs").href, "https://mycorner.sbs/");
assert.equal(parseSiteUrl("  https://mycorner.sbs/  ").origin, "https://mycorner.sbs");
assert.equal(parseSiteUrl("HTTPS://MyCorner.SBS").origin, "https://mycorner.sbs");
assert.equal(parseSiteUrl("http://localhost:3000").origin, "http://localhost:3000");
// The value that broke the Vercel deploy, and the other usual mistakes, are rejected loudly with a helpful message.
bad("[www.mycorner.sbs](https://www.mycorner.sbs)", "markdown");
bad("www.mycorner.sbs", "use https://mycorner.sbs");
bad("mycorner.sbs", "missing the protocol");
bad("mycorner.sbs:3000", "protocol");
bad("ftp://mycorner.sbs", "protocol");
bad("http://mycorner.sbs", "https");
bad("https://mycorner.sbs/home", "path");
bad("https://mycorner.sbs?x=1", "path");
bad("\"https://mycorner.sbs\"", "not a valid absolute URL");
// Process-level behaviour with the production value set.
assert.equal(siteUrl().origin, "https://mycorner.sbs");
assert.equal(absoluteUrl("/pricing"), "https://mycorner.sbs/pricing");
assert.equal(absoluteUrl("/sitemap.xml"), "https://mycorner.sbs/sitemap.xml");
for (const evil of ["//evil.com", "https://evil.com", "evil", "/\\evil.com"]) assert.throws(() => absoluteUrl(evil), SiteUrlError);
// www twin: redirected, never the canonical host itself (so no loop).
assert.equal(wwwAlias(), "www.mycorner.sbs");
assert.equal(wwwAlias(new URL("https://www.mycorner.sbs")), null);
assert.equal(wwwAlias(new URL("http://localhost:3000")), null);
ok(isPlatformHost("mycorner.sbs") && isPlatformHost("www.mycorner.sbs") && !isPlatformHost("shop.example.com") && !isPlatformHost(null), "platform hosts");
assert.equal(pageCanonical("Ada_Obi", "mycorner.sbs"), "https://mycorner.sbs/ada_obi");
assert.equal(pageCanonical("ada", "shop.example.com"), undefined);
assert.equal(publicHost("mycorner.sbs"), "mycorner.sbs"); assert.equal(publicHost("www.mycorner.sbs"), "mycorner.sbs");
assert.equal(publicHost("localhost:3000"), "localhost:3000"); assert.equal(publicHost("my-app-git-x.vercel.app"), "my-app-git-x.vercel.app");
console.log(fails ? `${fails} FAILED` : "site-url: all checks passed"); if (fails) process.exit(1);
