"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { KIND_LABEL, bizUrl, money, type Cat, type Item } from "@/lib/business";
export default function CatalogueList({ items, cats, currency }: { items: Item[]; cats: Cat[]; currency: string }) {
  const router = useRouter(); const [err, setErr] = useState("");
  const done = (e?: { message: string } | null) => (e ? setErr(e.message) : router.refresh());
  async function toggle(i: Item, k: "available" | "featured") { done((await createClient().from("business_items").update({ [k]: !i[k] }).eq("id", i.id)).error); }
  async function move(idx: number, d: number) {
    const a = items[idx], b = items[idx + d]; if (!b) return; const sb = createClient();
    const r = await Promise.all([sb.from("business_items").update({ sort_order: b.sort_order }).eq("id", a.id), sb.from("business_items").update({ sort_order: a.sort_order }).eq("id", b.id)]); done(r.find((x) => x.error)?.error);
  }
  async function del(i: Item) {
    if (!confirm(`Delete "${i.name}" and its images?`)) return; const sb = createClient();
    if (i.business_item_images.length) await sb.storage.from("business").remove(i.business_item_images.map((m) => m.path));
    done((await sb.from("business_items").delete().eq("id", i.id)).error);
  }
  return (
    <div className="space-y-3">{err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
      {items.map((i, idx) => { const img = [...i.business_item_images].sort((a, b) => a.sort_order - b.sort_order)[0]; return (
        <div key={i.id} className="glass-solid flex flex-wrap items-center gap-4 p-4">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-steel/10">{img && <img loading="lazy" decoding="async" src={bizUrl("business", img.path)} alt="" className="h-full w-full object-cover" />}</div>
          <div className="min-w-0 flex-1"><p className="truncate font-medium">{i.name}</p><p className="text-sm text-mist">{KIND_LABEL[i.kind]} · {i.price != null ? money(i.price, currency) : "Contact for price"} · {cats.find((c) => c.id === i.category_id)?.name ?? "No category"}</p></div>
          <div className="flex flex-wrap items-center gap-1 text-sm">
            <button onClick={() => toggle(i, "available")} className={`rounded-full px-3 py-1.5 ${i.available ? "bg-emerald-50 text-emerald-900" : "bg-steel/10 text-mist"}`}>{i.available ? "Available" : "Unavailable"}</button>
            <button onClick={() => toggle(i, "featured")} className={`rounded-full px-3 py-1.5 ${i.featured ? "bg-steel/15 text-steel" : "text-mist hover:bg-white"}`}>{i.featured ? "Featured" : "Feature"}</button>
            <button aria-label="Move up" disabled={idx === 0} onClick={() => move(idx, -1)} className="rounded-full px-3 py-2 hover:bg-white disabled:opacity-30">↑</button>
            <button aria-label="Move down" disabled={idx === items.length - 1} onClick={() => move(idx, 1)} className="rounded-full px-3 py-2 hover:bg-white disabled:opacity-30">↓</button>
            <Link href={`/hq/business/catalogue/${i.id}`} className="btn-ghost !px-4 !py-2">Edit</Link>
            <button onClick={() => del(i)} className="rounded-full px-3 py-2 text-red-700 hover:bg-white">Delete</button>
          </div></div>); })}</div>
  );
}
