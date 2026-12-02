"use client";
import { useState } from "react";
import type { BP, Cat, Item } from "@/lib/business";
import { Buy, Options, Price, Status, sortItems } from "./shared";

/** Tabbed price list. Each tab is a category; arrow keys move between tabs. */
export default function GlowMenu({ items, cats, biz, ordering }: { items: Item[]; cats: Cat[]; biz: BP; ordering: boolean }) {
  const s = sortItems(items); const known = new Set(cats.map((c) => c.id));
  const tabs = [...cats.map((c) => ({ id: c.id, name: c.name, list: s.filter((i) => i.category_id === c.id) })), { id: "more", name: cats.length ? "More" : "Services", list: s.filter((i) => !i.category_id || !known.has(i.category_id)) }].filter((t) => t.list.length);
  const [on, setOn] = useState(0); const cur = tabs[Math.min(on, tabs.length - 1)]; if (!cur) return null;
  const key = (e: React.KeyboardEvent) => { if (e.key === "ArrowRight") setOn((on + 1) % tabs.length); if (e.key === "ArrowLeft") setOn((on - 1 + tabs.length) % tabs.length); };
  return (
    <div>
      <div role="tablist" aria-label="Service categories" onKeyDown={key} className="flex flex-wrap justify-center gap-2">
        {tabs.map((t, n) => <button key={t.id} role="tab" id={`gt-${t.id}`} aria-selected={n === on} aria-controls="glow-panel" tabIndex={n === on ? 0 : -1} onClick={() => setOn(n)} className={`rounded-full border px-5 py-2 text-sm font-medium transition ${n === on ? "bz-accent border-transparent" : "bz-surface hover:opacity-80"}`}>{t.name}</button>)}
      </div>
      <ul id="glow-panel" role="tabpanel" aria-labelledby={`gt-${cur.id}`} className="mx-auto mt-10 max-w-3xl space-y-4">
        {cur.list.map((i) => (
          <li key={i.id} className="bz-surface bz-border flex flex-wrap items-center gap-x-6 gap-y-3 p-5 sm:p-6">
            <div className="min-w-0 flex-1 basis-60"><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{i.name}</h3>{i.featured && <span className="bz-tag bz-tag-warm">Favourite</span>}<Status i={i} /></div>{i.description && <p className="bz-muted mt-1.5 text-sm leading-relaxed">{i.description}</p>}<Options i={i} cur={biz.currency} /></div>
            <div className="text-right"><Price i={i} cur={biz.currency} className="block text-lg" /></div>
            <Buy i={i} biz={biz} ordering={ordering} label="Book" className="bz-btn !px-5 !py-2" />
          </li>))}
      </ul>
    </div>
  );
}
