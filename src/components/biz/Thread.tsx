import Motion from "../templates/Motion";
import { Gallery, Rail } from "./BizFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";

/** Free · fashion brands, tailors, boutiques and accessories. A drop-style page: an announcement bar, a spotlight piece with photo thumbnails, and the collection as scrolling rails per category with a second photo on hover. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
export default function Thread({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const sorted = sortItems(items); const spot = sorted.find((i) => i.featured && imgOf(i).length > 0) ?? sorted.find((i) => imgOf(i).length > 0) ?? sorted[0];
  const groups = groupItems(items.filter((i) => i.id !== spot?.id), cats, "The collection"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path); const ext = pc?.ext ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const collage = sorted.flatMap((i) => imgOf(i).slice(0, 1)).slice(0, 3); const hours = (biz.opening_hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  const strip = [biz.location, hours[0], pc ? `Order on ${pc.label}` : null].filter(Boolean) as string[];
  return (
    <div id="top" className="overflow-x-clip">
      <Motion /><TryBar name={trying} sample={sample} />
      {strip.length > 0 && <p className="bz-accent px-5 py-2 text-center text-xs font-medium tracking-wide">{strip.join("  ·  ")}</p>}
      <header className="bz-surface sticky top-0 z-30 border-b backdrop-blur"><div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3 sm:px-8"><a href="#top" className="flex min-w-0 items-center gap-3"><Brandmark b={biz} className="h-9 w-9 shrink-0 rounded-full text-sm" /><span className="truncate text-lg font-bold tracking-tight">{biz.name}</span></a>
        <nav aria-label="Sections" className="ml-auto flex items-center gap-5 text-sm font-medium">{spot && <a href="#spotlight" className="hidden hover:underline sm:block">Spotlight</a>}{items.length > 1 && <a href="#collection" className="hidden hover:underline sm:block">Collection</a>}<a href="#visit" className="hidden hover:underline sm:block">Visit</a>{pc && <a href={pc.href} {...ext} className="bz-btn !py-2">Order</a>}</nav></div></header>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-14 pt-12 sm:px-8 md:grid-cols-12 md:pb-24 md:pt-20">
        <div className="md:col-span-7">
          <p className="tpl-rise bz-eyebrow">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(3.25rem,11vw,9.5rem)] font-extrabold leading-[.86] tracking-[-.055em]" style={d(".08s")}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise bz-muted mt-8 max-w-lg whitespace-pre-line text-lg leading-relaxed" style={d(".16s")}>{biz.description}</p>}
          <div className="tpl-rise mt-9 flex flex-wrap gap-3" style={d(".24s")}>{items.length > 0 && <a href="#collection" className="bz-btn !px-8 !py-3.5">Shop the collection</a>}{pc && <a href={pc.href} {...ext} className="bz-btn-line !px-8 !py-3.5">Message us</a>}</div>
        </div>
        <div className="tpl-rise relative md:col-span-5" style={d(".2s")}>
          {cover ? <img src={cover} alt="" className="aspect-[4/5] w-full object-cover [border-radius:var(--r)]" /> : collage.length > 0 ? <div className="relative mx-auto aspect-[4/5] w-full max-w-md">{collage.map((src, n) => <img key={src} src={src} alt="" className={`absolute w-[62%] object-cover shadow-xl [border-radius:var(--r)] ${n === 0 ? "left-0 top-0 aspect-[3/4]" : n === 1 ? "right-0 top-[18%] aspect-[3/4]" : "bottom-0 left-[14%] aspect-[4/5] w-[48%]"}`} />)}</div> : <div className="bz-soft grid aspect-[4/5] w-full place-items-center [border-radius:var(--r)]"><Brandmark b={biz} className="h-28 w-28 rounded-full text-5xl" /></div>}
        </div>
      </section>

      {spot && <section id="spotlight" className="bz-soft scroll-mt-16 border-y"><div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-8 md:grid-cols-12 md:gap-16 md:py-24">
        <div data-reveal className="md:col-span-7"><Gallery srcs={imgOf(spot)} alt={spot.name} ratio="aspect-[4/5] md:aspect-[5/6]" /></div>
        <div className="md:col-span-5"><p data-reveal="fade" className="bz-eyebrow">{spot.featured ? "Spotlight" : "New in"}</p><h2 data-reveal className="mt-4 text-[clamp(2rem,4.5vw,3.75rem)] font-extrabold leading-[.98] tracking-[-.04em]">{spot.name}</h2>
          <div className="mt-4 flex flex-wrap items-center gap-3"><Price i={spot} cur={biz.currency} className="text-2xl" /><Status i={spot} /></div>
          {spot.description && <p data-reveal className="bz-muted mt-5 text-lg leading-relaxed">{spot.description}</p>}<Options i={spot} cur={biz.currency} />
          <div className="mt-8"><Buy i={spot} biz={biz} ordering={ordering} label="Order this piece" className="bz-btn !px-8 !py-3.5" /></div></div>
      </div></section>}

      <section id="collection" className="scroll-mt-16 py-16 md:py-24"><div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 data-reveal className="text-[clamp(2rem,4.5vw,3.5rem)] font-extrabold tracking-[-.04em]">The collection</h2>
        {items.length === 0 && <div className="mt-8"><Empty text="The collection is coming soon." /></div>}
        <div className="mt-10 space-y-14">{groups.map((g) => (
          <section key={g.id} aria-label={g.name || "Collection"}>
            <div className="mb-5 flex items-baseline justify-between gap-4 border-b pb-3"><h3 className="text-xl font-bold tracking-tight">{g.name || "Pieces"}</h3><span className="bz-muted text-sm tabular-nums">{g.list.length} {g.list.length === 1 ? "piece" : "pieces"}</span></div>
            <Rail label={g.name || "Collection"}>{g.list.map((i) => { const im = imgOf(i); return (
              <li key={i.id} className="group w-60 shrink-0 sm:w-72">
                <div className="bz-soft relative aspect-[3/4] overflow-hidden [border-radius:var(--r)]">{im[0] ? <img src={im[0]} alt={i.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="grid h-full place-items-center"><Brandmark b={biz} className="h-16 w-16 rounded-full text-2xl" /></div>}{im[1] && <img src={im[1]} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100 group-focus-within:opacity-100" />}<span className="absolute left-3 top-3 flex gap-1.5">{i.featured && <span className="bz-tag bz-tag-warm !bg-[var(--surface)]">Featured</span>}<Status i={i} /></span></div>
                <div className="pt-4"><h4 className="font-semibold tracking-tight">{i.name}</h4><Price i={i} cur={biz.currency} className="mt-0.5 block" /><Options i={i} cur={biz.currency} /><div className="mt-4"><Buy i={i} biz={biz} ordering={ordering} className="bz-btn-line !w-full !py-2.5" /></div></div>
              </li>); })}</Rail>
          </section>))}</div>
      </div></section>

      <section id="visit" className="bz-accent scroll-mt-16"><div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24">
        <div className="md:col-span-7"><h2 className="text-[clamp(2rem,5vw,4rem)] font-extrabold leading-[.98] tracking-[-.04em]">Questions about fit, fabric or delivery?</h2><div className="mt-8 flex flex-wrap gap-2 [&_a]:!border-current [&_a]:!text-[inherit]"><ContactLinks b={biz} /></div></div>
        <div className="md:col-span-5"><p className="text-xs uppercase tracking-[.26em] opacity-70">Hours</p><p className="mt-3 whitespace-pre-line text-lg leading-relaxed">{hours.length ? hours.join("\n") : "Message us any time. We reply as soon as we can."}</p>{biz.location && <><p className="mt-6 text-xs uppercase tracking-[.26em] opacity-70">Studio</p><p className="mt-3 text-lg">{biz.location}</p></>}</div>
      </div></section>
      <Footer branding={branding} />
    </div>
  );
}
