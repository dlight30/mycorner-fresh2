import Motion from "../templates/Motion";
import GlowMenu from "./GlowMenu";
import { Brandmark, ContactLinks, Empty, Footer, TryBar, brandImg, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";

/** Premium · beauty, barbershops, salons. Arched hero, tabbed price list, gallery strip, booking bar that follows the visitor. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
export default function Glow({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const cover = brandImg(biz.cover_path); const shots = sortItems(items).flatMap((i) => imgOf(i).slice(0, 1).map((src) => ({ src, name: i.name }))).slice(0, 10);
  const hero = cover ?? shots[0]?.src ?? null; const pc = primaryContact(biz);
  const hours = (biz.opening_hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <div id="top" className="relative overflow-x-clip pb-20 sm:pb-0">
      <Motion /><TryBar name={trying} sample={sample} />
      <span aria-hidden className="bz-accent pointer-events-none absolute -left-40 top-20 h-[28rem] w-[28rem] rounded-full opacity-[.14] blur-3xl" />
      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8"><a href="#top" className="flex items-center gap-3"><Brandmark b={biz} className="h-10 w-10 rounded-full text-base" /><span className="text-lg font-semibold tracking-tight">{biz.name}</span></a>
        <nav aria-label="Main" className="flex items-center gap-5 text-sm"><a href="#prices" className="hidden hover:underline sm:block">Price list</a><a href="#visit" className="hidden hover:underline sm:block">Visit</a>{pc && <a href={pc.href} {...(pc.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="bz-btn !py-2">Book now</a>}</nav></header>

      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-6 sm:px-8 md:grid-cols-12 md:pb-28 md:pt-10">
        <div className="md:col-span-7">
          <p className="tpl-rise bz-eyebrow">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(2.75rem,8vw,6rem)] font-semibold leading-[.96] tracking-[-.03em]" style={d(".1s")}>Feel <span className="bz-accent-text">your best</span> at {biz.name}.</h1>
          {biz.description && <p className="tpl-rise bz-muted mt-6 max-w-lg whitespace-pre-line text-lg leading-relaxed" style={d(".2s")}>{biz.description}</p>}
          <div className="tpl-rise mt-9 flex flex-wrap gap-3" style={d(".3s")}>{pc && <a href={pc.href} {...(pc.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="bz-btn !px-7">Book on {pc.label}</a>}{items.length > 0 && <a href="#prices" className="bz-btn-line !px-7">See the price list</a>}</div>
        </div>
        <div className="tpl-rise relative mx-auto w-full max-w-sm md:col-span-5" style={d(".25s")}>
          <div className="bz-soft relative aspect-[4/5] overflow-hidden [border-radius:999px_999px_var(--r)_var(--r)]">{hero ? <img data-parallax="1" src={hero} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center"><Brandmark b={biz} className="h-32 w-32 rounded-full text-6xl" /></div>}</div>
          {biz.location && <p className="bz-surface bz-border bz-float absolute -left-4 bottom-10 max-w-[12rem] p-3 text-sm shadow-lg sm:-left-10"><span className="bz-eyebrow block !tracking-[.18em]">Find us</span>{biz.location}</p>}
        </div>
      </section>

      <section id="prices" className="bz-soft scroll-mt-4 border-y"><div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
        <h2 data-reveal className="mb-10 text-center text-[clamp(1.9rem,4.5vw,3.25rem)] font-semibold tracking-tight">Services and prices</h2>
        {items.length === 0 ? <Empty text="The price list is coming soon." /> : <GlowMenu items={items} cats={cats} biz={biz} ordering={ordering} />}
      </div></section>

      {shots.length > 1 && <section aria-label="Gallery" className="py-16 md:py-24"><div className="mx-auto max-w-6xl px-5 sm:px-8"><h2 data-reveal className="text-[clamp(1.9rem,4.5vw,3.25rem)] font-semibold tracking-tight">The work</h2></div>
        <div className="bz-snap mt-8 flex gap-4 overflow-x-auto px-5 pb-2 sm:px-[max(2rem,calc((100vw-72rem)/2+2rem))]">{shots.map((s, n) => <figure key={s.src} className="w-56 shrink-0 sm:w-64"><img src={s.src} alt={s.name} loading="lazy" className={`aspect-[3/4] w-full object-cover [border-radius:999px_999px_var(--r)_var(--r)] ${n % 2 ? "mt-8" : ""}`} /></figure>)}</div></section>}

      <section id="visit" className="mx-auto grid max-w-6xl scroll-mt-4 gap-10 px-5 pb-20 pt-4 sm:px-8 md:grid-cols-12 md:pb-28">
        <div data-reveal className="bz-surface bz-border p-8 md:col-span-6"><p className="bz-eyebrow">Opening hours</p>{hours.length ? <ul className="mt-4 divide-y">{hours.map((h) => <li key={h} className="py-2.5 text-lg">{h}</li>)}</ul> : <p className="mt-4 text-lg">Message us to find a time that suits you.</p>}</div>
        <div data-reveal className="bz-accent p-8 md:col-span-6 [border-radius:var(--r)]"><h2 className="text-3xl font-semibold leading-tight tracking-tight">Ready when you are.</h2>{biz.location && <p className="mt-4 text-lg opacity-90">{biz.location}</p>}<div className="mt-7 flex flex-wrap gap-2 [&_a]:!border-current [&_a]:!text-[inherit]"><ContactLinks b={biz} /></div></div>
      </section>
      <Footer branding={branding} />
      {pc && <div className="bz-surface fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t px-4 py-3 backdrop-blur sm:hidden"><span className="truncate text-sm font-semibold">{biz.name}</span><a href={pc.href} {...(pc.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="bz-btn !py-2.5">Book now</a></div>}
    </div>
  );
}
