import Motion from "../templates/Motion";
import { Planner } from "./BizFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";

/** Free · event planners, wedding coordinators, decorators and entertainers. A full-bleed opening, package tiers, a past-events wall and a planner that writes the enquiry for the client. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
const STEPS: [string, string][] = [["Consult", "We listen first: your vision, your guests and your budget."], ["Design", "A clear plan, a mood board and a quote with no surprises."], ["Plan", "Vendors, timelines and rehearsals handled from start to finish."], ["Celebrate", "On the day, we run everything so you can enjoy it."]];
export default function Occasion({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "Packages"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path); const ext = pc?.ext ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const shots = sortItems(items).flatMap((i) => imgOf(i).map((src) => ({ src, name: i.name }))).slice(0, 9); const hero = cover ?? shots[0]?.src ?? null;
  const hours = (biz.opening_hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <div id="top" className="overflow-x-clip">
      <Motion /><TryBar name={trying} sample={sample} />
      <section className="relative isolate flex min-h-[92svh] flex-col text-white">
        <div className="absolute inset-0 -z-20 bg-[#1b1320]">{hero && <img data-parallax="1" src={hero} alt="" className="h-full w-full object-cover" />}</div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/35 to-black/55" />
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-6 sm:px-8"><a href="#top" className="flex min-w-0 items-center gap-3"><Brandmark b={biz} className="h-10 w-10 shrink-0 rounded-full text-base" /><span className="truncate text-lg font-semibold tracking-tight">{biz.name}</span></a>
          <nav aria-label="Sections" className="flex items-center gap-5 text-sm font-medium">{items.length > 0 && <a href="#packages" className="hidden hover:underline sm:block">Packages</a>}<a href="#process" className="hidden hover:underline sm:block">Process</a><a href="#plan" className="rounded-full border border-white/70 px-5 py-2 transition hover:bg-white hover:text-black">Plan an event</a></nav></header>
        <div className="mx-auto flex w-full max-w-6xl flex-1 items-end px-5 pb-16 pt-24 sm:px-8 md:pb-24"><div className="max-w-3xl">
          <p className="tpl-rise text-sm tracking-[.26em] uppercase text-white/75">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(3rem,9.5vw,8rem)] font-semibold leading-[.92] tracking-[-.03em]" style={d(".1s")}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise mt-7 max-w-xl whitespace-pre-line text-lg leading-relaxed text-white/85" style={d(".18s")}>{biz.description}</p>}
          <div className="tpl-rise mt-9 flex flex-wrap gap-3" style={d(".26s")}><a href="#plan" className="bz-btn !px-8 !py-3.5">Plan my event</a>{items.length > 0 && <a href="#packages" className="inline-flex items-center rounded-full border border-white/70 px-8 py-3.5 text-sm font-semibold transition hover:bg-white hover:text-black">See packages</a>}</div>
        </div></div>
      </section>

      <section id="packages" className="mx-auto max-w-6xl scroll-mt-4 px-5 py-16 sm:px-8 md:py-28">
        <h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-semibold tracking-[-.03em]">Packages</h2>
        <p data-reveal className="bz-muted mt-3 max-w-xl text-lg">Pick a starting point. Every event is tailored, so each package is a conversation, not a contract.</p>
        {items.length === 0 && <div className="mt-10"><Empty text="Packages are coming soon." /></div>}
        <div className="mt-12 space-y-14">{groups.map((g) => (
          <section key={g.id} aria-label={g.name || "Packages"}>
            {g.name && <h3 className="bz-eyebrow mb-5">{g.name}</h3>}
            <ul className="grid items-stretch gap-6 md:grid-cols-3">{g.list.map((i) => (
              <li key={i.id} data-reveal className={`flex flex-col p-7 [border-radius:var(--r)] ${i.featured ? "bz-accent shadow-xl md:-translate-y-3" : "bz-surface bz-border"}`}>
                <div className="flex flex-wrap items-center gap-2"><h4 className="text-xl font-semibold tracking-tight">{i.name}</h4>{i.featured && <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">Most booked</span>}<Status i={i} /></div>
                <p className="mt-4 text-3xl font-semibold tracking-tight"><Price i={i} cur={biz.currency} className="!font-semibold" /></p>
                {i.description && <p className={`mt-4 leading-relaxed ${i.featured ? "opacity-90" : "bz-muted"}`}>{i.description}</p>}
                <Options i={i} cur={biz.currency} />
                <div className="mt-auto pt-7"><Buy i={i} biz={biz} ordering={ordering} label="Ask about this package" className={i.featured ? "inline-flex w-full items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-black transition hover:opacity-90" : "bz-btn-line !w-full !py-3"} /></div>
              </li>))}</ul>
          </section>))}</div>
      </section>

      <section id="process" className="bz-soft scroll-mt-4 border-y"><div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
        <h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-semibold tracking-[-.03em]">How we work</h2>
        <ol className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">{STEPS.map(([t, x], n) => <li key={t} data-reveal className="border-t-2 border-[var(--accent)] pt-5"><span className="bz-accent-text text-sm font-semibold tabular-nums">Step {n + 1}</span><h3 className="mt-2 text-2xl font-semibold">{t}</h3><p className="bz-muted mt-2 leading-relaxed">{x}</p></li>)}</ol>
      </div></section>

      {shots.length > 2 && <section aria-label="Past events" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-28">
        <h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-semibold tracking-[-.03em]">Past celebrations</h2>
        <div className="mt-10 columns-2 gap-4 md:columns-3 [&>figure]:mb-4">{shots.map((s, n) => <figure key={s.src} data-reveal className="break-inside-avoid overflow-hidden [border-radius:var(--r)]"><img src={s.src} alt={s.name} loading="lazy" className={`w-full object-cover ${n % 3 === 0 ? "aspect-[3/4]" : n % 3 === 1 ? "aspect-square" : "aspect-[4/5]"}`} /></figure>)}</div>
      </section>}

      <section id="plan" className="bz-soft scroll-mt-4 border-t"><div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-28">
        <div className="md:col-span-5"><h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-[1] tracking-[-.03em]">Tell us about your day.</h2><p className="bz-muted mt-5 max-w-sm text-lg">Choose a package, a date and a rough guest count. We will reply with ideas, availability and a quote.</p>
          {hours.length > 0 && <p className="mt-8 whitespace-pre-line text-base"><span className="bz-eyebrow mb-2 block">Office hours</span>{hours.join("\n")}</p>}
          <div className="mt-8 flex flex-wrap gap-2"><ContactLinks b={biz} /></div></div>
        <div className="bz-surface bz-border p-6 sm:p-8 md:col-span-7"><Planner options={items.map((i) => i.name)} name={biz.name} wa={biz.whatsapp || null} email={biz.contact_email} phone={biz.phone} /></div>
      </div></section>
      <Footer branding={branding} />
    </div>
  );
}
