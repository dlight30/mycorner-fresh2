"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { optimizeImage } from "@/lib/image";
import { sendFile } from "@/lib/upload";
import { bizUrl, type Img } from "@/lib/business";
import { IMG_TYPES, MAX_BYTES } from "@/lib/portfolio";
type Staged = { file: File; url: string; progress: number; error?: string };
export default function ItemImages({ itemId, initial, perItem }: { itemId: string; initial: Img[]; perItem: number }) {
  const [imgs, setImgs] = useState(initial); const [staged, setStaged] = useState<Staged[]>([]); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const remaining = perItem - imgs.length;
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    setErr(""); const list: Staged[] = []; const input = e.target;
    // Shrink first (all files in parallel), then check the 4 MB limit against what will actually be uploaded.
    const files = await Promise.all(Array.from(input.files ?? []).map(optimizeImage)); input.value = "";
    for (const file of files) {
      if (!IMG_TYPES.includes(file.type)) { setErr("Only JPG, PNG or WebP images are allowed."); continue; }
      if (file.size > MAX_BYTES) { setErr(`${file.name} is over 4 MB.`); continue; }
      if (staged.length + list.length >= remaining) { setErr(`Your plan allows ${perItem} images per item.`); break; }
      list.push({ file, url: URL.createObjectURL(file), progress: 0 });
    }
    setStaged((cur) => [...cur, ...list]);
  }
  async function uploadAll() {
    setBusy(true); setErr(""); const left: Staged[] = [];
    for (const s of staged) {
      try { const j = await sendFile("/api/business/upload", s.file, { itemId }, (n) => setStaged((c) => c.map((x) => (x === s ? { ...x, progress: n } : x)))); setImgs((c) => [...c, j.image as Img]); URL.revokeObjectURL(s.url); }
      catch (e) { left.push({ ...s, error: (e as Error).message }); }
    }
    setStaged(left); setBusy(false);
  }
  async function remove(m: Img) {
    const sb = createClient(); const { error } = await sb.storage.from("business").remove([m.path]); if (error) return setErr(error.message);
    const { error: e2 } = await sb.from("business_item_images").delete().eq("id", m.id); if (e2) return setErr(e2.message); setImgs((c) => c.filter((x) => x.id !== m.id));
  }
  return (
    <section className="glass-solid space-y-4 p-6">
      <div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold">Images</h2><p className="text-sm text-mist">{imgs.length} of {perItem} for this item. The first image is the cover.</p></div>
      {imgs.length === 0 && staged.length === 0 && <p className="text-sm text-mist">No images yet.</p>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {imgs.map((m, i) => <li key={m.id} className="overflow-hidden rounded-2xl border border-white bg-white/70"><img loading="lazy" decoding="async" src={bizUrl("business", m.path)} alt="" className="aspect-square w-full object-cover" /><div className="flex justify-between p-2 text-xs"><span className="text-mist">{i === 0 ? "Cover" : ""}</span><button onClick={() => remove(m)} className="-m-1 px-2 py-2 text-red-700">Delete</button></div></li>)}
        {staged.map((s, i) => <li key={i} className="overflow-hidden rounded-2xl border border-dashed border-steel/40 bg-white/60"><img loading="lazy" decoding="async" src={s.url} alt="" className="aspect-square w-full object-cover" /><div className="space-y-1 p-2 text-xs">{busy ? <div className="h-1.5 rounded-full bg-steel/15"><div className="h-full rounded-full bg-steel" style={{ width: `${s.progress}%` }} /></div> : <button className="-m-1 px-2 py-2 text-red-700" onClick={() => setStaged(staged.filter((x) => x !== s))}>Remove</button>}{s.error && <p className="-m-1 px-2 py-2 text-red-700">{s.error}</p>}</div></li>)}
      </ul>
      {remaining <= 0 && <p className="rounded-2xl bg-steel/10 px-4 py-3 text-sm">This item has all {perItem} images your plan allows. Delete one to replace it, or <a href="/hq/billing" className="font-medium underline">upgrade</a> for more.</p>}
      {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
      <div className="flex flex-wrap gap-3"><label className={`btn-ghost cursor-pointer ${remaining <= 0 || busy ? "pointer-events-none opacity-50" : ""}`}>Choose images<input type="file" multiple accept={IMG_TYPES.join(",")} className="sr-only" onChange={pick} /></label>{staged.length > 0 && <button className="btn" onClick={uploadAll} disabled={busy}>{busy ? "Uploading" : `Upload ${staged.length}`}</button>}</div>
    </section>
  );
}
