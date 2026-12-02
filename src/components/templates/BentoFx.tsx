"use client";
import { useEffect } from "react";
/** Cursor spotlight for [data-spot] tiles. One listener, no state; it only sets two CSS variables. Touch devices never fire it. */
export default function BentoFx() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Pointer events can fire far faster than the screen refreshes; measure and write at most once per frame, using the latest position.
    let raf = 0, last: PointerEvent | null = null;
    const frame = () => { raf = 0; const e = last; if (!e) return; const t = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-spot]"); if (!t) return; const r = t.getBoundingClientRect(); t.style.setProperty("--mx", `${e.clientX - r.left}px`); t.style.setProperty("--my", `${e.clientY - r.top}px`); };
    const move = (e: PointerEvent) => { last = e; if (!raf) raf = requestAnimationFrame(frame); };
    addEventListener("pointermove", move, { passive: true }); return () => removeEventListener("pointermove", move); if (raf) cancelAnimationFrame(raf);
  }, []);
  return null;
}
