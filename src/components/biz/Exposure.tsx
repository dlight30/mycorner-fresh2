import Lightbox from "../templates/Lightbox";
import Motion from "../templates/Motion";
import { Session } from "./StudioFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";

/** Premium · photographers and creative studios. A film contact sheet: frames on black strips with sprocket holes and frame numbers, each opening full-screen. Session packages read as a clean price list, with a booking request that writes itself. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
const SPROCKET = "before:pointer-events-none before:absolute before:inset-x-0 before:top-2 before:h-2 before:bg-[repeating-linear-gradient(90deg,#d6d6d6_0_9px,transparent_9px_21px)] before:opacity-70 after:pointer-events-none after:absolute after:inset-x-0 after:bottom-2 after:h-2 after:bg-[repeating-linear-gradient(90deg,#d6d6d6_0_9px,transparent_9px_21px)] after:opacity-70";
export default function Exposure({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "Sessions"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path); const ext = pc?.ext ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const frames = sortItems(items).flatMap((i) => imgOf(i).map((src) => ({ src, name: i.name }))).slice(0, 18); const hero = cover ?? frames[0]?.src ?? null;
  const rows: typeof frames[] = []; for (let i = 0; i < frames.length; i += 6) rows.push(frames.slice(i, i + 6));
  return (
    <div id="top" className="overflow-x-clip">
      <Motion /><Lightbox /><TryBar name={trying} sample={sample} />
      <header className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-6 sm:px-8"><a href="#top" className="flex min-w-0 items-center gap-3"><Brandmark b={biz} className="h-10 w-10 shrink-0 rounded-[var(--r-sm)] text-base" /><span className="truncate text-lg font-semibold tracking-tight">{biz.name}</span></a>
        <nav aria-label="Sections" className="ml-auto flex items-center gap-6 text-sm font-medium">{frames.length > 2 && <a href="#sheet" className="hidden hover:underline sm:block">The work</a>}{items.length > 0 && <a href="#sessions" className="hidden hover:underline sm:block">Sessions</a>}<a href="#book" className="bz-btn !py-2">Book a session</a></nav></header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-6 sm:px-8 md:grid-cols-12 md:pb-28 md:pt-12">
        <div className="md:col-span-6">
          <p className="tpl-rise bz-eyebrow">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-6 break-words text-[clamp(3rem,9vw,7.5rem)] font-bold leading-[.9] tracking-[-.05em]" style={d(".08s")}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise bz-muted mt-8 max-w-md whitespace-pre-line text-lg leading-relaxed" style={d(".16s")}>{biz.description}</p>}
          <div className="tpl-rise mt-10 flex flex-wrap gap-3" style={d(".24s")}><a href="#book" className="bz-btn !px-8 !py-3.5">Book a session</a>{pc && <a href={pc.href} {...ext} className="bz-btn-line !px-8 !py-3.5">Message on {pc.label}</a>}</div>
        </div>
        <figure className="tpl-rise md:col-span-6" style={d(".2s")}><div className="bg-[#0b0b0c] p-3 pb-2 sm:p-4 sm:pb-3"><div className="bz-soft aspect-[4/5] overflow-hidden sm:aspect-[5/6]">{hero ? <img data-parallax="1" src={hero} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center"><Brandmark b={biz} className="h-28 w-28 rounded-full text-5xl" /></div>}</div><figcaption className="mt-2 flex justify-between text-xs tabular-nums text-white/60"><span>01A</span><span className="bz-accent-text">▶ 01</span></figcaption></div></figure>
      </section>

      {rows.length > 0 && frames.length > 2 && <section id="sheet" aria-label="Contact sheet" className="scroll-mt-4 bg-[#0b0b0c] py-14 text-white md:py-24"><div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-bold tracking-[-.04em]">The contact sheet</h2><p data-reveal className="mt-3 max-w-md text-lg text-white/60">Tap any frame to see it full size.</p>
        <div className="mt-10 space-y-3">{rows.map((r, ri) => <div key={ri} className={`relative border-y border-white/10 bg-[#151517] px-3 pb-6 pt-7 sm:px-4 ${SPROCKET}`}><div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{r.map((f, n) => <figure key={f.src} data-reveal><img data-lb="sheet" tabIndex={0} src={f.src} alt={f.name} loading="lazy" className="aspect-[3/2] w-full cursor-zoom-in object-cover transition duration-300 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]" /><figcaption className="bz-accent-text mt-1.5 text-[11px] tabular-nums">{String(ri * 6 + n + 1).padStart(2, "0")}A</figcaption></figure>)}</div></div>)}</div>
      </div></section>}

      <section id="sessions" className="mx-auto max-w-7xl scroll-mt-4 px-5 py-16 sm:px-8 md:py-28">
        <h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-bold tracking-[-.04em]">Sessions</h2>
        {items.length === 0 && <div className="mt-10"><Empty text="Session packages are coming soon." /></div>}
        <div className="mt-10 space-y-14">{groups.map((g) => (
          <section key={g.id} aria-label={g.name || "Sessions"}>
            {g.name && <h3 className="bz-eyebrow mb-3">{g.name}</h3>}
            <ul className="border-t">{g.list.map((i) => (
              <li key={i.id} data-reveal className="grid gap-5 border-b py-8 md:grid-cols-12 md:items-start md:gap-10">
                <div className="md:col-span-4"><div className="flex flex-wrap items-center gap-2"><h4 className="text-2xl font-semibold tracking-tight">{i.name}</h4>{i.featured && <span className="bz-tag bz-tag-warm">Popular</span>}<Status i={i} /></div>{i.unit_note && <p className="bz-accent-text mt-1 text-sm font-medium">{i.unit_note}</p>}</div>
                <div className="md:col-span-5">{i.description && <p className="bz-muted leading-relaxed">{i.description}</p>}<Options i={i} cur={biz.currency} /></div>
                <div className="flex items-center justify-between gap-4 md:col-span-3 md:flex-col md:items-end"><Price i={i} cur={biz.currency} className="text-2xl font-semibold" /><Buy i={i} biz={biz} ordering={ordering} label="Book this session" className="bz-btn !px-6 !py-2.5" /></div>
              </li>))}</ul>
          </section>))}</div>
      </section>

      <section id="book" className="bz-soft scroll-mt-4 border-t"><div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-28">
        <div className="md:col-span-5"><h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-bold leading-[.98] tracking-[-.04em]">Let’s make some frames.</h2>{biz.location && <p className="mt-6 text-lg"><span className="bz-eyebrow mb-2 block">Studio</span>{biz.location}</p>}{biz.opening_hours && <p className="mt-6 whitespace-pre-line text-base"><span className="bz-eyebrow mb-2 block">Hours</span>{biz.opening_hours}</p>}<div className="mt-8 flex flex-wrap gap-2"><ContactLinks b={biz} /></div></div>
        <div data-reveal className="bz-surface bz-border p-6 sm:p-9 md:col-span-7"><Session name={biz.name} options={items.map((i) => i.name)} c={{ wa: biz.whatsapp || null, email: biz.contact_email, phone: biz.phone, subject: "Session booking" }} /></div>
      </div></section>
      <Footer branding={branding} />
    </div>
  );
}
