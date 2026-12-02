import Motion from "../templates/Motion";
import { HoursToday } from "./BizFx";
import { Reserve } from "./PremiumFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";

/** Premium · fine dining and tasting-menu restaurants. A centred, candle-lit page: the menu as numbered courses, a plate gallery and a reservation form that writes the booking. Ordering, if switched on, only adds a cart button to priced dishes. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
const roman = (n: number) => { const t: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let s = ""; for (const [v, r] of t) while (n >= v) { s += r; n -= v; } return s; };
const TIMES = ["6:00 pm", "6:30 pm", "7:00 pm", "7:30 pm", "8:00 pm", "8:30 pm", "9:00 pm", "9:30 pm"];
export default function Carte({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "The menu"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path);
  const plates = sortItems(items).flatMap((i) => imgOf(i).slice(0, 1).map((src) => ({ src, name: i.name }))).slice(0, 6); const hero = cover ?? plates[0]?.src ?? null;
  const hours = (biz.opening_hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <div id="top" className="overflow-x-clip">
      <Motion /><TryBar name={trying} sample={sample} />
      <section className="relative isolate flex min-h-[100svh] flex-col text-center text-white">
        <div className="absolute inset-0 -z-20 bg-[radial-gradient(70%_60%_at_50%_30%,#2a2620,#0c0b0a)]">{hero && <img data-parallax="1" src={hero} alt="" className="h-full w-full object-cover" />}</div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/70 via-black/45 to-black/85" />
        <header className="mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-6 text-sm sm:px-8"><nav aria-label="Sections" className="flex gap-5">{items.length > 0 && <a href="#menu" className="hover:underline">Menu</a>}<a href="#reserve" className="hidden hover:underline sm:inline">Visit</a></nav><a href="#top" className="flex items-center gap-3"><Brandmark b={biz} className="h-9 w-9 rounded-full text-sm" /></a><div className="flex justify-end"><a href="#reserve" className="rounded-full border border-white/70 px-5 py-2 font-medium transition hover:bg-white hover:text-black">Reserve</a></div></header>
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 pb-24 pt-10">
          <p className="tpl-rise text-xs uppercase tracking-[.4em] text-white/75">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-7 break-words text-[clamp(2.25rem,7.5vw,5.75rem)] font-light uppercase leading-[1.05] tracking-[.14em]" style={d(".1s")}>{biz.name}</h1>
          <i aria-hidden className="tpl-rise my-8 block h-px w-24 bg-[var(--accent)]" style={d(".16s")} />
          <p className="tpl-rise max-w-xl whitespace-pre-line text-lg leading-relaxed text-white/85 sm:text-xl" style={d(".2s")}>{biz.description || "An evening, course by course."}</p>
          <div className="tpl-rise mt-10 flex flex-wrap justify-center gap-3" style={d(".28s")}><a href="#reserve" className="bz-btn !px-9 !py-3.5">Reserve a table</a>{items.length > 0 && <a href="#menu" className="inline-flex items-center rounded-full border border-white/70 px-9 py-3.5 text-sm font-semibold transition hover:bg-white hover:text-black">Read the menu</a>}</div>
        </div>
      </section>

      <section id="menu" className="mx-auto max-w-3xl scroll-mt-4 px-5 py-20 sm:px-8 md:py-32">
        {items.length === 0 && <Empty text="The menu is coming soon." />}
        <div className="space-y-24">{groups.map((g) => (
          <section key={g.id} aria-label={g.name || "Menu"}>
            <div className="text-center"><h2 data-reveal className="text-[clamp(1.5rem,3.5vw,2.25rem)] font-light uppercase tracking-[.2em]">{g.name || "The menu"}</h2><p aria-hidden className="bz-accent-text mt-5 text-sm">◆</p></div>
            <ol className="mt-10">{g.list.map((i, n) => (
              <li key={i.id} data-reveal className="border-t py-9 text-center first:border-t-0">
                <p className="bz-accent-text text-sm italic tracking-wide">{g.list.length > 1 ? `Course ${roman(n + 1)}` : "Course I"}</p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2"><h3 className="text-2xl font-light tracking-tight sm:text-3xl">{i.name}</h3>{i.featured && <span className="bz-tag bz-tag-warm">Chef’s choice</span>}<Status i={i} /></div>
                {i.description && <p className="bz-muted mx-auto mt-3 max-w-md leading-relaxed">{i.description}</p>}
                <div className="flex justify-center text-left"><Options i={i} cur={biz.currency} /></div>
                {i.price != null && <p className="mt-4 text-lg"><Price i={i} cur={biz.currency} /></p>}
                {ordering && i.kind !== "service" && <div className="mt-5 flex justify-center"><Buy i={i} biz={biz} ordering={ordering} className="bz-btn-line !px-7 !py-2.5" /></div>}
              </li>))}</ol>
          </section>))}</div>
      </section>

      {plates.length > 2 && <section aria-label="Plates" className="bz-soft border-y"><div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-28">
        <h2 data-reveal className="text-center text-[clamp(1.5rem,3.5vw,2.25rem)] font-light uppercase tracking-[.2em]">From the kitchen</h2>
        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3">{plates.map((p, n) => <figure key={p.src} data-reveal className={n % 3 === 1 ? "md:mt-12" : ""}><img src={p.src} alt={p.name} loading="lazy" className="aspect-[3/4] w-full object-cover [border-radius:var(--r)]" /><figcaption className="bz-muted mt-3 text-center text-sm italic">{p.name}</figcaption></figure>)}</div>
      </div></section>}

      <section id="reserve" className="mx-auto grid max-w-6xl scroll-mt-4 gap-12 px-5 py-20 sm:px-8 md:grid-cols-12 md:py-32">
        <div className="md:col-span-5"><h2 data-reveal className="text-[clamp(2rem,4.5vw,3.5rem)] font-light leading-[1.05] tracking-tight">Reserve your evening</h2>
          <div className="mt-8"><p className="bz-eyebrow">Opening hours</p>{hours.length ? <div className="mt-2"><HoursToday lines={hours} /></div> : <p className="mt-3 text-lg">Message us for available evenings.</p>}</div>
          {biz.location && <p className="mt-8 text-lg"><span className="bz-eyebrow mb-2 block">Find us</span>{biz.location}</p>}
          <div className="mt-8 flex flex-wrap gap-2"><ContactLinks b={biz} /></div></div>
        <div data-reveal className="bz-surface bz-border p-6 sm:p-9 md:col-span-7"><Reserve name={biz.name} times={TIMES} c={{ wa: biz.whatsapp || null, email: biz.contact_email, phone: biz.phone, subject: "Table reservation" }} /></div>
      </section>
      <Footer branding={branding} />
    </div>
  );
}
