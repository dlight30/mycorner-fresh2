import Motion from "../templates/Motion";
import { Gallery } from "./BizFx";
import { Slideshow, Viewing } from "./PremiumFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, Price, Status, TryBar, brandImg, groupItems, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";
import { money } from "@/lib/business";

/** Premium · luxury real estate agencies. A full-screen property slideshow, a collection set as editorial rows with a specification table, and a private-viewing request. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
export default function Manor({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "The collection"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path); const ext = pc?.ext ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const withImg = sortItems(items).filter((i) => imgOf(i).length > 0);
  const slides = withImg.slice(0, 5).map((i) => ({ src: imgOf(i)[0], title: i.name, sub: i.price != null ? `${money(i.price, biz.currency)}${i.unit_note ? ` · ${i.unit_note}` : ""}` : "Price on request", href: `#p-${i.id}` }));
  const prices = items.map((i) => i.price).filter((p): p is number => p != null); const from = prices.length ? money(Math.min(...prices), biz.currency) : null;
  const stats: [string, string][] = [["Properties", items.length ? String(items.length) : "Coming soon"], ["Prices from", from ?? "On request"], ["Based in", biz.location || "Call for details"]];
  return (
    <div id="top" className="overflow-x-clip">
      <Motion /><TryBar name={trying} sample={sample} />
      <section className="relative isolate flex min-h-[100svh] flex-col text-white">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_60%_30%,#3a352c,#0e0d0b)]">{slides.length > 0 ? <Slideshow slides={slides} /> : cover ? <><img src={cover} alt="" className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/55" /></> : null}</div>
        <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-6 sm:px-8"><a href="#top" className="flex min-w-0 items-center gap-3"><Brandmark b={biz} className="h-10 w-10 shrink-0 rounded-full text-base" /><span className="hidden truncate text-lg font-medium tracking-tight sm:block">{biz.name}</span></a>
          <nav aria-label="Sections" className="flex items-center gap-5 text-sm font-medium">{items.length > 0 && <a href="#collection" className="hidden hover:underline sm:block">Collection</a>}<a href="#contact" className="hidden hover:underline sm:block">Contact</a><a href="#viewing" className="rounded-full border border-white/70 px-5 py-2 transition hover:bg-white hover:text-black">Private viewing</a></nav></header>
        <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-end px-5 pb-28 pt-20 sm:px-8 sm:pb-24"><div className="pointer-events-auto max-w-3xl">
          <p className="tpl-rise text-xs uppercase tracking-[.36em] text-white/75">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(3rem,9vw,7.5rem)] font-light leading-[.94] tracking-[-.02em]" style={d(".08s")}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise mt-6 max-w-xl whitespace-pre-line text-lg leading-relaxed text-white/85" style={d(".16s")}>{biz.description}</p>}
          <div className="tpl-rise mt-9 flex flex-wrap gap-3" style={d(".24s")}><a href="#viewing" className="bz-btn !px-8 !py-3.5">Request a viewing</a>{items.length > 0 && <a href="#collection" className="inline-flex items-center rounded-full border border-white/70 px-8 py-3.5 text-sm font-semibold transition hover:bg-white hover:text-black">View the collection</a>}</div>
        </div></div>
      </section>

      <dl className="border-b"><div className="mx-auto grid max-w-7xl divide-y px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">{stats.map(([k, v]) => <div key={k} className="py-7 text-center sm:px-6"><dt className="bz-eyebrow">{k}</dt><dd className="mt-2 line-clamp-1 text-3xl font-light tracking-tight">{v}</dd></div>)}</div></dl>

      <section id="collection" className="mx-auto max-w-7xl scroll-mt-4 px-5 py-16 sm:px-8 md:py-28">
        <h2 data-reveal className="text-[clamp(2rem,5vw,4rem)] font-light tracking-[-.02em]">The collection</h2>
        {items.length === 0 && <div className="mt-10"><Empty text="New properties are coming soon." /></div>}
        <div className="mt-6">{groups.map((g) => (
          <section key={g.id} aria-label={g.name || "Properties"}>
            {g.name && <h3 className="bz-eyebrow mt-14 border-b pb-3">{g.name}</h3>}
            {g.list.map((i, n) => { const specs = Object.entries(i.business_item_variants.reduce<Record<string, string[]>>((a, v) => ((a[v.group_name] ??= []).push(v.label), a), {})); return (
              <article key={i.id} id={`p-${i.id}`} className="grid scroll-mt-6 items-center gap-8 border-b py-12 md:grid-cols-12 md:gap-14 md:py-20">
                <div data-reveal className={`md:col-span-7 ${n % 2 ? "md:order-2" : ""}`}><Gallery srcs={imgOf(i)} alt={i.name} ratio="aspect-[4/3]" /></div>
                <div className="md:col-span-5">
                  <div className="flex flex-wrap items-center gap-2">{i.featured && <span className="bz-tag bz-tag-warm">Signature</span>}<Status i={i} /></div>
                  <h4 data-reveal className="mt-3 text-[clamp(1.75rem,3.2vw,2.75rem)] font-light leading-[1.05] tracking-[-.015em]">{i.name}</h4>
                  <p data-reveal className="mt-4 text-4xl font-light tracking-tight"><Price i={i} cur={biz.currency} className="!font-light" /></p>
                  {i.description && <p data-reveal className="bz-muted mt-5 leading-relaxed">{i.description}</p>}
                  {specs.length > 0 && <dl className="mt-6 divide-y border-y text-base">{specs.map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-6 py-3"><dt className="bz-muted">{k}</dt><dd className="text-right font-medium">{v.join(" / ")}</dd></div>)}</dl>}
                  <div className="mt-7"><Buy i={i} biz={biz} ordering={ordering} label="Request a private viewing" className="bz-btn !px-7 !py-3" /></div>
                </div>
              </article>); })}
          </section>))}</div>
      </section>

      <section id="viewing" className="bz-soft scroll-mt-4 border-y"><div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-28">
        <div className="md:col-span-5"><h2 data-reveal className="text-[clamp(2rem,4.5vw,3.5rem)] font-light leading-[1.05] tracking-[-.02em]">Arrange a private viewing</h2><p className="bz-muted mt-5 max-w-sm text-lg leading-relaxed">Choose a property and a time that suits you. We will confirm, and meet you there.</p></div>
        <div data-reveal className="bz-surface bz-border p-6 sm:p-9 md:col-span-7"><Viewing name={biz.name} options={items.map((i) => i.name)} c={{ wa: biz.whatsapp || null, email: biz.contact_email, phone: biz.phone, subject: "Private viewing request" }} /></div>
      </div></section>

      <section id="contact" className="mx-auto max-w-7xl scroll-mt-4 px-5 py-16 sm:px-8 md:py-24"><div className="grid gap-10 md:grid-cols-12 md:items-center">
        <div className="md:col-span-7"><h2 className="text-[clamp(1.75rem,4vw,3rem)] font-light leading-[1.05] tracking-[-.02em]">Speak to an advisor</h2><p className="bz-muted mt-4 max-w-md text-lg">{(biz.opening_hours ?? "").split("\n")[0]?.trim() || "Message us and we will respond promptly."}</p></div>
        <div className="flex flex-wrap gap-2 md:col-span-5 md:justify-end"><ContactLinks b={biz} /></div>
      </div></section>
      <Footer branding={branding} />
    </div>
  );
}
