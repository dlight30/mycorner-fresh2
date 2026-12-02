import Motion from "../templates/Motion";
import { Gallery, HoursToday } from "./BizFx";
import { StayBar } from "./StudioFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";

/** Premium · hotels, guesthouses, lodges and venues. A full-bleed arrival with an availability bar that writes the enquiry, rooms, dining, experiences and venue hire as large cards with photo galleries, and a visitor guide. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
export default function Stay({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "Stay with us"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path); const ext = pc?.ext ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const hero = cover ?? (sortItems(items).map((i) => imgOf(i)[0]).find(Boolean) ?? null); const hours = (biz.opening_hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  const rooms = (groups[0]?.list ?? []).map((i) => i.name);
  return (
    <div id="top" className="overflow-x-clip">
      <Motion /><TryBar name={trying} sample={sample} />
      <section className="relative isolate flex min-h-[88svh] flex-col text-white">
        <div className="absolute inset-0 -z-20 bg-[radial-gradient(70%_60%_at_60%_30%,#2b3b46,#0b1116)]">{hero && <img data-parallax="1" src={hero} alt="" className="h-full w-full object-cover" />}</div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/30 to-black/50" />
        <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-6 sm:px-8"><a href="#top" className="flex min-w-0 items-center gap-3"><Brandmark b={biz} className="h-10 w-10 shrink-0 rounded-full text-base" /><span className="hidden truncate text-lg font-medium tracking-tight sm:block">{biz.name}</span></a>
          <nav aria-label="Sections" className="flex items-center gap-5 text-sm font-medium">{items.length > 0 && <a href="#rooms" className="hidden hover:underline sm:block">Stay</a>}<a href="#guide" className="hidden hover:underline sm:block">Visit</a><a href="#availability" className="rounded-full border border-white/70 px-5 py-2 transition hover:bg-white hover:text-black">Check availability</a></nav></header>
        <div className="mx-auto flex w-full max-w-7xl flex-1 items-end px-5 pb-28 pt-20 sm:px-8"><div className="max-w-3xl">
          <p className="tpl-rise text-xs uppercase tracking-[.34em] text-white/75">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(3rem,8.5vw,7rem)] font-light leading-[.94] tracking-[-.025em]" style={d(".08s")}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise mt-6 max-w-xl whitespace-pre-line text-lg leading-relaxed text-white/85" style={d(".16s")}>{biz.description}</p>}
        </div></div>
      </section>
      <div id="availability" className="relative z-10 mx-auto -mt-16 max-w-6xl scroll-mt-4 px-5 sm:px-8"><StayBar name={biz.name} rooms={rooms} c={{ wa: biz.whatsapp || null, email: biz.contact_email, phone: biz.phone, subject: "Availability enquiry" }} /></div>

      <section id="rooms" className="mx-auto max-w-7xl scroll-mt-4 px-5 py-16 sm:px-8 md:py-28">
        <h2 data-reveal className="text-[clamp(2rem,5vw,4rem)] font-light tracking-[-.03em]">Rooms, dining and experiences</h2>
        {items.length === 0 && <div className="mt-10"><Empty text="Rooms and experiences are coming soon." /></div>}
        <div className="mt-6">{groups.map((g) => (
          <section key={g.id} aria-label={g.name || "Rooms"}>
            {g.name && <h3 className="bz-eyebrow mt-14 border-b pb-3">{g.name}</h3>}
            {g.list.map((i, n) => (
              <article key={i.id} className="grid items-center gap-8 border-b py-12 md:grid-cols-12 md:gap-14 md:py-16">
                <div data-reveal className={`md:col-span-6 ${n % 2 ? "md:order-2" : ""}`}><Gallery srcs={imgOf(i)} alt={i.name} ratio="aspect-[4/3]" /></div>
                <div className="md:col-span-6"><div className="flex flex-wrap items-center gap-2">{i.featured && <span className="bz-tag bz-tag-warm">Guest favourite</span>}<Status i={i} /></div>
                  <h4 data-reveal className="mt-3 text-[clamp(1.75rem,3.2vw,2.75rem)] font-light leading-[1.05] tracking-[-.02em]">{i.name}</h4>
                  <p className="mt-3 flex flex-wrap items-baseline gap-x-3 text-2xl font-light"><Price i={i} cur={biz.currency} className="!font-light" />{i.unit_note && <span className="bz-muted text-base">{i.unit_note}</span>}</p>
                  {i.description && <p data-reveal className="bz-muted mt-5 leading-relaxed">{i.description}</p>}<Options i={i} cur={biz.currency} />
                  <div className="mt-7"><Buy i={i} biz={biz} ordering={ordering} label={g === groups[0] ? "Check availability" : "Enquire"} className="bz-btn !px-7 !py-3" /></div></div>
              </article>))}
          </section>))}</div>
      </section>

      <section id="guide" className="bz-soft scroll-mt-4 border-t"><div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24">
        <div className="md:col-span-6"><h2 data-reveal className="text-[clamp(2rem,4.5vw,3.5rem)] font-light leading-[1.05] tracking-[-.025em]">Plan your visit</h2>{biz.location && <p className="mt-6 text-lg"><span className="bz-eyebrow mb-2 block">Where to find us</span>{biz.location}</p>}{biz.location && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${biz.name} ${biz.location}`)}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block border-b border-current pb-0.5 text-sm font-medium">Open in Maps ↗</a>}<div className="mt-8 flex flex-wrap gap-2">{pc && <a href={pc.href} {...ext} className="bz-btn !px-7 !py-3">Message us on {pc.label}</a>}<ContactLinks b={biz} /></div></div>
        <div data-reveal className="bz-surface bz-border p-7 sm:p-9 md:col-span-6"><p className="bz-eyebrow">Reception hours</p>{hours.length ? <div className="mt-2"><HoursToday lines={hours} /></div> : <p className="mt-4 text-lg">Message us any time. We reply as soon as we can.</p>}</div>
      </div></section>
      <Footer branding={branding} />
    </div>
  );
}
