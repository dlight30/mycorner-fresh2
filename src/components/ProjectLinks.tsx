"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isHttp, linkKind, type ExtLink } from "@/lib/portfolio";
export default function ProjectLinks({ projectId, initial, userId }: { projectId: string; initial: ExtLink[]; userId: string }) {
  const [links, setLinks] = useState(initial); const [url, setUrl] = useState(""); const [label, setLabel] = useState(""); const [err, setErr] = useState("");
  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!isHttp(url.trim())) return setErr("Enter a full link starting with https://");
    const kind = linkKind(url.trim());
    const { data, error } = await createClient().from("portfolio_external_links").insert({ project_id: projectId, user_id: userId, url: url.trim(), label: label.trim() || kind, kind }).select().single();
    if (error) return setErr(error.message);
    setLinks([...links, data as ExtLink]); setUrl(""); setLabel("");
  }
  async function del(id: string) {
    const { error } = await createClient().from("portfolio_external_links").delete().eq("id", id);
    if (error) return setErr(error.message); setLinks(links.filter((l) => l.id !== id));
  }
  return (
    <section className="glass-solid space-y-4 p-6">
      <div><h2 className="font-semibold">External work</h2><p className="text-sm text-mist">YouTube, Vimeo, GitHub, Behance, Dribbble, Google Drive or any website. These do not use image uploads.</p></div>
      <ul className="space-y-2">{links.map((l) => (<li key={l.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/70 px-4 py-2.5 text-sm"><span className="min-w-0 truncate"><b>{l.label}</b> <span className="text-mist">{l.kind} · {l.url}</span></span><button onClick={() => del(l.id)} className="text-red-700">Remove</button></li>))}</ul>
      <form onSubmit={add} className="grid gap-3 sm:grid-cols-[1fr_180px_auto]" noValidate>
        <input className="field" aria-label="Link URL" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
        <input className="field" aria-label="Label" placeholder="Label (optional)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <button className="btn">Add link</button>
      </form>
      {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
    </section>
  );
}
