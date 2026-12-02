import { AddToCart } from "../CartUI";
import { bizUrl, money, waLink, type BP, type Cat, type Item, type OrderSettings } from "@/lib/business";

export type BizTplProps = { biz: BP; items: Item[]; cats: Cat[]; settings: OrderSettings | null; preview: boolean; branding: boolean; ordering: boolean; trying?: string; sample?: boolean };
export type Group = { id: string; name: string; list: Item[] };

export const imgOf = (i: Item) => [...i.business_item_images].sort((a, b) => a.sort_order - b.sort_order).map((m) => bizUrl("business", m.path));
export const brandImg = (p: string | null) => (p ? bizUrl("business-brand", p) : null);
export const sortItems = (items: Item[]) => [...items].sort((a, b) => Number(b.featured) - Number(a.featured) || a.sort_order - b.sort_order);
/** Items by category in the owner's category order; anything uncategorised lands in a trailing group. */
export function groupItems(items: Item[], cats: Cat[], rest = "More"): Group[] {
  const s = sortItems(items); const known = new Set(cats.map((c) => c.id));
  const g: Group[] = cats.map((c) => ({ id: c.id, name: c.name, list: s.filter((i) => i.category_id === c.id) }));
  g.push({ id: "more", name: cats.length ? rest : "", list: s.filter((i) => !i.category_id || !known.has(i.category_id)) });
  return g.filter((x) => x.list.length);
}
export const soldOut = (i: Item) => !i.available || i.stock === 0;
export const socialsOf = (b: BP) => Object.entries(b.socials ?? {}).filter(([, u]) => u);
export const initial = (b: BP) => (b.name?.trim()[0] ?? "•").toUpperCase();

export function TryBar({ name, sample }: { name?: string; sample?: boolean }) {
  return name ? <p className="relative z-50 bg-[#c6ff3d] px-4 py-2 text-center text-xs font-medium text-black">Trying the {name} template{sample ? " with sample content so you can explore a full website" : " with your real content"}. {sample ? "Your own items replace it as soon as you add them. " : ""}Ordering is off in previews and nothing is saved until you choose it.</p> : null;
}
export function Brandmark({ b, className = "" }: { b: BP; className?: string }) {
  const l = brandImg(b.logo_path);
  return l ? <img src={l} alt={`${b.name} logo`} className={`object-cover ${className}`} /> : <span aria-hidden className={`bz-accent grid place-items-center font-semibold ${className}`}>{initial(b)}</span>;
}
export function Status({ i }: { i: Item }) {
  if (soldOut(i)) return <span className="bz-tag">{i.available ? "Sold out" : "Unavailable"}</span>;
  if (i.stock !== null && i.stock <= 5) return <span className="bz-tag bz-tag-warm">Only {i.stock} left</span>;
  return null;
}
export const Price = ({ i, cur, className = "" }: { i: Item; cur: string; className?: string }) => (<span className={`bz-price ${className}`}>{i.price != null ? money(i.price, cur) : <span className="bz-muted">Contact for price</span>}{i.unit_note && <span className="bz-muted ml-1.5 text-[.8em] font-normal">{i.unit_note}</span>}</span>);
export function Options({ i, cur }: { i: Item; cur: string }) {
  const groups = Object.entries(i.business_item_variants.reduce<Record<string, Item["business_item_variants"]>>((a, v) => ((a[v.group_name] ??= []).push(v), a), {}));
  if (!groups.length && !i.business_item_addons.length) return null;
  const chip = "bz-chip";
  return (
    <div className="mt-3 space-y-1.5 text-sm">
      {groups.map(([g, vs]) => <p key={g} className="flex flex-wrap items-center gap-1.5"><span className="bz-muted">{g}:</span>{[...vs].sort((a, b) => a.sort_order - b.sort_order).map((v) => <span key={v.id} className={`${chip} ${v.stock === 0 ? "line-through opacity-50" : ""}`}>{v.label}{v.price_delta ? ` (${v.price_delta > 0 ? "+" : "-"}${money(Math.abs(v.price_delta), cur)})` : ""}</span>)}</p>)}
      {i.business_item_addons.length > 0 && <p className="flex flex-wrap items-center gap-1.5"><span className="bz-muted">Add-ons:</span>{i.business_item_addons.map((a) => <span key={a.id} className={chip}>{a.name} {a.price ? `+${money(a.price, cur)}` : "free"}</span>)}</p>}
    </div>
  );
}
/** One-tap contact for an item: honours the item's contact mode, falls back to WhatsApp. Returns null if the owner gave no way to reach them. */
export function Action({ i, biz, label, className = "bz-btn" }: { i: Item; biz: BP; label?: string; className?: string }) {
  if (soldOut(i)) return null;
  const svc = i.kind === "service"; const text = `Hi, I'd like to ${svc ? "book" : "ask about"} ${i.name}.`;
  if (svc && i.contact_mode === "email" && biz.contact_email) return <a className={className} href={`mailto:${biz.contact_email}?subject=${encodeURIComponent(i.name)}&body=${encodeURIComponent(text)}`}>{label ?? "Enquire by email"}</a>;
  if (svc && i.contact_mode === "phone" && biz.phone) return <a className={className} href={`tel:${biz.phone}`}>{label ? label : "Call to book"}</a>;
  return biz.whatsapp ? <a className={className} href={waLink(biz.whatsapp, text)} target="_blank" rel="noopener noreferrer">{label ?? (svc ? "Enquire on WhatsApp" : "Ask on WhatsApp")}</a> : null;
}
/** Cart when ordering is live for this item, otherwise the contact action. */
export function Buy({ i, biz, ordering, label, className }: { i: Item; biz: BP; ordering: boolean; label?: string; className?: string }) {
  if (!ordering || i.kind === "service" || i.price == null) return <Action i={i} biz={biz} label={label} className={className} />;
  if (soldOut(i)) return null;
  return <AddToCart item={i} currency={biz.currency} />;
}
/** Contact buttons used in several footers. */
export function ContactLinks({ b, className = "bz-btn-line" }: { b: BP; className?: string }) {
  return (<>
    {b.whatsapp && <a className={className} href={waLink(b.whatsapp, `Hi ${b.name}, I found you on My Corner.`)} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
    {b.phone && <a className={className} href={`tel:${b.phone}`}>{b.phone}</a>}
    {b.contact_email && <a className={className} href={`mailto:${b.contact_email}`}>{b.contact_email}</a>}
    {socialsOf(b).map(([k, u]) => <a key={k} className={`${className} capitalize`} href={u} target="_blank" rel="noopener noreferrer">{k}</a>)}
  </>);
}
export const primaryContact = (b: BP): { href: string; label: string; ext: boolean } | null =>
  b.whatsapp ? { href: waLink(b.whatsapp, `Hi ${b.name}!`), label: "WhatsApp", ext: true } : b.phone ? { href: `tel:${b.phone}`, label: "Call", ext: false } : b.contact_email ? { href: `mailto:${b.contact_email}`, label: "Email", ext: false } : null;
export function Footer({ branding }: { branding: boolean }) {
  return branding ? <footer className="bz-muted px-5 py-10 text-center text-xs">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-8" />;
}
export function Empty({ text = "Nothing has been added yet. Check back soon." }: { text?: string }) { return <p className="bz-surface bz-border p-10 text-center bz-muted">{text}</p>; }
