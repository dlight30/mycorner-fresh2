import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { CartButton, CartProvider, AddToCart } from "@/components/CartUI";
import { bizUrl, money, waLink, type BP, type Item } from "@/lib/business";
import { getBusiness } from "@/lib/business-server";
import { assignSlugs, findBySlug, productPath } from "@/lib/product-slug";
import { isPublicProduct, productImages, productJsonLd, productMetadata } from "@/lib/product-seo";
import { createClient } from "@/lib/supabase/server";
import { jsonLd } from "@/lib/seo";

/** A public page for one product, /{business}/{product}. It reads only what the business page already reads (getBusiness is request-cached, so metadata and page share one lookup).
 *  404 when the business is not published (an owner previewing their draft does not count), when the name matches no product, or when the seller marked the product unavailable.
 *  Ordering, payment and checkout are not touched: the "Add to cart" button is the same component the business page uses, and it hands off to the same /{business}/checkout. */
export const dynamic = "force-dynamic";
type P = { params: { username: string; product: string } };

async function load({ params }: P) {
  const d = await getBusiness(params.username);
  if (!d || d.preview) return null;
  const slugs = assignSlugs(d.items); const hit = findBySlug(d.items, slugs, params.product);
  if (!hit || !isPublicProduct(hit.item)) return null;
  return { ...d, ...hit, slugs, username: (d.biz.username ?? params.username).toLowerCase() };
}

export async function generateMetadata(p: P): Promise<Metadata> {
  const r = await load(p);
  if (!r) return { title: "Product not found", robots: { index: false } };
  return productMetadata(r.item, r.biz, r.username, r.slug, headers().get("host"));
}

const feat = async (uid: string, k: string) => !!(await createClient().rpc("public_feature", { uid, k, p_kind: "business" })).data;

function Options({ i, cur }: { i: Item; cur: string }) {
  const groups = Object.entries(i.business_item_variants.reduce<Record<string, Item["business_item_variants"]>>((a, v) => ((a[v.group_name] ??= []).push(v), a), {}));
  if (!groups.length && !i.business_item_addons.length) return null;
  const chip = "rounded-full border border-steel/20 bg-white px-2.5 py-0.5";
  return (
    <div className="mt-5 space-y-2 text-sm">
      {groups.map(([g, vs]) => <p key={g} className="flex flex-wrap items-center gap-1.5"><span className="text-mist">{g}:</span>{[...vs].sort((a, b) => a.sort_order - b.sort_order).map((v) => <span key={v.id} className={`${chip} ${v.stock === 0 ? "line-through opacity-50" : ""}`}>{v.label}{v.price_delta ? ` (${v.price_delta > 0 ? "+" : "-"}${money(Math.abs(v.price_delta), cur)})` : ""}</span>)}</p>)}
      {i.business_item_addons.length > 0 && <p className="flex flex-wrap items-center gap-1.5"><span className="text-mist">Add-ons:</span>{i.business_item_addons.map((a) => <span key={a.id} className={chip}>{a.name} {a.price ? `+${money(a.price, cur)}` : "free"}</span>)}</p>}
    </div>
  );
}

function Contact({ i, biz }: { i: Item; biz: BP }) {
  const svc = i.kind === "service"; const text = `Hi, I'd like to ask about ${i.name}.`; const cls = "btn-ghost";
  if (svc && i.contact_mode === "email" && biz.contact_email) return <a className={cls} href={`mailto:${biz.contact_email}?subject=${encodeURIComponent(i.name)}&body=${encodeURIComponent(text)}`}>Enquire by email</a>;
  if (svc && i.contact_mode === "phone" && biz.phone) return <a className={cls} href={`tel:${biz.phone}`}>Call to book</a>;
  return biz.whatsapp ? <a className={cls} href={waLink(biz.whatsapp, text)} target="_blank" rel="noopener noreferrer">{svc ? "Enquire on WhatsApp" : "Ask on WhatsApp"}</a> : null;
}

export default async function Page(p: P) {
  const r = await load(p);
  if (!r) notFound();
  const { biz, item: i, slug, username, settings, slugs } = r;
  /* An old or differently-cased address (renamed product, upper-case letters) goes permanently to the current one, so there is one URL per product. */
  if (!r.exact || p.params.username !== username) permanentRedirect(productPath(username, slug));
  const noBrand = await feat(biz.user_id, "remove_branding");
  const images = productImages(i); const out = i.stock === 0;
  const canOrder = !!settings?.orders_enabled && i.kind !== "service" && i.price != null && !out;
  const more = [...r.items].filter((x) => x.id !== i.id && isPublicProduct(x)).sort((a, b) => Number(b.featured) - Number(a.featured) || a.sort_order - b.sort_order).slice(0, 6);
  const bizHref = `/${encodeURIComponent(username)}`;
  return (
    <CartProvider username={biz.username ?? username} businessName={biz.name} currency={biz.currency}>
      {productJsonLd(i, biz, username, slug).map((o, n) => <script key={n} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(o) }} />)}
      <div data-site className="mx-auto max-w-5xl px-5 pb-24 pt-6 sm:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-mist"><Link href={bizHref} className="underline">{biz.name}</Link><span aria-hidden> / </span><span>{i.name}</span></nav>
        <article className="mt-6 grid gap-8 md:grid-cols-2">
          <div>
            {images[0] ? <img src={images[0]} alt={i.name} className="aspect-square w-full rounded-3xl border border-black/5 bg-white object-cover" /> : <div className="aspect-square w-full rounded-3xl bg-steel/10" />}
            {images.length > 1 && <ul className="mt-3 grid grid-cols-4 gap-2">{images.slice(1, 9).map((u, n) => <li key={u}><img src={u} alt={`${i.name}, photo ${n + 2}`} loading="lazy" className="aspect-square w-full rounded-2xl border border-black/5 object-cover" /></li>)}</ul>}
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{i.name}</h1>
            <p className="mt-1 text-sm text-mist">Sold by <Link href={bizHref} className="underline">{biz.name}</Link>{biz.location ? ` · ${biz.location}` : ""}</p>
            <p className="mt-4 text-2xl font-semibold">{i.price != null ? money(i.price, biz.currency) : <span className="text-base font-normal text-mist">Contact for price</span>}{i.unit_note && <span className="ml-1.5 text-sm font-normal text-mist">{i.unit_note}</span>}</p>
            {out && <p className="mt-2"><span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-600">Sold out</span></p>}
            {!out && i.stock !== null && i.stock <= 5 && <p className="mt-2"><span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">Only {i.stock} left</span></p>}
            {i.description && <p className="mt-5 whitespace-pre-wrap leading-relaxed">{i.description}</p>}
            <Options i={i} cur={biz.currency} />
            {!out && canOrder && <AddToCart item={i} currency={biz.currency} />}
            <div className="mt-5 flex flex-wrap gap-2">{!out && <Contact i={i} biz={biz} />}<Link href={bizHref} className="btn-ghost">More from {biz.name}</Link></div>
          </div>
        </article>
        {more.length > 0 && (
          <section aria-label={`More from ${biz.name}`} className="mt-14">
            <h2 className="mb-4 text-xl font-semibold tracking-tight">More from {biz.name}</h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{more.map((x) => { const im = [...x.business_item_images].sort((a, b) => a.sort_order - b.sort_order)[0]; return (
              <li key={x.id}><Link href={productPath(username, slugs.get(x.id)!)} className="flex gap-3 rounded-2xl border border-black/5 bg-white p-3 shadow-sm">
                {im ? <img src={bizUrl("business", im.path)} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-xl object-cover" /> : <div className="h-16 w-16 shrink-0 rounded-xl bg-steel/10" />}
                <span className="min-w-0"><span className="block truncate font-medium">{x.name}</span><span className="text-sm text-mist">{x.price != null ? money(x.price, biz.currency) : "Contact for price"}</span></span>
              </Link></li>); })}</ul>
          </section>
        )}
        {!noBrand ? <footer className="py-12 text-center text-sm text-mist">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="font-medium text-steel underline">My Corner</a></footer> : <div className="h-12" />}
      </div>
      {canOrder && <CartButton />}
    </CartProvider>
  );
}
