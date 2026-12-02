import Motion from "../templates/Motion";
import { HoursToday } from "./BizFx";
import { Explorer } from "./PremiumFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";

/** Premium · spas, wellness studios and holistic beauty. A calm, centred page with a slow breathing circle, a treatment menu beside a sticky photo that follows your pointer and scroll, and a gentle visit guide. */
const CSS = `@keyframes rt-breathe{0%,100%{transform:scale(.9);opacity:.5}50%{transform:scale(1.08);opacity:.85}}.rt-breathe{animation:rt-breathe 9s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.rt-breathe{animation:none}}`;
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
const STEPS: [string, string][] = [["Arrive", "Settle in with tea. We take a moment to learn what your body needs today."], ["Unwind", "Low light, warm hands and unhurried time. Your phone can wait."], ["Restore", "Leave slowly. We will suggest how to carry the calm into your week."]];
export default function Ritual({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "Rituals"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path); const ext = pc?.ext ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const ordered = groups.flatMap((g) => g.list); const srcs: string[] = []; const idx = new Map<string, number>();
  ordered.forEach((i) => { const s = imgOf(i)[0]; if (s) { idx.set(i.id, srcs.length); srcs.push(s); } });
  const strip = sortItems(items).flatMap((i) => imgOf(i).slice(0, 1)).slice(0, 3); const hours = (biz.opening_hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <div id="top" className="overflow-x-clip">
      <style>{CSS}</style><Motion /><TryBar name={trying} sample={sample} />
      <header className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-6 text-sm sm:px-8"><nav aria-label="Sections" className="flex gap-5 font-medium">{items.length > 0 && <a href="#rituals" className="hover:underline">Rituals</a>}<a href="#visit" className="hidden hover:underline sm:inline">Visit</a></nav><a href="#top" className="flex items-center gap-3"><Brandmark b={biz} className="h-10 w-10 rounded-full text-base" /><span className="hidden text-lg font-medium tracking-tight md:block">{biz.name}</span></a><div className="flex justify-end">{pc ? <a href={pc.href} {...ext} className="bz-btn !py-2">Book</a> : <a href="#visit" className="bz-btn !py-2">Visit</a>}</div></header>

      <section className="relative isolate overflow-hidden px-5 pb-16 pt-12 text-center sm:px-8 md:pb-24 md:pt-24">
        <div aria-hidden className="absolute left-1/2 top-[38%] -z-10 h-[min(88vw,36rem)] w-[min(88vw,36rem)] -translate-x-1/2 -translate-y-1/2"><div className="rt-breathe bz-accent h-full w-full rounded-full opacity-20 blur-sm" /></div>
        <div className="mx-auto max-w-3xl">
          <p className="tpl-rise bz-eyebrow">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-6 break-words text-[clamp(2.75rem,8vw,6.5rem)] font-light leading-[.98] tracking-[-.03em]" style={d(".08s")}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise bz-muted mx-auto mt-7 max-w-xl whitespace-pre-line text-lg leading-relaxed" style={d(".16s")}>{biz.description}</p>}
          <div className="tpl-rise mt-9 flex flex-wrap justify-center gap-3" style={d(".24s")}>{pc && <a href={pc.href} {...ext} className="bz-btn !px-8 !py-3.5">Book a ritual</a>}{items.length > 0 && <a href="#rituals" className="bz-btn-line !px-8 !py-3.5">Explore the menu</a>}</div>
        </div>
        {(strip.length > 0 || cover) && <div className="tpl-rise mx-auto mt-14 grid max-w-4xl grid-cols-3 gap-3 sm:gap-5" style={d(".3s")}>{(strip.length ? strip : [cover as string]).map((s, n) => <img key={s} src={s} alt="" loading="lazy" className={`aspect-[4/5] w-full object-cover [border-radius:var(--r)] ${n === 1 ? "mt-8 sm:mt-14" : ""}`} />)}</div>}
      </section>

      <section id="rituals" className="mx-auto max-w-6xl scroll-mt-4 px-5 py-16 sm:px-8 md:py-28">
        <h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-light tracking-[-.025em]">The menu of rituals</h2>
        {items.length === 0 ? <div className="mt-10"><Empty text="Our menu of rituals is coming soon." /></div> : (
          <div className="mt-12"><Explorer srcs={srcs}>
            {groups.map((g) => (
              <section key={g.id} aria-label={g.name || "Rituals"} className="mb-14 last:mb-0">
                {g.name && <h3 className="bz-eyebrow border-b pb-3">{g.name}</h3>}
                <ul>{g.list.map((i) => (
                  <li key={i.id} data-i={idx.get(i.id)} tabIndex={-1} className="border-b py-8">
                    {imgOf(i)[0] && <img src={imgOf(i)[0]} alt="" loading="lazy" className="mb-5 aspect-[16/10] w-full object-cover [border-radius:var(--r)] md:hidden" />}
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h4 className="text-2xl font-light tracking-tight">{i.name}</h4><span className="text-lg"><Price i={i} cur={biz.currency} /></span></div>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">{i.unit_note && <span className="bz-accent-text font-medium">{i.unit_note}</span>}{i.featured && <span className="bz-tag bz-tag-warm">Most loved</span>}<Status i={i} /></p>
                    {i.description && <p className="bz-muted mt-3 leading-relaxed">{i.description}</p>}<Options i={i} cur={biz.currency} />
                    <div className="mt-5"><Buy i={i} biz={biz} ordering={ordering} label="Book this ritual" className="bz-btn-line !px-6 !py-2.5" /></div>
                  </li>))}</ul>
              </section>))}
          </Explorer></div>)}
      </section>

      <section className="bz-soft border-y"><div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
        <h2 data-reveal className="text-[clamp(1.75rem,4vw,3rem)] font-light tracking-[-.02em]">What to expect</h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3">{STEPS.map(([t, x], n) => <li key={t} data-reveal><span className="bz-accent-text text-sm font-medium tabular-nums">0{n + 1}</span><h3 className="mt-2 text-2xl font-light">{t}</h3><p className="bz-muted mt-2 leading-relaxed">{x}</p></li>)}</ol>
      </div></section>

      <section id="visit" className="mx-auto grid max-w-6xl scroll-mt-4 gap-10 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-28">
        <div className="md:col-span-6"><h2 data-reveal className="text-[clamp(2rem,4.5vw,3.5rem)] font-light leading-[1.05] tracking-[-.025em]">Come as you are.</h2>{biz.location && <p className="mt-6 text-lg"><span className="bz-eyebrow mb-2 block">Find us</span>{biz.location}</p>}<div className="mt-8 flex flex-wrap gap-2"><ContactLinks b={biz} /></div></div>
        <div data-reveal className="bz-surface bz-border p-7 sm:p-9 md:col-span-6"><p className="bz-eyebrow">Opening hours</p>{hours.length ? <div className="mt-2"><HoursToday lines={hours} /></div> : <p className="mt-4 text-lg">Message us to find a time.</p>}</div>
      </section>
      <Footer branding={branding} />
    </div>
  );
}
