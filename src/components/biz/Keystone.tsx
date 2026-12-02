import Motion from "../templates/Motion";
import { Filter, Gallery } from "./BizFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";
import { money } from "@/lib/business";

/** Free · real estate agents and property managers. Listing-first: filter by type, swap photos on every card, price up front, and a viewing request on each property. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
const STEPS: [string, string][] = [["Browse", "Look through the listings and shortlist the ones that fit your budget and area."], ["Book a viewing", "Message us on the listing you like and we will arrange a time that suits you."], ["Move in", "We help with the paperwork and the handover, so the keys reach you without stress."]];
export default function Keystone({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "More listings"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path); const ext = pc?.ext ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const sorted = sortItems(items); const hero = cover ?? (sorted[0] ? imgOf(sorted[0])[0] : null) ?? null;
  const prices = items.map((i) => i.price).filter((p): p is number => p != null); const from = prices.length ? money(Math.min(...prices), biz.currency) : null;
  const names = groups.map((g) => g.name).filter(Boolean); const hours = (biz.opening_hours ?? "").split("\n")[0]?.trim();
  const facts: [string, string][] = [["Listings", items.length ? String(items.length) : "Coming soon"], ["Prices from", from ?? "On request"], ["Based in", biz.location || "Call for details"]];
  return (
    <div id="top" className="overflow-x-clip">
      <Motion /><TryBar name={trying} sample={sample} />
      <header className="bz-surface sticky top-0 z-30 border-b backdrop-blur"><div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3 sm:px-8"><a href="#top" className="flex min-w-0 items-center gap-3"><Brandmark b={biz} className="h-10 w-10 shrink-0 rounded-[var(--r-sm)] text-base" /><span className="truncate font-bold tracking-tight">{biz.name}</span></a>
        <nav aria-label="Sections" className="ml-auto flex items-center gap-5 text-sm font-medium">{items.length > 0 && <a href="#listings" className="hidden hover:underline sm:block">Listings</a>}<a href="#process" className="hidden hover:underline sm:block">How it works</a><a href="#agent" className="hidden hover:underline sm:block">Contact</a>{pc && <a href={pc.href} {...ext} className="bz-btn !py-2">{pc.label === "Call" ? "Call us" : "Book a viewing"}</a>}</nav></div></header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-12 pt-10 sm:px-8 md:grid-cols-12 md:pb-20 md:pt-16">
        <div className="md:col-span-6">
          <p className="tpl-rise bz-eyebrow">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(2.75rem,7.5vw,5.75rem)] font-bold leading-[.95] tracking-[-.04em]" style={d(".08s")}>{biz.name}</h1>
          <p className="tpl-rise mt-5 text-xl font-medium tracking-tight" style={d(".14s")}>Find a place that feels like yours.</p>
          {biz.description && <p className="tpl-rise bz-muted mt-5 max-w-lg whitespace-pre-line text-lg leading-relaxed" style={d(".2s")}>{biz.description}</p>}
          <div className="tpl-rise mt-8 flex flex-wrap gap-3" style={d(".26s")}>{items.length > 0 && <a href="#listings" className="bz-btn !px-8 !py-3.5">View listings</a>}{pc && <a href={pc.href} {...ext} className="bz-btn-line !px-8 !py-3.5">Talk to an agent</a>}</div>
        </div>
        <div className="tpl-rise md:col-span-6" style={d(".18s")}><div className="bz-soft relative aspect-[5/4] overflow-hidden [border-radius:var(--r)]">{hero ? <img data-parallax="1" src={hero} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center"><Brandmark b={biz} className="h-28 w-28 rounded-full text-5xl" /></div>}</div></div>
      </section>

      <dl className="border-y"><div className="mx-auto grid max-w-6xl divide-y px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">{facts.map(([k, v]) => <div key={k} className="py-5 sm:px-6 sm:first:pl-0"><dt className="bz-eyebrow">{k}</dt><dd className="mt-1.5 line-clamp-1 text-2xl font-semibold tracking-tight">{v}</dd></div>)}</div></dl>

      <section id="listings" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 sm:px-8 md:py-24">
        <h2 data-reveal className="text-[clamp(2rem,4.5vw,3.5rem)] font-bold tracking-[-.035em]">Available properties</h2>
        {items.length === 0 ? <div className="mt-8"><Empty text="New listings are coming soon." /></div> : (
          <div className="mt-8"><Filter names={names}>
            {groups.map((g) => (
              <section key={g.id} data-cat={g.name} aria-label={g.name || "Listings"} className="mb-12 last:mb-0">
                {g.name && <h3 className="bz-eyebrow mb-5">{g.name}</h3>}
                <ul className="grid gap-8 md:grid-cols-2">{g.list.map((i) => (
                  <li key={i.id} data-reveal className="bz-surface bz-border overflow-hidden p-3 sm:p-4">
                    <div className="relative"><Gallery srcs={imgOf(i)} alt={i.name} ratio="aspect-[4/3]" />{i.featured && <span className="bz-accent absolute left-3 top-3 px-3 py-1 text-xs font-semibold [border-radius:var(--r-sm)]">Featured</span>}</div>
                    <div className="p-2 pt-5 sm:p-3 sm:pt-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><Price i={i} cur={biz.currency} className="text-2xl" /><Status i={i} /></div>
                      <h4 className="mt-2 text-xl font-semibold tracking-tight">{i.name}</h4>
                      {i.description && <p className="bz-muted mt-2 leading-relaxed">{i.description}</p>}
                      <Options i={i} cur={biz.currency} />
                      <div className="mt-5"><Buy i={i} biz={biz} ordering={ordering} label="Book a viewing" className="bz-btn !px-6 !py-3" /></div>
                    </div>
                  </li>))}</ul>
              </section>))}
          </Filter></div>)}
      </section>

      <section id="process" className="bz-soft scroll-mt-16 border-y"><div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
        <h2 data-reveal className="text-[clamp(2rem,4.5vw,3.5rem)] font-bold tracking-[-.035em]">How it works</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">{STEPS.map(([t, x], n) => <li key={t} data-reveal><span className="bz-accent-text text-5xl font-bold tabular-nums">{String(n + 1).padStart(2, "0")}</span><h3 className="mt-3 text-xl font-semibold">{t}</h3><p className="bz-muted mt-2 leading-relaxed">{x}</p></li>)}</ol>
      </div></section>

      <section id="agent" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 sm:px-8 md:py-24"><div className="bz-accent grid gap-8 p-8 [border-radius:var(--r)] sm:p-12 md:grid-cols-12 md:items-center">
        <div className="md:col-span-7"><h2 className="text-[clamp(1.9rem,4.5vw,3.5rem)] font-bold leading-[1.02] tracking-[-.035em]">Ready to see it in person?</h2><p className="mt-4 max-w-md text-lg opacity-85">{biz.location ? `We cover ${biz.location} and the areas around it. ` : ""}{hours ? `Viewings: ${hours}.` : "Message us to arrange a viewing."}</p></div>
        <div className="flex flex-wrap gap-2 md:col-span-5 md:justify-end [&_a]:!border-current [&_a]:!text-[inherit]"><ContactLinks b={biz} /></div>
      </div></section>
      <Footer branding={branding} />
    </div>
  );
}
