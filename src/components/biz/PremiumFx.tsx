"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { waLink } from "@/lib/business";

const reduce = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export type Channel = { wa: string | null; email: string | null; phone: string | null; subject: string };
export const hrefFor = (text: string, c: Channel) => c.wa ? waLink(c.wa, text) : c.email ? `mailto:${c.email}?subject=${encodeURIComponent(c.subject)}&body=${encodeURIComponent(text)}` : c.phone ? `tel:${c.phone}` : null;
export const dateText = (d: string) => d ? new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : "";
const FIELD = "bz-surface w-full border px-4 py-3 text-base [border-radius:var(--r-sm)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]";

function Chips({ legend, options, value, onChange }: { legend: string; options: string[]; value: string; onChange: (v: string) => void }) {
  if (!options.length) return null;
  return <fieldset><legend className="bz-eyebrow mb-3">{legend}</legend><div className="flex flex-wrap gap-2">{options.map((o) => <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(value === o ? "" : o)} className={`rounded-full border px-4 py-2 text-sm font-medium transition ${value === o ? "bz-accent border-transparent" : "bz-surface hover:opacity-80"}`}>{o}</button>)}</div></fieldset>;
}
function Send({ text, c, idle }: { text: string; c: Channel; idle: string }) {
  const href = hrefFor(text, c);
  return <div className="space-y-4">{href ? <a href={href} {...(c.wa ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="bz-btn !w-full !py-3.5">{c.wa ? "Send on WhatsApp" : c.email ? "Send by email" : idle}</a> : <p className="bz-muted text-sm">Contact details are coming soon.</p>}<p className="bz-muted text-sm" aria-live="polite">{text}</p></div>;
}
const Label = ({ t, children }: { t: string; children: ReactNode }) => <label className="block text-sm"><span className="bz-eyebrow mb-2 block">{t}</span>{children}</label>;

/** Table reservation: date, time and party size, written into a message on the channel the restaurant uses. */
export function Reserve({ name, c, times }: { name: string; c: Channel; times: string[] }) {
  const [date, setDate] = useState(""); const [time, setTime] = useState(""); const [n, setN] = useState(2); const [note, setNote] = useState("");
  const text = `Hello ${name}, I'd like to reserve a table for ${n} ${n === 1 ? "guest" : "guests"}${date ? ` on ${dateText(date)}` : ""}${time ? ` at ${time}` : ""}.${note ? ` ${note}` : ""}`;
  const step = "bz-surface grid h-11 w-11 place-items-center rounded-full border text-lg transition hover:opacity-80 disabled:opacity-30";
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2"><Label t="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={FIELD} /></Label>
        <Label t="Time"><select value={time} onChange={(e) => setTime(e.target.value)} className={FIELD}><option value="">Choose a time</option>{times.map((t) => <option key={t} value={t}>{t}</option>)}</select></Label></div>
      <div><p className="bz-eyebrow mb-3" id="party-label">Party size</p><div role="group" aria-labelledby="party-label" className="flex items-center gap-4"><button type="button" aria-label="Fewer guests" disabled={n <= 1} onClick={() => setN((x) => Math.max(1, x - 1))} className={step}>−</button><span className="min-w-8 text-center text-2xl font-semibold tabular-nums" aria-live="polite">{n}</span><button type="button" aria-label="More guests" disabled={n >= 12} onClick={() => setN((x) => Math.min(12, x + 1))} className={step}>+</button></div></div>
      <Label t="Anything we should know?"><input type="text" value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} placeholder="Allergies, a celebration, seating" className={FIELD} /></Label>
      <Send text={text} c={c} idle="Call to reserve" />
    </div>
  );
}

/** Private viewing request: pick a property, a day and a time of day. */
export function Viewing({ name, c, options }: { name: string; c: Channel; options: string[] }) {
  const [p, setP] = useState(""); const [date, setDate] = useState(""); const [tod, setTod] = useState("");
  const text = `Hello ${name}, I'd like to arrange a private viewing${p ? ` of ${p}` : ""}${date ? ` on ${dateText(date)}` : ""}${tod ? ` in the ${tod.toLowerCase()}` : ""}.`;
  return (
    <div className="space-y-6">
      {options.length > 0 && <Label t="Property"><select value={p} onChange={(e) => setP(e.target.value)} className={FIELD}><option value="">Any property</option>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></Label>}
      <Label t="Preferred day"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={FIELD} /></Label>
      <Chips legend="Time of day" options={["Morning", "Afternoon", "Evening"]} value={tod} onChange={setTod} />
      <Send text={text} c={c} idle="Call to arrange" />
    </div>
  );
}

/** Consultation request: pick a service, a day and how you would like to meet. */
export function Consult({ name, c, options }: { name: string; c: Channel; options: string[] }) {
  const [s, setS] = useState(""); const [date, setDate] = useState(""); const [how, setHow] = useState("");
  const text = `Hello ${name}, I'd like to book a consultation${s ? ` about ${s}` : ""}${date ? `, ideally on ${dateText(date)}` : ""}${how ? `, by ${how.toLowerCase()}` : ""}.`;
  return (
    <div className="space-y-6">
      {options.length > 0 && <Label t="What do you need help with?"><select value={s} onChange={(e) => setS(e.target.value)} className={FIELD}><option value="">Not sure yet</option>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></Label>}
      <Label t="Preferred day"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={FIELD} /></Label>
      <Chips legend="How would you like to meet?" options={["Video call", "In person", "Phone call"]} value={how} onChange={setHow} />
      <Send text={text} c={c} idle="Call to book" />
    </div>
  );
}

export type Slide = { src: string; title: string; sub: string; href: string };
/** A crossfading hero slideshow. Autoplays only when motion is allowed, pauses on hover and focus, and has previous, next and dot controls. */
export function Slideshow({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0); const [paused, setPaused] = useState(false); const [motion, setMotion] = useState(false); const n = slides.length;
  useEffect(() => setMotion(!reduce()), []);
  useEffect(() => { if (!motion || paused || n < 2) return; const t = setInterval(() => setI((x) => (x + 1) % n), 6500); return () => clearInterval(t); }, [motion, paused, n]);
  const cur = slides[Math.min(i, n - 1)]; const btn = "grid h-10 w-10 place-items-center rounded-full border border-white/50 text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";
  return (
    <div className="absolute inset-0" role="group" aria-roledescription="carousel" aria-label="Featured properties" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {slides.map((s, k) => <img key={s.src} src={s.src} alt="" aria-hidden={k !== i} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1400ms] ${k === i ? "opacity-100" : "opacity-0"}`} />)}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/55" />
      {n > 1 && <div className="absolute bottom-5 right-5 z-20 flex items-center gap-3 text-white sm:bottom-8 sm:right-8">
        <a href={cur.href} className="hidden max-w-[16rem] text-right text-sm leading-snug hover:underline md:block"><span className="block truncate font-medium">{cur.title}</span><span className="block truncate opacity-80">{cur.sub}</span></a>
        <button type="button" aria-label="Previous property" onClick={() => setI((i + n - 1) % n)} className={btn}>←</button><button type="button" aria-label="Next property" onClick={() => setI((i + 1) % n)} className={btn}>→</button>
      </div>}
    </div>
  );
}

/** Split view for a treatment menu: a sticky photo on the left that follows whichever row you point at, focus or scroll to. Rows carry data-i (a photo index). */
export function Explorer({ srcs, children }: { srcs: string[]; children: ReactNode }) {
  const [on, setOn] = useState(0); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rows = Array.from(ref.current?.querySelectorAll<HTMLElement>("[data-i]") ?? []); if (!rows.length || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => { const v = es.filter((e) => e.isIntersecting)[0]; const k = Number((v?.target as HTMLElement | undefined)?.dataset.i); if (v && k >= 0) setOn(k); }, { rootMargin: "-40% 0px -50% 0px" });
    rows.forEach((r) => io.observe(r)); return () => io.disconnect();
  }, []);
  const pick = (t: EventTarget | null) => { const k = Number((t as HTMLElement | null)?.closest<HTMLElement>("[data-i]")?.dataset.i); if (k >= 0) setOn(k); };
  return (
    <div className="grid gap-10 md:grid-cols-12 md:gap-14">
      <div className="hidden md:col-span-5 md:block"><div className="bz-soft sticky top-8 aspect-[4/5] max-h-[calc(100svh-4rem)] w-full overflow-hidden [border-radius:var(--r)]">{srcs.map((s, k) => <img key={s} src={s} alt="" aria-hidden loading="lazy" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${k === on ? "opacity-100" : "opacity-0"}`} />)}</div></div>
      <div ref={ref} className="md:col-span-7" onMouseOver={(e) => pick(e.target)} onFocus={(e) => pick(e.target)}>{children}</div>
    </div>
  );
}
