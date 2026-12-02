"use client";
import { useEffect, useState } from "react";
/** Slide to compare two images. A real range input sits on top, so the keyboard, touch and screen readers all work. */
export function Compare({ a, b, title }: { a: string; b: string; title: string }) {
  const [v, setV] = useState(50);
  return (
    <div className="relative aspect-[16/10] w-full select-none overflow-hidden bg-black/5">
      <img src={b} alt={`${title}, second version`} loading="lazy" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
      <img src={a} alt={`${title}, first version`} loading="lazy" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }} />
      <span aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgba(0,0,0,.25)]" style={{ left: `${v}%` }}><i className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-sm not-italic text-black shadow-lg">↔</i></span>
      <input type="range" min={0} max={100} value={v} onChange={(e) => setV(Number(e.target.value))} aria-label="Compare the two versions. Move to reveal more of either." className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
      <span aria-hidden className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs text-white">Version 1</span>
      <span aria-hidden className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs text-white">Version 2</span>
    </div>
  );
}
/** The project rail: highlights whichever case study is in view and jumps to any of them. */
export function Rail({ items }: { items: { id: string; title: string }[] }) {
  const [on, setOn] = useState(items[0]?.id ?? ""); const key = items.map((x) => x.id).join(",");
  useEffect(() => {
    const els = key.split(",").map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!els.length || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => { const v = es.filter((e) => e.isIntersecting).sort((x, y) => y.intersectionRatio - x.intersectionRatio)[0]; if (v) setOn(v.target.id); }, { rootMargin: "-25% 0px -55% 0px", threshold: [0, 0.2, 0.5, 1] });
    els.forEach((e) => io.observe(e)); return () => io.disconnect();
  }, [key]);
  return (
    <nav aria-label="Projects"><ul className="flex gap-2 overflow-x-auto pb-1 md:block md:space-y-1 md:overflow-visible">
      {items.map((x) => <li key={x.id} className="shrink-0"><a href={`#${x.id}`} aria-current={on === x.id ? "true" : undefined} className={`block max-w-[14rem] truncate rounded-full px-4 py-2 text-sm transition md:max-w-none md:rounded-xl md:py-2.5 ${on === x.id ? "bg-[#14151a] font-semibold text-white dark:bg-white dark:text-[#14151a]" : "text-[#14151a]/65 hover:bg-black/5 dark:text-white/65 dark:hover:bg-white/10"}`}>{x.title}</a></li>)}
    </ul></nav>
  );
}
