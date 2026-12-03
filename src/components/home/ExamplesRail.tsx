"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** A horizontally scrolling row of example pages: native scroll and snap (swipe on phones), with previous / next buttons from `sm` up. */
export default function ExamplesRail({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null); const [can, setCan] = useState({ prev: false, next: true });
  const update = useCallback(() => { const el = ref.current; if (!el) return; setCan({ prev: el.scrollLeft > 4, next: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 }); }, []);
  useEffect(() => { update(); const el = ref.current; if (!el) return; const ro = new ResizeObserver(update); ro.observe(el); return () => ro.disconnect(); }, [update]);
  function go(dir: 1 | -1) { const el = ref.current; if (!el) return; const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.8), behavior: calm ? "auto" : "smooth" }); }
  const arrow = "btn-ghost !h-10 !w-10 !p-0 disabled:pointer-events-none disabled:opacity-35";
  return (
    <div className="relative">
      <div className="mb-3 hidden justify-end gap-2 sm:flex">
        <button type="button" className={arrow} onClick={() => go(-1)} disabled={!can.prev} aria-label={`Previous ${label}`}><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg></button>
        <button type="button" className={arrow} onClick={() => go(1)} disabled={!can.next} aria-label={`Next ${label}`}><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg></button>
      </div>
      <ul ref={ref} onScroll={update} aria-label={label} tabIndex={0} className="home-rail -mx-5 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:gap-5 [&::-webkit-scrollbar]:hidden">{children}</ul>
    </div>
  );
}
