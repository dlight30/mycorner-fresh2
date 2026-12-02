"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { waLink } from "@/lib/business";

const reduce = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One big photo with thumbnails that swap it. */
export function Gallery({ srcs, alt, ratio = "aspect-[4/3]" }: { srcs: string[]; alt: string; ratio?: string }) {
  const [i, setI] = useState(0);
  if (!srcs.length) return <div aria-hidden className={`bz-soft w-full ${ratio} [border-radius:var(--r)]`} />;
  return (
    <div>
      <img src={srcs[Math.min(i, srcs.length - 1)]} alt={alt} loading="lazy" className={`${ratio} w-full object-cover [border-radius:var(--r)]`} />
      {srcs.length > 1 && <div role="group" aria-label={`${alt} photos`} className="mt-2 flex gap-2 overflow-x-auto">{srcs.slice(0, 6).map((s, k) => <button key={s} type="button" aria-label={`Show photo ${k + 1}`} aria-pressed={k === i} onClick={() => setI(k)} className={`h-14 w-14 shrink-0 overflow-hidden border-2 transition [border-radius:var(--r-sm)] ${k === i ? "border-[var(--accent)]" : "border-transparent opacity-65 hover:opacity-100"}`}><img src={s} alt="" loading="lazy" className="h-full w-full object-cover" /></button>)}</div>}
    </div>
  );
}

/** Filter chips. The cards stay server-rendered; each carries data-cat and is hidden or shown here. */
export function Filter({ names, all = "All", children }: { names: string[]; all?: string; children: ReactNode }) {
  const [c, setC] = useState(all); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.querySelectorAll<HTMLElement>("[data-cat]").forEach((el) => { el.hidden = c !== all && el.dataset.cat !== c; }); }, [c, all]);
  return (
    <div>
      {names.length > 1 && <div role="group" aria-label="Filter" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">{[all, ...names].map((x) => <button key={x} type="button" aria-pressed={c === x} onClick={() => setC(x)} className={`shrink-0 rounded-full border px-5 py-2 text-sm font-medium transition ${c === x ? "bz-accent border-transparent" : "bz-surface hover:opacity-80"}`}>{x}</button>)}</div>}
      <div ref={ref} className="mt-6">{children}</div>
    </div>
  );
}

/** A horizontal snap rail with back and forward buttons. Children are the <li> cards. */
export function Rail({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null); const [st, setSt] = useState({ l: false, r: true });
  const upd = () => { const el = ref.current; if (el) setSt({ l: el.scrollLeft > 4, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 }); };
  useEffect(() => { upd(); addEventListener("resize", upd); return () => removeEventListener("resize", upd); }, []);
  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: reduce() ? "auto" : "smooth" });
  const b = "bz-surface grid h-10 w-10 place-items-center rounded-full border text-lg transition hover:opacity-80 disabled:opacity-30";
  return (
    <div>
      <ul ref={ref} onScroll={upd} aria-label={label} className="bz-snap flex gap-4 overflow-x-auto pb-3">{children}</ul>
      <div className="mt-3 flex gap-2"><button type="button" disabled={!st.l} aria-label={`Scroll ${label} back`} onClick={() => go(-1)} className={b}>←</button><button type="button" disabled={!st.r} aria-label={`Scroll ${label} forward`} onClick={() => go(1)} className={b}>→</button></div>
    </div>
  );
}

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const covers = (line: string, d: number) => {
  const s = line.trim().toLowerCase(); const m = s.match(/^([a-z]{3})[a-z]*\s*(?:-|–|—|to)\s*([a-z]{3})/);
  if (m) { const a = DAYS.indexOf(m[1]), z = DAYS.indexOf(m[2]); if (a >= 0 && z >= 0) return a <= z ? d >= a && d <= z : d >= a || d <= z; }
  return DAYS.indexOf(s.slice(0, 3)) === d;
};
/** Opening hours with today's line picked out. Runs after hydration so server and client markup match. */
export function HoursToday({ lines }: { lines: string[] }) {
  const [today, setToday] = useState(-1);
  useEffect(() => setToday(new Date().getDay()), []);
  return <ul className="divide-y">{lines.map((l) => { const on = today >= 0 && covers(l, today); return <li key={l} className={`flex items-center justify-between gap-4 py-3 text-lg ${on ? "bz-accent-text font-semibold" : ""}`}><span>{l}</span>{on && <span className="bz-tag bz-tag-warm shrink-0">Today</span>}</li>; })}</ul>;
}

/** "Plan your event": pick a package, a date and a guest count, then send it as a ready-written message on the channel the business uses. */
export function Planner({ options, name, wa, email, phone }: { options: string[]; name: string; wa: string | null; email: string | null; phone: string | null }) {
  const [pkg, setPkg] = useState(""); const [date, setDate] = useState(""); const [guests, setGuests] = useState("");
  const when = date ? new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
  const text = `Hi ${name}! I'd like to plan an event${pkg ? ` with the ${pkg} package` : ""}${when ? ` on ${when}` : ""}${guests ? ` for about ${guests} guests` : ""}. Can we talk?`;
  const href = wa ? waLink(wa, text) : email ? `mailto:${email}?subject=${encodeURIComponent("Event enquiry")}&body=${encodeURIComponent(text)}` : phone ? `tel:${phone}` : null;
  const field = "bz-surface w-full border px-4 py-3 text-base [border-radius:var(--r-sm)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]";
  return (
    <div className="space-y-6">
      {options.length > 0 && <fieldset><legend className="bz-eyebrow mb-3">Package</legend><div className="flex flex-wrap gap-2">{options.map((o) => <button key={o} type="button" aria-pressed={pkg === o} onClick={() => setPkg(pkg === o ? "" : o)} className={`rounded-full border px-4 py-2 text-sm font-medium transition ${pkg === o ? "bz-accent border-transparent" : "bz-surface hover:opacity-80"}`}>{o}</button>)}</div></fieldset>}
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm"><span className="bz-eyebrow mb-2 block">Date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} /></label><label className="block text-sm"><span className="bz-eyebrow mb-2 block">Guests</span><input type="number" inputMode="numeric" min={1} max={5000} placeholder="e.g. 120" value={guests} onChange={(e) => setGuests(e.target.value)} className={field} /></label></div>
      {href ? <a href={href} {...(wa ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="bz-btn !w-full !py-3.5">{wa ? "Send on WhatsApp" : email ? "Send by email" : "Call to plan"}</a> : <p className="bz-muted text-sm">Contact details are coming soon.</p>}
      <p className="bz-muted text-sm" aria-live="polite">{text}</p>
    </div>
  );
}
