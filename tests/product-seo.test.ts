// Checks public product pages: URL slugs, unique metadata, structured data, and the sitemap (index, chunking, exclusions, >1000-row pagination).
// Run: npx tsx tests/product-seo.test.ts
// The sitemap part runs the real src/lib/sitemap-data.ts against an in-memory stand-in for Supabase when @supabase/supabase-js is not installed (set NODE_PATH to a folder holding the stand-in).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
process.env.NEXT_PUBLIC_SITE_URL = "https://mycorner.sbs";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co"; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
import { assignSlugs, findBySlug, idSuffix, productPath, slugify } from "../src/lib/product-slug";
import { clip, hasSubstance, isIndexableProduct, isPublicProduct, productDescription, productJsonLd, productMetadata, productTitle } from "../src/lib/product-seo";
import type { BP, Item } from "../src/lib/business";
import { SITEMAP_CHUNK, chunkCount, chunkOf, dedupe, getPageEntries, getProductEntries, indexXml, pageNumber, urlsetXml } from "../src/lib/sitemap-data";

let n = 0; const ok = (c: boolean, m: string) => { n++; if (!c) { console.log("FAIL", m); process.exitCode = 1; } };
const biz = { user_id: "u1", username: "emmasbookstore", name: "Emma's Bookstore", category: "Retail and general shopping", description: "", logo_path: "u1/logo.png", cover_path: null, location: "Abuja", contact_email: null, phone: null, whatsapp: "2348012345678", socials: {}, opening_hours: null, currency: "NGN" } as BP;
const item = (o: Partial<Item> & { id: string; name: string }): Item => ({ user_id: "u1", category_id: null, kind: "product", description: "", price: 5000, unit_note: null, stock: null, available: true, featured: false, contact_mode: "whatsapp", sort_order: 0, business_item_images: [], business_item_variants: [], business_item_addons: [], created_at: "2026-01-01T00:00:00Z", ...o } as Item);
const img = (id: string, item_id: string, path = `u1/${id}.jpg`) => ({ id, item_id, path, sort_order: 0 });

(async () => {
  // slugify
  assert.equal(slugify("Things Fall Apart"), "things-fall-apart");
  assert.equal(slugify("  Mama's Jollof & Chicken!! "), "mamas-jollof-and-chicken");
  assert.equal(slugify("Café Crème"), "cafe-creme");
  assert.equal(slugify("★★★"), "");
  ok(slugify("x ".repeat(100)).length <= 60 && !slugify("word ".repeat(30)).endsWith("-"), "long names are cut cleanly");

  // assignSlugs: unique, stable, reserved and empty names handled
  const a = item({ id: "aaaaaaaa-0000-4000-8000-000000000001", name: "Things Fall Apart", created_at: "2026-01-01T00:00:00Z" });
  const b = item({ id: "bbbbbbbb-0000-4000-8000-000000000002", name: "things fall apart", created_at: "2026-02-01T00:00:00Z" });
  const c = item({ id: "cccccccc-0000-4000-8000-000000000003", name: "Checkout", created_at: "2026-03-01T00:00:00Z" });
  const d = item({ id: "dddddddd-0000-4000-8000-000000000004", name: "★★★", created_at: "2026-04-01T00:00:00Z" });
  let s = assignSlugs([d, c, b, a]); // input order must not matter
  assert.equal(s.get(a.id), "things-fall-apart"); assert.equal(s.get(b.id), "things-fall-apart-bbbbbbbb");
  assert.equal(s.get(c.id), "checkout-cccccccc"); assert.equal(s.get(d.id), "item-dddddddd");
  ok(new Set(s.values()).size === 4, "slugs are unique");
  ok(![...s.values()].includes("checkout"), "no product can take the /checkout route");
  const e = item({ id: "eeeeeeee-0000-4000-8000-000000000005", name: "Things Fall Apart", created_at: "2026-05-01T00:00:00Z" });
  assert.equal(assignSlugs([a, b, c, d, e]).get(a.id), "things-fall-apart"); // a later product does not steal an existing slug
  assert.equal(productPath("EmmasBookstore", "things-fall-apart"), "/emmasbookstore/things-fall-apart");

  // findBySlug: exact, old id-suffixed address (redirect), wrong case (redirect), unknown (404)
  const all = [a, b, c, d];
  assert.deepEqual(((r) => r && [r.item.id, r.exact])(findBySlug(all, s, "things-fall-apart")), [a.id, true]);
  assert.deepEqual(((r) => r && [r.item.id, r.exact, r.slug])(findBySlug(all, s, "old-name-" + idSuffix(a.id))), [a.id, false, "things-fall-apart"]);
  assert.deepEqual(((r) => r && [r.item.id, r.exact])(findBySlug(all, s, "Things-Fall-Apart")), [a.id, false]);
  assert.equal(findBySlug(all, s, "no-such-product"), null);
  assert.equal(findBySlug(all, s, "checkout"), null); // the reserved word is not a product address

  // public / indexable rules: unavailable = 404, sold out stays, thin = noindex
  ok(!isPublicProduct(item({ id: "x", name: "x", available: false })), "unavailable product is not public (404)");
  ok(isPublicProduct(item({ id: "x", name: "x", stock: 0 })), "sold-out product is still a public page");
  const rich = item({ id: "r1", name: "Things Fall Apart", description: "Chinua Achebe's classic novel of Okonkwo and the coming of colonial rule to Igbo land." });
  const thin = item({ id: "t1", name: "Pen" }); const photoOnly = item({ id: "p1", name: "Pen", business_item_images: [img("i1", "p1")] });
  ok(isIndexableProduct(rich) && !isIndexableProduct(thin) && isIndexableProduct(photoOnly) && hasSubstance(photoOnly), "thin pages (name and price only) are not indexable");

  // metadata
  const rm = productMetadata(rich, biz, "emmasbookstore", "things-fall-apart", "mycorner.sbs");
  assert.equal(rm.title, "Things Fall Apart · Emma's Bookstore");
  ok(String(rm.description).startsWith("Chinua Achebe") && String(rm.description).length <= 160, "description comes from the product description");
  assert.equal((rm.alternates as { canonical: string }).canonical, "https://mycorner.sbs/emmasbookstore/things-fall-apart");
  ok(rm.robots === undefined, "an indexable product has no noindex");
  assert.equal(productMetadata(rich, biz, "emmasbookstore", "things-fall-apart", "www.mycorner.sbs").alternates && (productMetadata(rich, biz, "emmasbookstore", "things-fall-apart", "www.mycorner.sbs").alternates as { canonical: string }).canonical, "https://mycorner.sbs/emmasbookstore/things-fall-apart"); // the www twin still names the canonical host
  ok(productMetadata(rich, biz, "emmasbookstore", "things-fall-apart", "shop.example.ng").alternates === undefined, "no platform canonical on a customer's own domain (same rule as business pages)");
  const tm = productMetadata(thin, biz, "emmasbookstore", "pen", "mycorner.sbs");
  ok(JSON.stringify(tm.robots) === JSON.stringify({ index: false, follow: true }), "thin product is noindex,follow");
  const withImg = productMetadata(photoOnly, biz, "emmasbookstore", "pen", "mycorner.sbs");
  const og = (withImg.openGraph as { images: { url: string }[] }).images[0].url;
  ok(og === "https://example.supabase.co/storage/v1/object/public/business/u1/i1.jpg", "og:image is the product photo, absolute URL"); ok((withImg.twitter as { card: string }).card === "summary_large_image", "large twitter card with a photo");
  ok((rm.openGraph as { images: { url: string }[] }).images[0].url === "https://example.supabase.co/storage/v1/object/public/business-brand/u1/logo.png", "no product photo: the business logo is the share image");
  ok(((productMetadata(rich, { ...biz, logo_path: null }, "emmasbookstore", "things-fall-apart", "mycorner.sbs").openGraph as { images: { url: string }[] }).images[0].url).includes("icon-512"), "no photo, cover or logo: the site card");
  const other = item({ id: "o1", name: "Purple Hibiscus", description: "A novel by Chimamanda Ngozi Adichie about a girl growing up in Enugu." });
  ok(productTitle(other, biz) !== productTitle(rich, biz) && productDescription(other, biz) !== productDescription(rich, biz), "metadata differs between products");
  ok(productDescription(thin, biz) === "Pen from Emma's Bookstore for ₦5,000.00, Abuja. View details and contact the seller on My Corner." || productDescription(thin, biz).startsWith("Pen from Emma's Bookstore for"), "empty description falls back to real fields only");
  ok(clip("word ".repeat(100)).length <= 160 && clip("short") === "short", "clip");

  // structured data
  const j = productJsonLd(rich, biz, "emmasbookstore", "things-fall-apart") as Record<string, any>[];
  assert.equal(j[0]["@type"], "Product"); assert.equal(j[0].url, "https://mycorner.sbs/emmasbookstore/things-fall-apart");
  assert.deepEqual(j[0].offers, { "@type": "Offer", url: "https://mycorner.sbs/emmasbookstore/things-fall-apart", price: "5000.00", priceCurrency: "NGN", availability: "https://schema.org/InStock", seller: { "@type": "Organization", name: "Emma's Bookstore", url: "https://mycorner.sbs/emmasbookstore" } });
  ok(!/aggregateRating|review|brand|sku|gtin/i.test(JSON.stringify(j)), "no invented ratings, reviews, brand or identifiers");
  assert.equal(j[1]["@type"], "BreadcrumbList"); assert.equal(j[1].itemListElement.length, 2);
  assert.equal((productJsonLd(item({ id: "z", name: "Z", stock: 0, description: rich.description }), biz, "emmasbookstore", "z") as any[])[0].offers.availability, "https://schema.org/OutOfStock");
  const noPrice = productJsonLd(item({ id: "np", name: "Custom order", price: null, kind: "service" }), biz, "emmasbookstore", "custom-order") as Record<string, any>[];
  ok(noPrice.length === 2 && noPrice[0]["@type"] === "Service" && !("offers" in noPrice[0]), "service without a price: Service, no offer");
  const noPriceProduct = productJsonLd(item({ id: "np2", name: "Mystery box", price: null }), biz, "emmasbookstore", "mystery-box") as Record<string, any>[];
  ok(noPriceProduct.length === 1 && noPriceProduct[0]["@type"] === "BreadcrumbList", "product without a price: no Product block (Google needs offers), breadcrumb only");
  ok(!JSON.stringify(j).includes("data:"), "no data: images in structured data");

  // sitemap helpers
  assert.equal(pageNumber("1.xml"), 1); assert.equal(pageNumber("0.xml"), null); assert.equal(pageNumber("x.xml"), null); assert.equal(pageNumber("1"), null); assert.equal(pageNumber("2.xml.evil"), null);
  const big = Array.from({ length: 25000 }, (_, i) => ({ loc: `https://mycorner.sbs/u/${i}` }));
  ok(chunkCount(big.length) === 3 && chunkOf(big, 1).length === SITEMAP_CHUNK && chunkOf(big, 3).length === 5000 && chunkOf(big, 4).length === 0 && SITEMAP_CHUNK <= 50000, "25,000 URLs make 3 files, each under Google's 50,000 limit");
  ok(dedupe([{ loc: "a" }, { loc: "a" }, { loc: "b" }]).length === 2, "dedupe");
  const xml = urlsetXml([{ loc: "https://mycorner.sbs/a?x=1&y=2", lastmod: "2026-01-01T00:00:00.000Z" }]);
  ok(xml.includes("&amp;y=2") && xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), "xml escapes &");
  writeFileSync("/tmp/idx.xml", indexXml(["https://mycorner.sbs/sitemap-pages/1.xml"])); writeFileSync("/tmp/set.xml", xml);
  try { execFileSync("xmllint", ["--noout", "/tmp/idx.xml", "/tmp/set.xml"]); ok(true, "xmllint"); } catch (er) { ok(false, "sitemap XML is not well-formed: " + String(er)); }

  // sitemap against the database stand-in (real getProductEntries / getPageEntries code)
  const G = globalThis as any;
  const mk = (id: string, user_id: string, name: string, extra: any = {}) => ({ id, user_id, name, description: "A description that is certainly long enough to count.", available: true, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-06-01T00:00:00Z", ...extra });
  G.__DB = {
    businesses: [{ user_id: "u1", username: "EmmasBookstore", published: true }, { user_id: "u2", username: "draftshop", published: false }, { user_id: "u3", username: null, published: true }, { user_id: "u4", username: "second", published: true }],
    portfolios: [{ username: "ada" }, { username: "emmasbookstore" }],
    images: [{ id: "m1", item_id: "p-photo" }],
    items: [
      mk("11111111-0000-4000-8000-000000000001", "u1", "Things Fall Apart"),
      mk("22222222-0000-4000-8000-000000000002", "u1", "Things Fall Apart", { created_at: "2026-02-01T00:00:00Z" }),
      mk("33333333-0000-4000-8000-000000000003", "u1", "Hidden", { available: false }),
      mk("44444444-0000-4000-8000-000000000004", "u1", "Checkout"),
      mk("p-photo", "u1", "Pen", { description: "" }),
      mk("55555555-0000-4000-8000-000000000005", "u1", "Bare pen", { description: "" }),
      mk("66666666-0000-4000-8000-000000000006", "u2", "Draft business product"),
      mk("77777777-0000-4000-8000-000000000007", "u3", "No username product"),
      mk("88888888-0000-4000-8000-000000000008", "u4", "Things Fall Apart"),
    ],
  };
  let prods = (await getProductEntries()).map((x) => x.loc);
  const U = "https://mycorner.sbs";
  assert.deepEqual(prods.sort(), [`${U}/emmasbookstore/checkout-44444444`, `${U}/emmasbookstore/pen`, `${U}/emmasbookstore/things-fall-apart`, `${U}/emmasbookstore/things-fall-apart-22222222`, `${U}/second/things-fall-apart`].sort());
  ok(!prods.some((u) => /hidden|draft|no-username|bare|\/hq|admin|checkout$|order/.test(u)), "no unavailable, unpublished, thin, admin, checkout or order URLs");
  ok(new Set(prods).size === prods.length, "no duplicate URLs");
  const lm = (await getProductEntries()).find((x) => x.loc.endsWith("/second/things-fall-apart"))!.lastmod; assert.equal(lm, "2026-06-01T00:00:00.000Z");
  // the page uses assignSlugs on all of a business's items: the URLs in the sitemap must be exactly the ones the page resolves
  const bizItems = G.__DB.items.filter((i: any) => i.user_id === "u1");
  const slugs1 = assignSlugs(bizItems);
  for (const u of prods.filter((p) => p.includes("/emmasbookstore/"))) { const seg = u.split("/").pop()!; ok(!!findBySlug(bizItems, slugs1, seg)?.exact, `sitemap URL ${seg} resolves exactly on the page`); }
  const pages = (await getPageEntries()).map((x) => x.loc);
  ok(pages.includes(`${U}/`) && pages.includes(`${U}/pricing`) && pages.includes(`${U}/ada`) && pages.includes(`${U}/emmasbookstore`) && pages.includes(`${U}/second`), "main, portfolio and business pages are listed");
  ok(!pages.includes(`${U}/draftshop`) && pages.filter((u) => u === `${U}/emmasbookstore`).length === 1, "unpublished business excluded; a username shared by portfolio and business is listed once");
  ok(!pages.some((u) => /\/(hq|admin|api|order|login|signup|onboarding)/.test(u)), "no dashboard, admin, order or auth URLs");
  ok(pages.length === new Set(pages).size, "no duplicate page URLs");

  // more than 1000 rows: the old .limit(5000) silently stopped at 1000
  G.__DB.items = Array.from({ length: 2500 }, (_, i) => mk(`${String(i).padStart(8, "0")}-0000-4000-8000-000000000000`, "u1", `Product number ${i}`, { created_at: new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString() }));
  ok((await getProductEntries()).length === 2500, "all 2,500 products are read (paging past the 1,000-row cap)");
  G.__DB.businesses = Array.from({ length: 2100 }, (_, i) => ({ user_id: "b" + i, username: "shop" + i, published: true })); G.__DB.items = []; G.__DB.portfolios = [];
  ok((await getPageEntries()).length === 2100 + 2 + (await getPageEntries()).filter((x) => x.priority === 0.8).length, "all 2,100 business pages are read");
  // a failed read degrades instead of throwing
  G.__DB.fail = "business_items"; const quiet = console.error; console.error = () => {}; ok((await getProductEntries()).length === 0, "a failed read returns an empty product list, not an exception"); console.error = quiet;

  console.log(process.exitCode ? "FAILED" : `All ${n} checks passed.`);
})();
