"use client";
import { useEffect, useRef } from "react";
/** A thin reading-progress line along the top of the page. One scroll listener, one transform write per frame. */
export function Progress({ low }: { low?: boolean }) {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const frame = () => { raf = 0; const el = r.current; if (!el) return; const h = document.documentElement; const max = h.scrollHeight - h.clientHeight; el.style.transform = `scaleX(${max > 0 ? Math.min(1, h.scrollTop / max) : 0})`; };
    const on = () => { if (!raf) raf = requestAnimationFrame(frame); };
    on(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return <div aria-hidden className={`pointer-events-none fixed inset-x-0 z-40 h-[3px] ${low ? "top-8" : "top-0"}`}><div ref={r} className="h-full origin-left bg-[#1f3fd8] dark:bg-[#8ea2ff]" style={{ transform: "scaleX(0)" }} /></div>;
}
