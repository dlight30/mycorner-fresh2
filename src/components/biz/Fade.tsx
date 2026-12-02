import Motion from "../templates/Motion";
import { HoursToday } from "./BizFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";
import { money } from "@/lib/business";

/** Free · barbershops, salons, braiding studios. Dark and bold: a barber-pole stripe, services as appointment tickets with a price stub, a photo wall, and opening hours that pick out today. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
const POLE = "bg-[repeating-linear-gradient(135deg,var(--accent)_0_10px,var(--ink)_10px_20px,var(--surface)_20px_30px)]";
export default function Fade({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "Services"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path);
  const shots = sortItems(items).flatMap((i) => imgOf(i).slice(0, 2).map((src) => ({ src, name: i.name }))).slice(0, 8); const hero = cover ?? shots[0]?.src ?? null;
  const prices = items.map((i) => i.price).filter((p): p is number => p != null); const from = prices.length ? money(Math.min(...prices), biz.currency) : null;
  const hours = (biz.opening_hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean); const ext = pc?.ext ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <div id="top" className="relative overflow-x-clip pb-20 sm:pb-0">
      <Motion /><TryBar name={trying} sample={sample} />
      <header className="bz-surface sticky top-0 z-30 border-b backdrop-blur"><div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3 sm:px-8"><a href="#top" className="flex min-w-0 items-center gap-3"><Brandmark b={biz} className="h-10 w-10 shrink-0 rounded-[var(--r-sm)] text-base" /><span className="truncate text-lg font-bold tracking-tight">{biz.name}</span></a>
        <nav aria-label="Sections" className="ml-auto flex items-center gap-5 text-sm font-medium">{items.length > 0 && <a href="#prices" className="hidden hover:underline sm:block">Prices</a>}{shots.length > 1 && <a href="#work" className="hidden hover:underline sm:block">The work</a>}<a href="#visit" className="hidden hover:underline sm:block">Visit</a>{pc && <a href={pc.href} {...ext} className="bz-btn !py-2">Book a chair</a>}</nav></div></header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 md:grid-cols-12 md:pb-24 md:pt-20">
        <div className="md:col-span-7">
          <i aria-hidden className={`tpl-rise mb-6 block h-2.5 w-32 ${POLE}`} />
          <p className="tpl-rise bz-eyebrow" style={d(".04s")}>{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-4 break-words text-[clamp(3rem,9.5vw,7.5rem)] font-extrabold leading-[.9] tracking-[-.045em]" style={d(".1s")}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise bz-muted mt-7 max-w-lg whitespace-pre-line text-lg leading-relaxed" style={d(".18s")}>{biz.description}</p>}
          <div className="tpl-rise mt-9 flex flex-wrap gap-3" style={d(".26s")}>{pc && <a href={pc.href} {...ext} className="bz-btn !px-8 !py-3.5">Book on {pc.label}</a>}{items.length > 0 && <a href="#prices" className="bz-btn-line !px-8 !py-3.5">See the prices</a>}</div>
        </div>
        <div className="tpl-rise relative md:col-span-5" style={d(".2s")}>
          <span aria-hidden className="absolute -bottom-3 -right-3 h-full w-full border-2 border-[var(--accent)] [border-radius:var(--r)]" />
          <div className="bz-soft relative aspect-[4/5] overflow-hidden [border-radius:var(--r)]">{hero ? <img data-parallax="1" src={hero} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center"><Brandmark b={biz} className="h-28 w-28 rounded-full text-5xl" /></div>}</div>
          {from && <p className="bz-surface bz-border absolute -left-3 bottom-8 p-4 shadow-lg sm:-left-8"><span className="bz-eyebrow block !tracking-[.18em]">Cuts from</span><span className="bz-accent-text text-3xl font-extrabold tabular-nums">{from}</span></p>}
        </div>
      </section>

      <section id="prices" className="bz-soft scroll-mt-16 border-y"><div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
        <h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-extrabold tracking-[-.035em]">The price board</h2>
        {groups.length > 1 && <nav aria-label="Service groups" className="mt-6 flex flex-wrap gap-2">{groups.map((g) => <a key={g.id} href={`#g-${g.id}`} className="bz-surface rounded-full border px-4 py-2 text-sm font-medium transition hover:opacity-80">{g.name}</a>)}</nav>}
        {items.length === 0 && <div className="mt-10"><Empty text="The price board is coming soon." /></div>}
        <div className="mt-10 space-y-14">{groups.map((g) => (
          <section key={g.id} id={`g-${g.id}`} aria-label={g.name || "Services"} className="scroll-mt-24">
            {g.name && <h3 className="bz-eyebrow mb-4">{g.name}</h3>}
            <ul className="grid gap-4 lg:grid-cols-2">{g.list.map((i) => (
              <li key={i.id} data-reveal className="bz-surface bz-border relative grid grid-cols-[1fr_auto] before:absolute before:-top-3 before:right-[8.25rem] before:z-10 before:h-6 before:w-6 before:rounded-full before:border before:bg-[color-mix(in_srgb,var(--accent)_12%,var(--bg))] after:absolute after:-bottom-3 after:right-[8.25rem] after:z-10 after:h-6 after:w-6 after:rounded-full after:border after:bg-[color-mix(in_srgb,var(--accent)_12%,var(--bg))] sm:before:right-[10.25rem] sm:after:right-[10.25rem]">
                <div className="min-w-0 p-5 sm:p-6"><div className="flex flex-wrap items-center gap-2"><h4 className="text-lg font-bold tracking-tight">{i.name}</h4>{i.featured && <span className="bz-tag bz-tag-warm">Popular</span>}<Status i={i} /></div>{i.description && <p className="bz-muted mt-2 text-sm leading-relaxed">{i.description}</p>}<Options i={i} cur={biz.currency} /></div>
                <div className="flex w-36 flex-col items-center justify-center gap-3 border-l border-dashed p-4 text-center sm:w-44"><Price i={i} cur={biz.currency} className="text-xl font-extrabold" /><Buy i={i} biz={biz} ordering={ordering} label="Book" className="bz-btn !px-5 !py-2" /></div>
              </li>))}</ul>
          </section>))}</div>
      </div></section>

      {shots.length > 1 && <section id="work" aria-label="The work" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 sm:px-8 md:py-24">
        <h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-extrabold tracking-[-.035em]">Fresh from the chair</h2>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">{shots.map((s, n) => <figure key={s.src} data-reveal className={`group overflow-hidden [border-radius:var(--r)] ${n === 0 ? "col-span-2 row-span-2" : ""}`}><img src={s.src} alt={s.name} loading="lazy" className={`w-full object-cover transition duration-500 group-hover:scale-105 ${n === 0 ? "aspect-square h-full" : "aspect-square"}`} /></figure>)}</div>
      </section>}

      <section id="visit" className="mx-auto grid max-w-6xl scroll-mt-16 gap-8 px-5 pb-20 sm:px-8 md:grid-cols-12 md:pb-28">
        <div data-reveal className="bz-surface bz-border p-8 md:col-span-6"><p className="bz-eyebrow">Opening hours</p>{hours.length ? <div className="mt-3"><HoursToday lines={hours} /></div> : <p className="mt-4 text-lg">Message us to find a time that suits you.</p>}</div>
        <div data-reveal className="bz-accent p-8 [border-radius:var(--r)] md:col-span-6"><p className="text-xs uppercase tracking-[.26em] opacity-70">Find the shop</p><p className="mt-3 text-2xl font-bold leading-snug">{biz.location || "Message us for the address."}</p>{biz.location && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${biz.name} ${biz.location}`)}`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block border-b border-current pb-0.5 text-sm font-medium">Open in Maps ↗</a>}<div className="mt-8 flex flex-wrap gap-2 [&_a]:!border-current [&_a]:!text-[inherit]"><ContactLinks b={biz} /></div></div>
      </section>
      <Footer branding={branding} />
      {pc && <div className="bz-surface fixed inset-x-0 bottom-0 z-40 border-t p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:hidden"><a href={pc.href} {...ext} className="bz-btn !w-full !py-3.5">Book a chair on {pc.label}</a></div>}
    </div>
  );
}
