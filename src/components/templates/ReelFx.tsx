"use client";
import { useEffect, useState } from "react";
export type Film = { id: string; title: string; meta: string; cover: string | null; year: string | null };
/** A running timecode (hours:minutes:seconds:frames at 24fps). Static under reduced motion. */
export function Timecode() {
  const [t, setT] = useState("00:00:00:00");
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t0 = performance.now(); const p = (x: number) => String(x).padStart(2, "0");
    const id = setInterval(() => { const ms = performance.now() - t0; const s = Math.floor(ms / 1000); setT(`${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}:${p(Math.floor((ms % 1000) / (1000 / 24)))}`); }, 80);
    return () => clearInterval(id);
  }, []);
  return <span aria-hidden className="tabular-nums">{t}</span>;
}
/** The screening room: point at a title and its frame fades up in the 2.39:1 screen. Each title also jumps to its film below. */
export function Screening({ films }: { films: Film[] }) {
  const [on, setOn] = useState(0); const f = films[on] ?? films[0];
  return (
    <div className="grid gap-6 md:grid-cols-12 md:gap-10">
      <div className="relative aspect-video overflow-hidden bg-white/5 sm:aspect-[239/100] md:order-2 md:col-span-8">
        {films.map((x, i) => x.cover && <img key={x.id} src={x.cover} alt={i === on ? x.title : ""} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${i === on ? "opacity-100" : "opacity-0"}`} />)}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-16 sm:p-6"><p className="text-xl font-light sm:text-3xl">{f.title}</p><p className="mt-1 text-sm text-white/65">{f.meta}</p></div>
      </div>
      <ul aria-label="Films" className="md:order-1 md:col-span-4">
        {films.map((x, i) => <li key={x.id}><a href={`#f${i}`} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} className={`flex items-baseline justify-between gap-4 border-t border-white/15 py-4 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 ${i === on ? "text-white" : "text-white/45 hover:text-white/80"}`}><span className="min-w-0 truncate text-lg font-light sm:text-2xl">{x.title}</span>{x.year && <span className="shrink-0 text-sm tabular-nums">{x.year}</span>}</a></li>)}
      </ul>
    </div>
  );
}
