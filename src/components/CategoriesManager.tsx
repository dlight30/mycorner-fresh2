"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Cat } from "@/lib/business";
export default function CategoriesManager({ cats, userId }: { cats: Cat[]; userId: string }) {
  const router = useRouter(); const [name, setName] = useState(""); const [err, setErr] = useState(""); const [edit, setEdit] = useState<Record<string, string>>({});
  const done = (e?: { message: string; code?: string } | null) => { if (e) setErr(e.code === "23505" ? "You already have a category with that name." : e.message); else { setErr(""); router.refresh(); } };
  async function add(e: React.FormEvent) { e.preventDefault(); if (!name.trim()) return setErr("Enter a category name."); done((await createClient().from("business_categories").insert({ user_id: userId, name: name.trim(), sort_order: cats.length ? Math.max(...cats.map((c) => c.sort_order)) + 1 : 0 })).error); setName(""); }
  async function move(i: number, d: number) { const a = cats[i], b = cats[i + d]; if (!b) return; const sb = createClient(); const r = await Promise.all([sb.from("business_categories").update({ sort_order: b.sort_order }).eq("id", a.id), sb.from("business_categories").update({ sort_order: a.sort_order }).eq("id", b.id)]); done(r.find((x) => x.error)?.error); }
  return (
    <div className="space-y-4">
      <form onSubmit={add} className="glass-solid flex gap-3 p-4" noValidate><input className="field" aria-label="New category" placeholder="New category, e.g. Starters" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn">Add</button></form>
      {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
      {cats.length === 0 ? <div className="glass-solid p-8 text-center"><p className="font-medium">No categories yet</p><p className="mt-1 text-sm text-mist">Categories group your items on your public page. They are optional.</p></div> :
        cats.map((c, i) => (<div key={c.id} className="glass-solid flex flex-wrap items-center gap-2 p-3">
          <input className="field max-w-xs" aria-label="Category name" value={edit[c.id] ?? c.name} onChange={(e) => setEdit({ ...edit, [c.id]: e.target.value })} />
          <button className="btn-ghost !px-4 !py-2" disabled={(edit[c.id] ?? c.name).trim() === c.name} onClick={async () => done((await createClient().from("business_categories").update({ name: (edit[c.id] ?? "").trim() }).eq("id", c.id)).error)}>Rename</button>
          <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="rounded-full px-3 py-2 hover:bg-white disabled:opacity-30">↑</button>
          <button aria-label="Move down" disabled={i === cats.length - 1} onClick={() => move(i, 1)} className="rounded-full px-3 py-2 hover:bg-white disabled:opacity-30">↓</button>
          <button className="ml-auto rounded-full px-3 py-2 text-sm text-red-700 hover:bg-white" onClick={async () => confirm(`Delete "${c.name}"? Its items stay in your catalogue without a category.`) && done((await createClient().from("business_categories").delete().eq("id", c.id)).error)}>Delete</button></div>))}
    </div>
  );
}
