"use client";
import { useState } from "react";
export type Print = { id: string; src: string };
/** A stack of prints that fans out when you point at it, or from the button for touch and keyboard users. Each print still opens in the image viewer. */
export function Pile({ prints, title, g }: { prints: Print[]; title: string; g: string }) {
  const [open, setOpen] = useState(false); const top = prints.slice(0, 4); const mid = (top.length - 1) / 2;
  return (
    <div>
      <div className="relative mx-auto aspect-[4/5] w-full max-w-md" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
        {top.map((p, i) => { const off = i - mid; return <img key={p.id} data-lb={g} tabIndex={0} src={p.src} alt={`${title}, print ${i + 1}`} loading="lazy" className="absolute left-[8%] top-[5%] h-[84%] w-[84%] cursor-zoom-in border-[10px] border-white object-cover shadow-xl transition-transform duration-500 ease-out focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#ffb81c] dark:border-[#2a1d40]" style={{ zIndex: top.length - i, transform: open ? `translate(${off * 30}%, ${Math.abs(off) * 3}%) rotate(${off * 8}deg)` : `rotate(${(i % 2 ? 1 : -1) * (1 + i * 1.2)}deg)` }} />; })}
      </div>
      {top.length > 1 && <button type="button" aria-pressed={open} onClick={() => setOpen(!open)} className="mx-auto mt-6 block rounded-full border-2 border-current px-5 py-2 text-sm font-semibold transition hover:bg-[#ffb81c] hover:text-[#24123e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">{open ? "Stack the prints" : "Fan out the prints"}</button>}
    </div>
  );
}
