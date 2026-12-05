import type { Metadata } from "next";
import { bizUrl, money, type BP, type Item } from "@/lib/business";
import { absoluteUrl, isPlatformHost } from "@/lib/site-url";
import { DEFAULT_OG, SITE_NAME } from "@/lib/seo";
import { productPath } from "@/lib/product-slug";

/** A seller marks a product "Available" or not in the dashboard. Unavailable products are not public pages (404) and are not in the sitemap. Sold-out ones (stock 0) stay, marked out of stock. */
export const isPublicProduct = (i: Pick<Item, "available">) => !!i.available;

const sortedImages = (i: Item) => [...i.business_item_images].sort((a, b) => a.sort_order - b.sort_order).map((m) => bizUrl("business", m.path)).filter((u) => !u.startsWith("data:"));
export const productImages = sortedImages;

/** A page with only a name and a price is thin. It needs a real description (30+ characters) or at least one photo to be offered to Google; otherwise it still opens for visitors but says noindex and stays out of the sitemap. */
export const hasSubstance = (i: { description: string; business_item_images: unknown[] }) => i.description.trim().length >= 30 || i.business_item_images.length > 0;
export const isIndexableProduct = (i: { available: boolean; description: string; business_item_images: unknown[] }) => isPublicProduct(i) && hasSubstance(i);

/** Thin pages stay crawlable for their links but are kept out of search results. */
const NOINDEX_FOLLOW: NonNullable<Metadata["robots"]> = { index: false, follow: true };

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
/** At most `max` characters, cut at a word boundary, with an ellipsis only when something was cut. */
export function clip(text: string, max = 160): string {
  const t = clean(text); if (t.length <= max) return t;
  const cut = t.slice(0, max - 1); const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,.;:!-]+$/, "")}…`;
}

/** The meta description: the product's own description; if it has none, a sentence built only from real fields (name, business, price, place). */
export function productDescription(i: Item, biz: BP): string {
  if (clean(i.description)) return clip(i.description);
  const price = i.price != null ? ` for ${money(i.price, biz.currency)}` : "";
  return clip(`${i.name} from ${biz.name}${price}${biz.location ? `, ${biz.location}` : ""}. View details and contact the seller on My Corner.`);
}
export const productTitle = (i: Item, biz: BP) => `${i.name} · ${biz.name}`;

/** The platform address of a product, or undefined on a customer's own domain (same rule as pageCanonical for business pages: their domain is their canonical). */
export const productCanonical = (username: string, slug: string, requestHost: string | null | undefined) => isPlatformHost(requestHost) ? absoluteUrl(productPath(username, slug)) : undefined;

export function productMetadata(i: Item, biz: BP, username: string, slug: string, requestHost: string | null | undefined): Metadata {
  const canonical = productCanonical(username, slug, requestHost);
  const title = productTitle(i, biz); const description = productDescription(i, biz);
  const own = productImages(i)[0] ?? (biz.cover_path ? bizUrl("business-brand", biz.cover_path) : biz.logo_path ? bizUrl("business-brand", biz.logo_path) : undefined);
  const image = own && !own.startsWith("data:") ? own : undefined;
  const images = image ? [{ url: image, alt: i.name }] : [DEFAULT_OG];
  return {
    title, description,
    ...(canonical ? { alternates: { canonical } } : {}),
    robots: isIndexableProduct(i) ? undefined : NOINDEX_FOLLOW,
    openGraph: { ...(canonical ? { url: canonical } : {}), title, description, siteName: SITE_NAME, type: "website", locale: "en_NG", images },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: images.map((m) => m.url) },
  };
}

const schemaAvailability = (i: Item) => (i.stock === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock");

/**
 * Schema.org JSON-LD for a product page, using only facts that exist:
 *  - Product (Google's Product snippet) for products and menu items, but ONLY when the product has a price, because Google requires offers, a review or a rating and My Corner has no reviews or ratings of products. A priced Offer carries price, currency, availability, URL and the seller.
 *  - Service (not a Google rich result, but accurate) for services.
 *  - BreadcrumbList: business, then product.
 * No ratings, reviews, brand, SKU or GTIN are ever made up. Price is the base price; option price changes are not folded in.
 */
export function productJsonLd(i: Item, biz: BP, username: string, slug: string): object[] {
  const url = absoluteUrl(productPath(username, slug)); const bizPage = absoluteUrl(`/${encodeURIComponent(username.toLowerCase())}`);
  const images = productImages(i); const seller = { "@type": "Organization", name: biz.name, url: bizPage };
  const description = clean(i.description) ? clean(i.description).slice(0, 5000) : undefined;
  const offer = i.price != null ? { "@type": "Offer", url, price: i.price.toFixed(2), priceCurrency: biz.currency, availability: schemaAvailability(i), seller } : undefined;
  const out: object[] = [];
  if (i.kind === "service") out.push({ "@context": "https://schema.org", "@type": "Service", name: i.name, url, ...(description ? { description } : {}), ...(images.length ? { image: images } : {}), provider: seller, ...(offer ? { offers: offer } : {}) });
  else if (offer) out.push({ "@context": "https://schema.org", "@type": "Product", name: i.name, url, ...(description ? { description } : {}), ...(images.length ? { image: images } : {}), offers: offer });
  out.push({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: biz.name, item: bizPage }, { "@type": "ListItem", position: 2, name: i.name, item: url }] });
  return out;
}
