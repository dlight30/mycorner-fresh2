"use client";
import { useEffect, useState } from "react";
type View = { i: number; list: { src: string; alt: string }[] };
/** Click-to-enlarge for any <img data-lb="group">. One listener for the whole page; images in the same group step with the arrow keys or the buttons, Escape closes. */
export default function Lightbox() {
  const [v, setV] = useState<View | null>(null);
  useEffect(() => {
    const open = (el: HTMLImageElement) => {
      const g = el.dataset.lb ?? ""; const all = Array.from(document.querySelectorAll<HTMLImageElement>("img[data-lb]")).filter((x) => x.dataset.lb === g);
      setV({ i: Math.max(0, all.indexOf(el)), list: all.map((x) => ({ src: x.currentSrc || x.src, alt: x.alt })) });
    };
    const click = (e: MouseEvent) => { const t = (e.target as HTMLElement | null)?.closest<HTMLImageElement>("img[data-lb]"); if (t) open(t); };
    const key = (e: KeyboardEvent) => { const t = e.target as HTMLElement | null; if ((e.key === "Enter" || e.key === " ") && t?.matches("img[data-lb]")) { e.preventDefault(); open(t as HTMLImageElement); } };
    document.addEventListener("click", click); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("click", click); document.removeEventListener("keydown", key); };
  }, []);
  const n = v?.list.length ?? 0; const live = v !== null;
  useEffect(() => {
    if (!live) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setV(null); else if (e.key === "ArrowRight") setV((s) => s && { ...s, i: (s.i + 1) % n }); else if (e.key === "ArrowLeft") setV((s) => s && { ...s, i: (s.i + n - 1) % n }); };
    addEventListener("keydown", k); const o = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", k); document.body.style.overflow = o; };
  }, [live, n]);
  if (!v) return null; const cur = v.list[v.i]; const btn = "absolute top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-4 py-3 text-lg text-white backdrop-blur transition hover:bg-white/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";
  return (
    <div role="dialog" aria-modal="true" aria-label="Image viewer" className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4 sm:p-10" onClick={() => setV(null)}>
      <img src={cur.src} alt={cur.alt} className="max-h-full max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
      <button autoFocus aria-label="Close image viewer" onClick={() => setV(null)} className="absolute right-4 top-4 rounded-full bg-white/15 px-4 py-2 text-sm text-white backdrop-blur transition hover:bg-white/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">Close</button>
      {n > 1 && <>
        <button aria-label="Previous image" onClick={(e) => { e.stopPropagation(); setV({ ...v, i: (v.i + n - 1) % n }); }} className={`${btn} left-3`}>‹</button>
        <button aria-label="Next image" onClick={(e) => { e.stopPropagation(); setV({ ...v, i: (v.i + 1) % n }); }} className={`${btn} right-3`}>›</button>
        <p aria-live="polite" className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm tabular-nums text-white/70">{v.i + 1} of {n}</p>
      </>}
    </div>
  );
}
