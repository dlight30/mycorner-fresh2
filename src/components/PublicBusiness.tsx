import { AddToCart, CartButton, CartProvider } from "./CartUI";
import Atelier from "./biz/Atelier";
import Glow from "./biz/Glow";
import Savour from "./biz/Savour";
import Trade from "./biz/Trade";
import Fade from "./biz/Fade";
import Keystone from "./biz/Keystone";
import Occasion from "./biz/Occasion";
import Thread from "./biz/Thread";
import Carte from "./biz/Carte";
import Manor from "./biz/Manor";
import Ritual from "./biz/Ritual";
import Counsel from "./biz/Counsel";
import Forma from "./biz/Forma";
import Exposure from "./biz/Exposure";
import Shelf from "./biz/Shelf";
import Stay from "./biz/Stay";
import type { BizTplProps } from "./biz/shared";
import { resolveBrand } from "@/lib/brand";
import { BIZ_TEMPLATES, bizUrl, layoutOf, money, waLink, type BP, type Cat, type Item, type OrderSettings } from "@/lib/business";

const imgOf = (i: Item) => [...i.business_item_images].sort((a, b) => a.sort_order - b.sort_order);
function Status({ i }: { i: Item }) {
  const out = !i.available || i.stock === 0;
  if (out) return <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-600">{i.available ? "Sold out" : "Unavailable"}</span>;
  if (i.stock !== null && i.stock <= 5) return <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">Only {i.stock} left</span>;
  return null;
}
function Options({ i, cur }: { i: Item; cur: string }) {
  const groups = Object.entries(i.business_item_variants.reduce<Record<string, typeof i.business_item_variants>>((a, v) => ((a[v.group_name] ??= []).push(v), a), {}));
  if (!groups.length && !i.business_item_addons.length) return null;
  return (
    <div className="mt-3 space-y-2 text-sm">
      {groups.map(([g, vs]) => <p key={g} className="flex flex-wrap items-center gap-1.5"><span className="text-mist">{g}:</span>{vs.sort((a, b) => a.sort_order - b.sort_order).map((v) => <span key={v.id} className="rounded-full border border-steel/20 bg-white px-2.5 py-0.5">{v.label}{v.price_delta ? ` (${v.price_delta > 0 ? "+" : "-"}${money(Math.abs(v.price_delta), cur)})` : ""}</span>)}</p>)}
      {i.business_item_addons.length > 0 && <p className="flex flex-wrap items-center gap-1.5"><span className="text-mist">Add-ons:</span>{i.business_item_addons.map((a) => <span key={a.id} className="rounded-full border border-steel/20 bg-white px-2.5 py-0.5">{a.name} {a.price ? `+${money(a.price, cur)}` : "free"}</span>)}</p>}
    </div>
  );
}
function Action({ i, biz }: { i: Item; biz: BP }) {
  if (!i.available || i.stock === 0) return null;
  const svc = i.kind === "service"; const text = `Hi, I'd like to ask about ${i.name}.`;
  const cls = "btn !px-5 !py-2.5 mt-4"; const label = "Ask on WhatsApp";
  if (svc && i.contact_mode === "email" && biz.contact_email) return <a className={cls} href={`mailto:${biz.contact_email}?subject=${encodeURIComponent(i.name)}&body=${encodeURIComponent(text)}`}>Enquire by email</a>;
  if (svc && i.contact_mode === "phone" && biz.phone) return <a className={cls} href={`tel:${biz.phone}`}>Call to book</a>;
  return biz.whatsapp ? <a className={cls} href={waLink(biz.whatsapp, text)} target="_blank" rel="noopener noreferrer">{svc ? "Enquire on WhatsApp" : label}</a> : null;
}
const Price = ({ i, cur }: { i: Item; cur: string }) => (<p className="font-semibold">{i.price != null ? money(i.price, cur) : <span className="text-mist">Contact for price</span>}{i.unit_note && <span className="ml-1.5 text-sm font-normal text-mist">{i.unit_note}</span>}</p>);

function Buy({ i, biz, ordering }: { i: Item; biz: BP; ordering: boolean }) {
  if (!ordering || i.kind === "service" || i.price == null) return <Action i={i} biz={biz} />;
  if (!i.available || i.stock === 0) return null;
  return <AddToCart item={i} currency={biz.currency} />;
}
function Card({ i, biz, layout, ordering }: { i: Item; biz: BP; layout: ReturnType<typeof layoutOf>; ordering: boolean }) {
  const im = imgOf(i)[0];
  if (layout === "grid") return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-black/5 bg-white shadow-sm">
      {im ? <img src={bizUrl("business", im.path)} alt={i.name} loading="lazy" className="aspect-square w-full object-cover" /> : <div className="aspect-square bg-steel/10" />}
      <div className="flex flex-1 flex-col p-5"><div className="flex items-start justify-between gap-2"><h3 className="font-semibold">{i.name}</h3><Status i={i} /></div><Price i={i} cur={biz.currency} />{i.featured && <p className="mt-1 text-xs font-medium text-steel">Featured</p>}{i.description && <p className="mt-2 text-sm leading-relaxed text-mist">{i.description}</p>}<Options i={i} cur={biz.currency} /><div className="mt-auto"><Action i={i} biz={biz} /></div></div>
    </article>);
  return (
    <article className="flex gap-4 rounded-3xl border border-black/5 bg-white p-5 shadow-sm">
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{i.name}</h3>{i.featured && <span className="text-xs font-medium text-steel">Featured</span>}<Status i={i} /></div><Price i={i} cur={biz.currency} />{i.description && <p className="mt-2 text-sm leading-relaxed text-mist">{i.description}</p>}<Options i={i} cur={biz.currency} /><Buy i={i} biz={biz} ordering={ordering} /></div>
      {im && <img src={bizUrl("business", im.path)} alt={i.name} loading="lazy" className="h-28 w-28 shrink-0 rounded-2xl object-cover sm:h-36 sm:w-36" />}
    </article>);
}

type Props = { biz: BP; items: Item[]; cats: Cat[]; settings: OrderSettings | null; preview: boolean; branding?: boolean; trying?: string; sample?: boolean };
const TEMPLATE: Record<string, (p: BizTplProps) => JSX.Element> = { savour: Savour, trade: Trade, atelier: Atelier, glow: Glow, fade: Fade, keystone: Keystone, occasion: Occasion, thread: Thread, carte: Carte, manor: Manor, ritual: Ritual, counsel: Counsel, forma: Forma, exposure: Exposure, shelf: Shelf, stay: Stay };

/** Picks the layout. Classic is the original page below, untouched; every other template is a full layout themed by the business's brand settings. */
export default function PublicBusiness({ branding = true, ...p }: Props) {
  const Tpl = TEMPLATE[p.biz.template ?? "classic"]; if (!Tpl) return <Classic {...p} branding={branding} />;
  const t = BIZ_TEMPLATES.find((x) => x.id === p.biz.template)!; const b = resolveBrand(t.style, p.biz.brand);
  /* Ordering only runs on the live page: never in an owner preview or a template try-out, and never on sample content. */
  const ordering = !p.preview && !p.trying && !p.sample && !!p.settings?.orders_enabled;
  return (
    <CartProvider username={p.biz.username ?? ""} businessName={p.biz.name} currency={p.biz.currency}>
      <div data-biz data-template={t.id} className={`bz min-h-screen ${b.dark ? "bz-dark" : ""}`} style={b.vars}>
        {p.preview && !p.trying && <p className="bg-[#c6ff3d] px-4 py-2 text-center text-xs font-medium text-black">Preview. Only you can see this until you publish.</p>}
        <Tpl biz={p.biz} items={p.items} cats={p.cats} settings={p.settings} preview={p.preview} branding={branding} ordering={ordering} trying={p.trying} sample={p.sample} />
      </div>
      {ordering && <CartButton />}
    </CartProvider>
  );
}

function Classic({ biz, items, cats, settings, preview, branding = true, trying, sample }: Props) {
  const layout = layoutOf(biz.category); const ordering = !preview && !trying && !sample && !!settings?.orders_enabled;
  const sorted = [...items].sort((a, b) => Number(b.featured) - Number(a.featured) || a.sort_order - b.sort_order);
  const groups = [...cats.map((c) => ({ name: c.name, list: sorted.filter((i) => i.category_id === c.id) })), { name: cats.length ? "More" : "", list: sorted.filter((i) => !i.category_id || !cats.some((c) => c.id === i.category_id)) }].filter((g) => g.list.length);
  const socials = Object.entries(biz.socials ?? {}).filter(([, u]) => u);
  return (
    <CartProvider username={biz.username ?? ""} businessName={biz.name} currency={biz.currency}>
    <div data-site className="mx-auto max-w-5xl pb-24">
      {trying && <p className="m-4 rounded-2xl bg-steel/10 px-4 py-3 text-sm">Trying the {trying} template{sample ? " with sample content" : " with your real content"}. Ordering is off in previews and nothing is saved until you choose it.</p>}
      {preview && !trying && <p className="m-4 rounded-2xl bg-steel/10 px-4 py-3 text-sm">Preview. Only you can see this until you publish.</p>}
      <div className="h-44 w-full overflow-hidden bg-gradient-to-br from-steel/30 to-white sm:h-64 sm:rounded-b-[2.5rem]">{biz.cover_path && <img src={bizUrl("business-brand", biz.cover_path)} alt="" className="h-full w-full object-cover" />}</div>
      <header className="px-5 sm:px-8">
        <div className="-mt-12 flex items-end gap-4"><div className="h-24 w-24 shrink-0 overflow-hidden rounded-3xl border-4 border-white bg-white shadow-md">{biz.logo_path ? <img src={bizUrl("business-brand", biz.logo_path)} alt={`${biz.name} logo`} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-2xl font-semibold text-steel">{biz.name[0]}</div>}</div></div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{biz.name}</h1>
        <p className="mt-1 text-mist">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
        {biz.description && <p className="mt-4 max-w-2xl whitespace-pre-wrap leading-relaxed">{biz.description}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          {biz.whatsapp && <a href={waLink(biz.whatsapp, `Hi ${biz.name}, I found you on My Corner.`)} target="_blank" rel="noopener noreferrer" className="btn !bg-emerald-700 hover:!bg-emerald-800">Chat on WhatsApp</a>}
          {biz.phone && <a href={`tel:${biz.phone}`} className="btn-ghost">{biz.phone}</a>}
          {biz.contact_email && <a href={`mailto:${biz.contact_email}`} className="btn-ghost">{biz.contact_email}</a>}
          {socials.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="btn-ghost capitalize">{k}</a>)}
        </div>
        {biz.opening_hours && <div className="mt-6 max-w-sm rounded-2xl border border-black/5 bg-white p-4 text-sm"><p className="font-medium">Opening hours</p><p className="mt-1 whitespace-pre-line text-mist">{biz.opening_hours}</p></div>}
      </header>
      <main className="mt-10 space-y-10 px-5 sm:px-8">
        {items.length === 0 && <p className="rounded-3xl border border-black/5 bg-white p-8 text-center text-mist">Nothing has been added yet. Check back soon.</p>}
        {groups.map((g) => (<section key={g.name || "all"} aria-label={g.name || "Items"}>{g.name && <h2 className="mb-4 text-xl font-semibold tracking-tight">{g.name}</h2>}
          <div className={layout === "grid" ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3" : "space-y-4"}>{g.list.map((i) => <Card key={i.id} i={i} biz={biz} layout={layout} ordering={ordering} />)}</div></section>))}
      </main>
      {branding ? <footer className="px-5 py-12 text-center text-sm text-mist">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="font-medium text-steel underline">My Corner</a></footer> : <div className="h-12" />}
      {biz.whatsapp && !preview && <a href={waLink(biz.whatsapp, `Hi ${biz.name}!`)} target="_blank" rel="noopener noreferrer" className="btn fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-10 !bg-emerald-700 shadow-lg sm:hidden">WhatsApp</a>}
      {ordering && <CartButton />}
    </div>
    </CartProvider>
  );
}
