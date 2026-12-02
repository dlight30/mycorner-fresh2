"use client";
import { useEffect } from "react";
/**
 * One small enhancement layer for every template, driven by attributes so the templates themselves stay server-rendered.
 *   data-reveal="up|fade|mask"  reveal when scrolled into view (only hidden if it starts below the fold)
 *   data-parallax="0..1"        image drifts inside its overflow-hidden parent, clamped so edges never show
 *   data-drift="0..1"           hero content eases upward and fades as you scroll away
 * Does nothing at all under prefers-reduced-motion.
 * Performance: the scroll handler measures every element first and only then writes transforms, so the browser lays the page out once per frame
 * instead of once per element. It used to also write a `--p` variable on <html> each frame (nothing read it), which re-styled the whole page on every scroll.
 */
export default function Motion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { (e.target as HTMLElement).dataset.rv = "1"; io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
    document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => { if (el.getBoundingClientRect().top < innerHeight * 0.92) return; el.dataset.rv = "0"; io.observe(el); });
    const par = Array.from(document.querySelectorAll<HTMLElement>("[data-parallax]"));
    const drift = Array.from(document.querySelectorAll<HTMLElement>("[data-drift]"));
    let raf = 0;
    const tick = () => {
      raf = 0; const h = innerHeight, y = scrollY;
      // 1) read everything
      const moves: [HTMLElement, string][] = [];
      for (const el of par) {
        const r = el.parentElement!.getBoundingClientRect(); if (r.bottom < -80 || r.top > h + 80) continue;
        const t = Math.max(-1, Math.min(1, (r.top + r.height / 2 - h / 2) / (h / 2 + r.height / 2)));
        moves.push([el, `translate3d(0, ${-t * r.height * 0.07 * parseFloat(el.dataset.parallax || "1")}px, 0) scale(1.15)`]);
      }
      // 2) then write
      for (const [el, v] of moves) el.style.transform = v;
      if (y < h * 1.5 || drifted) { // hero drift only matters near the top; stop touching it once it has fully faded
        for (const el of drift) { const k = parseFloat(el.dataset.drift || "0.3"); el.style.transform = `translate3d(0, ${-Math.min(y, h * 1.2) * k}px, 0)`; el.style.opacity = String(Math.max(0, 1 - y / (h * 0.7))); }
        drifted = y < h * 1.5;
      }
    };
    let drifted = true;
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(tick); };
    addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll); tick();
    return () => { io.disconnect(); removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return null;
}
