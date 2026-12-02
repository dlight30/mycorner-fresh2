"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { optimizeImage } from "@/lib/image";
import { IMG_TYPES, MAX_BYTES, publicUrl, type Media } from "@/lib/portfolio";

type Staged = { file: File; url: string; progress: number; error?: string };
function send(file: File, projectId: string, onP: (n: number) => void): Promise<Media> {
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest(); x.open("POST", "/api/portfolio/upload");
    x.upload.onprogress = (e) => e.lengthComputable && onP(Math.round((e.loaded / e.total) * 100));
    x.onload = () => { let j: Record<string, any> = {}; try { j = JSON.parse(x.responseText); } catch {} x.status < 300 ? res(j.media) : rej(new Error(j.error || "Upload failed.")); };
    x.onerror = () => rej(new Error("Network error. Try again."));
    const fd = new FormData(); fd.append("file", file); fd.append("projectId", projectId); x.send(fd);
  });
}
export default function ProjectMedia({ projectId, initial, used: u0, limit }: { projectId: string; initial: Media[]; used: number; limit: number }) {
  const [media, setMedia] = useState(initial); const [used, setUsed] = useState(u0);
  const [staged, setStaged] = useState<Staged[]>([]); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const remaining = limit - used;
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    setErr(""); const list: Staged[] = []; const input = e.target;
    // Shrink first (all files in parallel), then check the 4 MB limit against what will actually be uploaded.
    const files = await Promise.all(Array.from(input.files ?? []).map(optimizeImage)); input.value = "";
    for (const file of files) {
      if (!IMG_TYPES.includes(file.type)) { setErr("Only JPG, PNG or WebP images are allowed."); continue; }
      if (file.size > MAX_BYTES) { setErr(`${file.name} is over 4 MB.`); continue; }
      if (staged.length + list.length >= remaining) { setErr(`Only ${Math.max(remaining, 0)} upload${remaining === 1 ? "" : "s"} left on the Free plan. Remove a file or delete an existing image.`); break; }
      list.push({ file, url: URL.createObjectURL(file), progress: 0 });
    }
    setStaged((cur) => [...cur, ...list]);
  }
  async function uploadAll() {
    setBusy(true); setErr("");
    const left: Staged[] = [];
    for (const s of staged) {
      try {
        const m = await send(s.file, projectId, (n) => setStaged((cur) => cur.map((c) => (c === s ? { ...c, progress: n } : c))));
        setMedia((cur) => [...cur, m]); setUsed((n) => n + 1); URL.revokeObjectURL(s.url);
      } catch (e) { left.push({ ...s, error: (e as Error).message }); }
    }
    setStaged(left); setBusy(false);
  }
  async function remove(m: Media) {
    const sb = createClient(); setErr("");
    const { error } = await sb.storage.from("portfolio").remove([m.path]);
    if (error) return setErr(error.message);
    const { error: e2 } = await sb.from("portfolio_media").delete().eq("id", m.id);
    if (e2) return setErr(e2.message);
    setMedia((c) => c.filter((x) => x.id !== m.id)); setUsed((n) => n - 1);
  }
  async function cover(m: Media) {
    const sb = createClient();
    await sb.from("portfolio_media").update({ is_cover: false }).eq("project_id", projectId);
    await sb.from("portfolio_media").update({ is_cover: true }).eq("id", m.id);
    setMedia((c) => c.map((x) => ({ ...x, is_cover: x.id === m.id })));
  }
  return (
    <section className="glass-solid space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Images</h2><p className="text-sm text-mist">{used} of {limit} uploads used · {Math.max(remaining, 0)} left</p></div>
      {remaining <= 0 && <p className="rounded-2xl bg-steel/10 px-4 py-3 text-sm">You have reached the Free plan limit of {limit} uploaded images. Delete an image to free a slot, or <a href="/hq/billing" className="font-medium underline">upgrade</a> for more. Links to YouTube, GitHub and other sites are unlimited.</p>}
      {media.length === 0 && staged.length === 0 && <p className="text-sm text-mist">No images yet. Upload from your device, or add links below if your work is online.</p>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {media.map((m) => (<li key={m.id} className="overflow-hidden rounded-2xl border border-white bg-white/70"><img loading="lazy" decoding="async" src={publicUrl("portfolio", m.path)} alt="" className="aspect-[4/3] w-full object-cover" /><div className="flex justify-between gap-1 p-2 text-xs"><button onClick={() => cover(m)} className="-m-1 px-2 py-2 font-medium text-steel disabled:text-mist" disabled={m.is_cover}>{m.is_cover ? "Cover" : "Make cover"}</button><button onClick={() => remove(m)} className="-m-1 px-2 py-2 text-red-700">Delete</button></div></li>))}
        {staged.map((s, i) => (<li key={i} className="overflow-hidden rounded-2xl border border-dashed border-steel/40 bg-white/60"><img loading="lazy" decoding="async" src={s.url} alt="" className="aspect-[4/3] w-full object-cover" /><div className="space-y-1 p-2 text-xs">{busy ? <div className="h-1.5 rounded-full bg-steel/15"><div className="h-full rounded-full bg-steel" style={{ width: `${s.progress}%` }} /></div> : <button className="-m-1 px-2 py-2 text-red-700" onClick={() => setStaged(staged.filter((x) => x !== s))}>Remove</button>}{s.error && <p className="-m-1 px-2 py-2 text-red-700">{s.error}</p>}</div></li>))}
      </ul>
      {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
      <div className="flex flex-wrap gap-3">
        <label className={`btn-ghost cursor-pointer ${remaining <= 0 || busy ? "pointer-events-none opacity-50" : ""}`}>Choose images<input type="file" multiple accept={IMG_TYPES.join(",")} className="sr-only" onChange={pick} /></label>
        {staged.length > 0 && <button className="btn" onClick={uploadAll} disabled={busy}>{busy ? "Uploading" : `Upload ${staged.length} image${staged.length > 1 ? "s" : ""}`}</button>}
      </div>
    </section>
  );
}
