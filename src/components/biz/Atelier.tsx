import Motion from "../templates/Motion";
import AtelierGrid from "./AtelierGrid";
import { Brandmark, ContactLinks, Empty, Footer, TryBar, brandImg, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";

/** Premium · fashion. Parallax hero, ticker, filterable editorial grid with hover imagery, reveal-on-scroll. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
export default function Atelier({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const cover = brandImg(biz.cover_path); const lead = sortItems(items).flatMap(imgOf)[0]; const hero = cover ?? lead ?? null; const pc = primaryContact(biz);
  const words = [...cats.map((c) => c.name), biz.category, biz.location].filter(Boolean) as string[]; const tick = words.length ? words : [biz.name];
  return (
    <div id="top" className="overflow-x-clip">
      <Motion /><TryBar name={trying} sample={sample} />
      <nav className="relative z-40 mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 sm:px-10" aria-label="Main">
        <a href="#top" className="flex items-center gap-3"><Brandmark b={biz} className="h-9 w-9 rounded-full text-sm" /><span className="hidden text-xs uppercase tracking-[.3em] sm:block">{biz.name}</span></a>
        <div className="flex items-center gap-5 text-[11px] uppercase tracking-[.28em]"><a href="#collection" className="hover:underline">Shop</a><a href="#visit" className="hover:underline">Visit</a>{pc && <a href={pc.href} {...(pc.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="bz-btn !px-4 !py-2 !text-[11px] uppercase tracking-[.2em]">{pc.label}</a>}</div>
      </nav>

      <section className="grid min-h-[calc(100svh-4.5rem)] md:grid-cols-12">
        <div className="relative min-h-[55svh] overflow-hidden md:col-span-6 md:min-h-0"><div className="bz-soft absolute inset-0">{hero && <img data-parallax="1" src={hero} alt="" className="h-full w-full object-cover" />}</div></div>
        <div className="flex flex-col justify-end px-5 pb-14 pt-16 sm:px-10 md:col-span-6 md:pb-20">
          <p className="tpl-rise bz-eyebrow">{biz.category}{biz.location ? ` — ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(3rem,9vw,8rem)] font-light uppercase leading-[.88] tracking-[-.045em]" style={d(".1s")}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise bz-muted mt-8 line-clamp-5 max-w-md whitespace-pre-line text-lg leading-relaxed" style={d(".2s")}>{biz.description}</p>}
          <div className="tpl-rise mt-10 flex flex-wrap gap-3" style={d(".3s")}>{items.length > 0 && <a href="#collection" className="bz-btn !px-7 uppercase tracking-[.18em]">Shop the collection</a>}<a href="#visit" className="bz-btn-line !px-7 uppercase tracking-[.18em]">Visit</a></div>
        </div>
      </section>

      <div aria-hidden className="bz-accent overflow-hidden py-4"><div className="bz-marquee text-sm uppercase tracking-[.4em]">{[0, 1].map((k) => <div key={k} className="flex shrink-0">{[...tick, ...tick, ...tick].map((w, n) => <span key={`${k}-${n}`} className="px-8">{w} <span className="opacity-60">✦</span></span>)}</div>)}</div></div>

      <main id="collection" className="mx-auto max-w-[1400px] scroll-mt-4 px-5 py-20 sm:px-10 md:py-28">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-4"><h2 data-reveal className="text-[clamp(2rem,5vw,4rem)] font-light uppercase leading-none tracking-[-.03em]">The collection</h2><p data-reveal="fade" className="bz-muted text-sm">{items.length} {items.length === 1 ? "piece" : "pieces"}</p></div>
        {items.length === 0 ? <Empty text="The collection is coming soon." /> : <AtelierGrid items={items} cats={cats} biz={biz} ordering={ordering} />}
      </main>

      <section id="visit" className="bz-soft scroll-mt-4 border-t"><div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-20 sm:px-10 md:grid-cols-12 md:py-28">
        <h2 data-reveal className="text-[clamp(2.25rem,6vw,5rem)] font-light uppercase leading-[.95] tracking-[-.035em] md:col-span-7">Order, fit and visit</h2>
        <div data-reveal className="md:col-span-5"><p className="bz-eyebrow">Studio hours</p><p className="mt-3 whitespace-pre-line text-lg leading-relaxed">{biz.opening_hours || "Message us to arrange a fitting or collection."}</p>{biz.location && <><p className="bz-eyebrow mt-8">Find us</p><p className="mt-3 text-lg">{biz.location}</p></>}<div className="mt-8 flex flex-wrap gap-2"><ContactLinks b={biz} /></div></div>
      </div></section>
      <Footer branding={branding} />
    </div>
  );
}
