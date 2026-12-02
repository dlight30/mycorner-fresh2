"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Gallery } from "./BizFx";
import { dateText, hrefFor, type Channel } from "./PremiumFx";

const FIELD = "bz-surface w-full border px-4 py-3 text-base [border-radius:var(--r-sm)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]";
const chip = (on: boolean) => `shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${on ? "bz-accent border-transparent" : "bz-surface hover:opacity-80"}`;
const Field = ({ t, children }: { t: string; children: ReactNode }) => <label className="block text-sm"><span className="bz-eyebrow mb-2 block">{t}</span>{children}</label>;
function Go({ text, c, idle, off }: { text: string; c: Channel; idle: string; off?: string }) {
  const href = off ? null : hrefFor(text, c);
  return <div className="space-y-4">{href ? <a href={href} {...(c.wa ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="bz-btn !w-full !py-3.5">{c.wa ? "Send on WhatsApp" : c.email ? "Send by email" : idle}</a> : <span aria-disabled className="bz-btn !w-full !py-3.5 pointer-events-none opacity-40">{idle}</span>}<p className="bz-muted text-sm" aria-live="polite">{off || text}</p></div>;
}

export type Spec = { group: string; items: { label: string; tone?: string }[] };
export type Piece = { id: string; name: string; cat: string; price: string; note: string | null; desc: string; imgs: string[]; specs: Spec[]; tag: string | null; action: ReactNode };
const RATIO = ["aspect-[4/5]", "aspect-square", "aspect-[3/4]"];
/** A masonry catalogue with category chips. Opening a piece shows a quick-view dialog (the native <dialog>, so Escape and focus handling come built in) with photos, finishes and the enquiry button. */
export function Catalogue({ pieces, cats }: { pieces: Piece[]; cats: string[] }) {
  const [c, setC] = useState("All"); const [open, setOpen] = useState<string | null>(null); const ref = useRef<HTMLDialogElement>(null);
  const cur = pieces.find((p) => p.id === open) ?? null; const shown = c === "All" ? pieces : pieces.filter((p) => p.cat === c);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (cur && !d.open) { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); }
    else if (!cur && d.open) { if (typeof d.close === "function") d.close(); else d.removeAttribute("open"); }
  }, [cur]);
  return (
    <div>
      {cats.length > 1 && <div role="group" aria-label="Filter the collection" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">{["All", ...cats].map((x) => <button key={x} type="button" aria-pressed={c === x} onClick={() => setC(x)} className={chip(c === x)}>{x}</button>)}</div>}
      <ul className="mt-6 columns-2 gap-4 lg:columns-3 [&>li]:mb-4">{shown.map((p, n) => (
        <li key={p.id} className="break-inside-avoid">
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen(p.id)} className="group block w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]">
            <span className="bz-soft relative block overflow-hidden [border-radius:var(--r)]">{p.imgs[0] ? <img src={p.imgs[0]} alt={p.name} loading="lazy" className={`${RATIO[n % 3]} w-full object-cover transition duration-500 group-hover:scale-105`} /> : <span className={`${RATIO[n % 3]} block w-full`} />}{p.tag && <span className="bz-tag bz-tag-warm absolute left-3 top-3 !bg-[var(--surface)]">{p.tag}</span>}</span>
            <span className="mt-3 flex items-baseline justify-between gap-3"><span className="min-w-0 font-medium tracking-tight">{p.name}</span><span className="bz-muted shrink-0 text-sm tabular-nums">{p.price}</span></span>
          </button>
        </li>))}</ul>
      <dialog ref={ref} aria-label={cur?.name ?? "Piece details"} onClose={() => setOpen(null)} onClick={(e) => { if (e.target === e.currentTarget) setOpen(null); }} className="bz-surface m-auto max-h-[92svh] w-[min(62rem,calc(100vw-1.5rem))] overflow-y-auto border p-0 backdrop:bg-black/60 [border-radius:var(--r)]">
        {pieces.map((p) => (
          <div key={p.id} hidden={p.id !== open} className="grid gap-8 p-5 sm:p-8 md:grid-cols-2">
            <Gallery srcs={p.imgs} alt={p.name} ratio="aspect-[4/5]" />
            <div className="flex flex-col">
              <button type="button" aria-label="Close" onClick={() => setOpen(null)} className="bz-surface ml-auto grid h-10 w-10 place-items-center rounded-full border text-lg transition hover:opacity-80">×</button>
              <h3 className="mt-2 text-3xl font-light leading-tight tracking-tight">{p.name}</h3>
              <p className="mt-3 text-2xl font-medium tabular-nums">{p.price}</p>
              {p.note && <p className="bz-muted mt-1 text-sm">{p.note}</p>}
              {p.desc && <p className="bz-muted mt-5 leading-relaxed">{p.desc}</p>}
              {p.specs.map((sp) => <div key={sp.group} className="mt-6"><p className="bz-eyebrow">{sp.group}</p><ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">{sp.items.map((it) => <li key={it.label} className="flex items-center gap-2 text-sm">{it.tone && <span aria-hidden className="h-5 w-5 rounded-full border border-black/15" style={{ background: it.tone }} />}{it.label}</li>)}</ul></div>)}
              <div className="mt-auto pt-8">{p.action}</div>
            </div>
          </div>))}
      </dialog>
    </div>
  );
}

export type Band = { id: string; label: string; min: number; max: number };
/** Shop controls: category chips, "shop by budget" bands and a sort. The product cards stay server-rendered; each carries data-price, data-cat and data-rank, and this component hides and reorders them. */
export function Shop({ cats, bands, children }: { cats: string[]; bands: Band[]; children: ReactNode }) {
  const [c, setC] = useState("All"); const [b, setB] = useState("all"); const [sort, setSort] = useState("featured"); const [count, setCount] = useState<number | null>(null); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current; if (!root) return; const band = bands.find((x) => x.id === b); const vis: HTMLElement[] = []; const price = (el: HTMLElement) => (el.dataset.price === "" ? NaN : Number(el.dataset.price));
    root.querySelectorAll<HTMLElement>("[data-price]").forEach((el) => { const p = price(el); const ok = (c === "All" || el.dataset.cat === c) && (!band || (!Number.isNaN(p) && p >= band.min && p < band.max)); el.hidden = !ok; if (ok) vis.push(el); });
    const key = (el: HTMLElement) => { const p = price(el); return sort === "low" ? (Number.isNaN(p) ? 1e15 : p) : sort === "high" ? (Number.isNaN(p) ? 1e15 : -p) : Number(el.dataset.rank); };
    [...vis].sort((x, y) => key(x) - key(y)).forEach((el, k) => { el.style.order = String(k); }); setCount(vis.length);
  }, [c, b, sort, bands]);
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <div className="space-y-3">
          {cats.length > 1 && <div role="group" aria-label="Category" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">{["All", ...cats].map((x) => <button key={x} type="button" aria-pressed={c === x} onClick={() => setC(x)} className={chip(c === x)}>{x}</button>)}</div>}
          {bands.length > 0 && <div role="group" aria-label="Shop by budget" className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1"><span className="bz-eyebrow shrink-0 pr-1">Budget</span>{[{ id: "all", label: "Any" } as Band, ...bands].map((x) => <button key={x.id} type="button" aria-pressed={b === x.id} onClick={() => setB(x.id)} className={chip(b === x.id)}>{x.label}</button>)}</div>}
        </div>
        <label className="flex items-center gap-3 text-sm"><span className="bz-eyebrow">Sort</span><select value={sort} onChange={(e) => setSort(e.target.value)} className={`${FIELD} !w-auto !py-2`}><option value="featured">Featured</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option></select></label>
      </div>
      <p className="bz-muted mt-4 text-sm" aria-live="polite">{count === null ? "" : count === 0 ? "Nothing matches. Try a wider budget." : `Showing ${count} ${count === 1 ? "item" : "items"}`}</p>
      <div ref={ref} className="mt-4">{children}</div>
    </div>
  );
}

/** Availability bar for a hotel, lodge or venue: dates, guests and an optional room, written into a message on the channel the business uses. */
export function StayBar({ name, c, rooms }: { name: string; c: Channel; rooms: string[] }) {
  const [today, setToday] = useState(""); const [a, setA] = useState(""); const [z, setZ] = useState(""); const [g, setG] = useState("2"); const [room, setRoom] = useState("");
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), []);
  const nights = a && z ? Math.round((new Date(`${z}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / 86400000) : 0; const bad = !!a && !!z && nights <= 0; const guests = Number(g) || 1;
  const text = `Hello ${name}, is there availability${room ? ` for the ${room}` : ""}${a ? ` from ${dateText(a)}` : ""}${z ? ` to ${dateText(z)}` : ""}${nights > 0 ? ` (${nights} ${nights === 1 ? "night" : "nights"})` : ""} for ${guests} ${guests === 1 ? "guest" : "guests"}?`;
  return (
    <div className="bz-surface bz-border p-5 shadow-xl sm:p-6">
      <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field t="Check in"><input type="date" min={today} value={a} onChange={(e) => { setA(e.target.value); if (z && e.target.value >= z) setZ(""); }} className={FIELD} /></Field>
        <Field t="Check out"><input type="date" min={a || today} value={z} onChange={(e) => setZ(e.target.value)} className={FIELD} /></Field>
        <Field t="Guests"><select value={g} onChange={(e) => setG(e.target.value)} className={FIELD}>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}</option>)}</select></Field>
        {rooms.length > 0 && <Field t="Room"><select value={room} onChange={(e) => setRoom(e.target.value)} className={FIELD}><option value="">Any</option>{rooms.map((r) => <option key={r} value={r}>{r}</option>)}</select></Field>}
      </div>
      <div className="mt-5"><Go text={text} c={c} idle="Check availability" off={bad ? "Check-out must be after check-in." : undefined} /></div>
    </div>
  );
}

/** Photo session request: pick a package, a day and where to shoot. */
export function Session({ name, c, options }: { name: string; c: Channel; options: string[] }) {
  const [s, setS] = useState(""); const [date, setDate] = useState(""); const [where, setWhere] = useState("");
  const text = `Hello ${name}, I'd like to book a session${s ? ` (${s})` : ""}${date ? ` on ${dateText(date)}` : ""}${where ? ` ${where.toLowerCase()}` : ""}.`;
  return (
    <div className="space-y-6">
      {options.length > 0 && <Field t="Session"><select value={s} onChange={(e) => setS(e.target.value)} className={FIELD}><option value="">Not sure yet</option>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></Field>}
      <Field t="Preferred day"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={FIELD} /></Field>
      <fieldset><legend className="bz-eyebrow mb-3">Where?</legend><div className="flex flex-wrap gap-2">{["In the studio", "On location"].map((o) => <button key={o} type="button" aria-pressed={where === o} onClick={() => setWhere(where === o ? "" : o)} className={chip(where === o)}>{o}</button>)}</div></fieldset>
      <Go text={text} c={c} idle="Call to book" />
    </div>
  );
}
