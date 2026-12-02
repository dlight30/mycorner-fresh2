"use client";
import { useState } from "react";
import type { BP, Cat, Item } from "@/lib/business";
import { Buy, Options, Price, Status, imgOf, soldOut, sortItems } from "./shared";

const SPAN = ["md:col-span-7", "md:col-span-5 md:mt-20", "md:col-span-4", "md:col-span-4 md:mt-12", "md:col-span-4 md:mt-4", "md:col-span-5", "md:col-span-7 md:mt-16"];
/** Filterable editorial grid. Client-side only for the filter; the cart and actions are the shared ones. */
export default function AtelierGrid({ items, cats, biz, ordering }: { items: Item[]; cats: Cat[]; biz: BP; ordering: boolean }) {
  const [cat, setCat] = useState("all"); const sorted = sortItems(items);
  const shown = cat === "all" ? sorted : sorted.filter((i) => i.category_id === cat);
  const used = cats.filter((c) => items.some((i) => i.category_id === c.id));
  return (
    <div>
      {used.length > 0 && <div role="group" aria-label="Filter by collection" className="bz-surface sticky top-0 z-30 -mx-5 flex gap-2 overflow-x-auto border-b px-5 py-3 backdrop-blur [scrollbar-width:none] sm:-mx-10 sm:px-10">
        {[{ id: "all", name: "All" }, ...used].map((c) => <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setCat(c.id)} className={`shrink-0 border px-4 py-1.5 text-xs uppercase tracking-[.2em] transition [border-radius:var(--r-sm)] ${cat === c.id ? "bz-accent border-transparent" : "hover:opacity-70"}`}>{c.name}</button>)}
      </div>}
      <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-12 md:gap-x-8 md:gap-y-16">
        {shown.map((i, n) => { const im = imgOf(i); const out = soldOut(i); return (
          <li key={i.id} data-reveal className={`group col-span-2 ${SPAN[n % SPAN.length]}`}>
            <div className="bz-soft relative aspect-[4/5] overflow-hidden [border-radius:var(--r)]">
              {im[0] ? <img src={im[0]} alt={i.name} loading="lazy" className={`absolute inset-0 h-full w-full object-cover transition duration-[900ms] ${im[1] ? "group-hover:opacity-0" : "group-hover:scale-105"}`} /> : <span aria-hidden className="absolute inset-0 grid place-items-center text-6xl opacity-30">{i.name[0]}</span>}
              {im[1] && <img src={im[1]} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-[900ms] group-hover:opacity-100" />}
              {i.featured && <span className="bz-accent absolute left-3 top-3 px-2.5 py-1 text-[10px] uppercase tracking-[.2em] [border-radius:var(--r-sm)]">New in</span>}
              {out && <span className="absolute inset-0 grid place-items-center bg-[color-mix(in_srgb,var(--bg)_72%,transparent)] text-xs uppercase tracking-[.3em]">{i.available ? "Sold out" : "Unavailable"}</span>}
            </div>
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><h3 className="min-w-0 text-lg font-medium leading-snug tracking-tight">{i.name}</h3><Price i={i} cur={biz.currency} className="shrink-0" /></div>
            {i.description && <p className="bz-muted mt-1.5 line-clamp-3 text-sm leading-relaxed">{i.description}</p>}
            <div className="mt-1"><Status i={i} /></div>
            <Options i={i} cur={biz.currency} />
            <div className="mt-4"><Buy i={i} biz={biz} ordering={ordering} label="Enquire to buy" className="bz-btn-line !px-4 !py-2" /></div>
          </li>); })}
      </ul>
      {shown.length === 0 && <p className="bz-muted py-20 text-center">Nothing in this collection yet.</p>}
    </div>
  );
}
