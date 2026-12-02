"use client";
import { useRef, useState, useEffect, type ReactNode } from "react";
export type Slide = { id: string; src: string };
/** A swipeable image carousel (CSS scroll-snap) with a counter, dots and arrow buttons. Images open in the image viewer. */
export function Carousel({ slides, title, g }: { slides: Slide[]; title: string; g: string }) {
  const ref = useRef<HTMLDivElement>(null); const [i, setI] = useState(0); const n = slides.length;
  const go = (k: number) => { const el = ref.current; if (el) el.scrollTo({ left: k * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  const arrow = "absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-black/55 px-3 py-2 text-white transition hover:bg-black/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-0 sm:block";
  return (
    <div className="relative overflow-hidden rounded-2xl bg-black/5">
      <div ref={ref} role="group" aria-label={`${title} images`} onScroll={(e) => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))); }} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {slides.map((s, k) => <img key={s.id} data-lb={g} tabIndex={0} src={s.src} alt={`${title}, image ${k + 1} of ${n}`} loading="lazy" className="aspect-[4/5] w-full shrink-0 cursor-zoom-in snap-center object-cover" />)}
      </div>
      {n > 1 && <>
        <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs tabular-nums text-white">{i + 1}/{n}</span>
        <button type="button" aria-label="Previous image" disabled={i === 0} onClick={() => go(i - 1)} className={`${arrow} left-2`}>‹</button>
        <button type="button" aria-label="Next image" disabled={i === n - 1} onClick={() => go(i + 1)} className={`${arrow} right-2`}>›</button>
        <div aria-hidden className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">{slides.map((s, k) => <i key={s.id} className={`h-1.5 rounded-full transition-all ${k === i ? "w-4 bg-white" : "w-1.5 bg-white/55"}`} />)}</div>
      </>}
    </div>
  );
}
/** Filter chips for the feed. The posts stay server-rendered; each one carries data-cat and is hidden or shown here. */
export function Filter({ cats, children }: { cats: string[]; children: ReactNode }) {
  const [c, setC] = useState("All"); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.querySelectorAll<HTMLElement>("[data-cat]").forEach((el) => { el.hidden = c !== "All" && el.dataset.cat !== c; }); }, [c]);
  return (
    <div>
      {cats.length > 1 && <div role="group" aria-label="Filter posts" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">{["All", ...cats].map((x) => <button key={x} type="button" aria-pressed={c === x} onClick={() => setC(x)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00a389] ${c === x ? "bg-[#0c1a2b] text-white dark:bg-[#e6eef4] dark:text-[#08121c]" : "bg-white text-[#0c1a2b]/70 hover:bg-white/60 dark:bg-white/10 dark:text-white/70 dark:hover:bg-white/15"}`}>{x}</button>)}</div>}
      <div ref={ref} className="mt-4 space-y-6">{children}</div>
    </div>
  );
}
