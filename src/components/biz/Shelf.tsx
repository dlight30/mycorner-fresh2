import Motion from "../templates/Motion";
import { HoursToday } from "./BizFx";
import { Shop, type Band } from "./StudioFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";
import { money } from "@/lib/business";

/** Premium · retail and lifestyle stores, concept shops and gift boutiques. A bold colour-block opening, then a shop with category chips, "shop by budget" bands and sorting. Featured products take a double-width tile. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
const nice = (n: number) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; };
export default function Shelf({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "The shop"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path); const ext = pc?.ext ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const sorted = sortItems(items); const rank = new Map(sorted.map((i, n) => [i.id, n])); const mosaic = sorted.flatMap((i) => imgOf(i).slice(0, 1)).slice(0, 4);
  const prices = items.map((i) => i.price).filter((p): p is number => p != null).sort((x, y) => x - y); let bands: Band[] = [];
  if (prices.length >= 4) { const t1 = nice(prices[Math.floor(prices.length / 3)]), t2 = nice(prices[Math.floor((prices.length * 2) / 3)]); if (t1 < t2) bands = [{ id: "a", label: `Under ${money(t1, biz.currency)}`, min: 0, max: t1 }, { id: "b", label: `${money(t1, biz.currency)} to ${money(t2, biz.currency)}`, min: t1, max: t2 }, { id: "c", label: `${money(t2, biz.currency)} and over`, min: t2, max: Infinity }]; }
  const hours = (biz.opening_hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean); const strip = [biz.location, hours[0], pc ? `Order on ${pc.label}` : null].filter(Boolean) as string[];
  return (
    <div id="top" className="overflow-x-clip">
      <Motion /><TryBar name={trying} sample={sample} />
      {strip.length > 0 && <p className="bz-accent px-5 py-2 text-center text-xs font-medium tracking-wide">{strip.join("  ·  ")}</p>}
      <header className="bz-surface sticky top-0 z-30 border-b backdrop-blur"><div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3 sm:px-8"><a href="#top" className="flex min-w-0 items-center gap-3"><Brandmark b={biz} className="h-9 w-9 shrink-0 rounded-full text-sm" /><span className="truncate text-lg font-bold tracking-tight">{biz.name}</span></a>
        <nav aria-label="Sections" className="ml-auto flex items-center gap-5 text-sm font-medium">{items.length > 0 && <a href="#shop" className="hidden hover:underline sm:block">Shop</a>}<a href="#visit" className="hidden hover:underline sm:block">Visit</a>{pc ? <a href={pc.href} {...ext} className="bz-btn !py-2">Order</a> : <a href="#shop" className="bz-btn !py-2">Shop</a>}</nav></div></header>

      <section className="mx-auto grid max-w-7xl gap-4 px-5 py-6 sm:px-8 md:grid-cols-12 md:py-10">
        <div className="bz-accent flex flex-col justify-between p-8 [border-radius:var(--r)] sm:p-12 md:col-span-7 md:min-h-[34rem]">
          <p className="tpl-rise text-xs uppercase tracking-[.3em] opacity-75">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <div className="mt-16 md:mt-0"><h1 className="tpl-rise break-words text-[clamp(3rem,8.5vw,7rem)] font-extrabold leading-[.9] tracking-[-.05em]" style={d(".08s")}>{biz.name}</h1>
            {biz.description && <p className="tpl-rise mt-6 max-w-md whitespace-pre-line text-lg leading-relaxed opacity-90" style={d(".16s")}>{biz.description}</p>}
            <div className="tpl-rise mt-8 flex flex-wrap gap-3" style={d(".24s")}>{items.length > 0 && <a href="#shop" className="inline-flex items-center rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-black transition hover:opacity-90">Shop now</a>}{pc && <a href={pc.href} {...ext} className="inline-flex items-center rounded-full border border-current px-8 py-3.5 text-sm font-semibold transition hover:bg-white/15">Ask us anything</a>}</div></div>
        </div>
        <div className="tpl-rise grid grid-cols-2 gap-4 md:col-span-5" style={d(".18s")}>{(mosaic.length ? mosaic : cover ? [cover] : []).map((s, n) => <img key={s} src={s} alt="" className={`aspect-square w-full object-cover [border-radius:var(--r)] ${mosaic.length === 1 || n === 0 && mosaic.length === 3 ? "col-span-2" : ""}`} />)}{mosaic.length === 0 && !cover && <div className="bz-soft col-span-2 grid place-items-center [border-radius:var(--r)] md:min-h-[34rem]"><Brandmark b={biz} className="h-28 w-28 rounded-full text-5xl" /></div>}</div>
      </section>

      <section id="shop" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-14 sm:px-8 md:py-24">
        <h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-extrabold tracking-[-.04em]">The shop</h2>
        {items.length === 0 ? <div className="mt-8"><Empty text="New arrivals are coming soon." /></div> : (
          <div className="mt-8"><Shop cats={groups.map((g) => g.name).filter(Boolean)} bands={bands}>
            <ul className="grid grid-flow-dense grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{groups.flatMap((g) => g.list.map((i) => { const im = imgOf(i); return (
              <li key={i.id} data-price={i.price ?? ""} data-cat={g.name} data-rank={rank.get(i.id) ?? 0} className={i.featured ? "col-span-2" : ""}>
                <div className="bz-soft relative overflow-hidden [border-radius:var(--r)]">{im[0] ? <img src={im[0]} alt={i.name} loading="lazy" className="aspect-square w-full object-cover" /> : <div className="grid aspect-square place-items-center"><Brandmark b={biz} className="h-16 w-16 rounded-full text-2xl" /></div>}<span className="absolute left-3 top-3 flex gap-1.5">{i.featured && <span className="bz-tag bz-tag-warm !bg-[var(--surface)]">Favourite</span>}<Status i={i} /></span></div>
                <div className="pt-4"><h3 className="font-semibold tracking-tight">{i.name}</h3><Price i={i} cur={biz.currency} className="mt-0.5 block" />{i.featured && i.description && <p className="bz-muted mt-2 text-sm leading-relaxed">{i.description}</p>}<Options i={i} cur={biz.currency} /><div className="mt-4"><Buy i={i} biz={biz} ordering={ordering} className="bz-btn-line !w-full !py-2.5" /></div></div>
              </li>); }))}</ul>
          </Shop></div>)}
      </section>

      <section id="visit" className="bz-soft scroll-mt-16 border-t"><div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24">
        <div className="md:col-span-6"><h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-extrabold leading-[.98] tracking-[-.04em]">Come and say hello.</h2>{biz.location && <p className="mt-6 text-lg"><span className="bz-eyebrow mb-2 block">Find the shop</span>{biz.location}</p>}<div className="mt-8 flex flex-wrap gap-2"><ContactLinks b={biz} /></div></div>
        <div data-reveal className="bz-surface bz-border p-7 sm:p-9 md:col-span-6"><p className="bz-eyebrow">Opening hours</p>{hours.length ? <div className="mt-2"><HoursToday lines={hours} /></div> : <p className="mt-4 text-lg">Message us any time. We reply as soon as we can.</p>}</div>
      </div></section>
      <Footer branding={branding} />
    </div>
  );
}
