"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { publicUrl, type Project } from "@/lib/portfolio";
export default function ProjectList({ projects }: { projects: Project[] }) {
  const router = useRouter(); const [err, setErr] = useState("");
  async function move(i: number, d: number) {
    const a = projects[i], b = projects[i + d]; if (!b) return; const sb = createClient();
    const r = await Promise.all([sb.from("portfolio_projects").update({ sort_order: b.sort_order }).eq("id", a.id), sb.from("portfolio_projects").update({ sort_order: a.sort_order }).eq("id", b.id)]);
    const e = r.find((x) => x.error)?.error; e ? setErr(e.message) : router.refresh();
  }
  async function del(p: Project) {
    if (!confirm(`Delete "${p.title}" and its images? This cannot be undone.`)) return; const sb = createClient();
    if (p.portfolio_media.length) await sb.storage.from("portfolio").remove(p.portfolio_media.map((m) => m.path));
    const { error } = await sb.from("portfolio_projects").delete().eq("id", p.id); error ? setErr(error.message) : router.refresh();
  }
  return (
    <div className="space-y-3">
      {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
      {projects.map((p, i) => { const cov = p.portfolio_media.find((m) => m.is_cover) ?? p.portfolio_media[0]; return (
        <div key={p.id} className="glass-solid flex flex-wrap items-center gap-4 p-4">
          <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-steel/10">{cov && <img loading="lazy" decoding="async" src={publicUrl("portfolio", cov.path)} alt="" className="h-full w-full object-cover" />}</div>
          <div className="min-w-0 flex-1"><p className="truncate font-medium">{p.title}{p.featured && <span className="ml-2 rounded-full bg-steel/10 px-2 py-0.5 text-xs text-steel">Featured</span>}</p><p className="text-sm text-mist">{p.portfolio_media.length} image{p.portfolio_media.length === 1 ? "" : "s"} · {p.portfolio_external_links.length} link{p.portfolio_external_links.length === 1 ? "" : "s"}</p></div>
          <div className="flex items-center gap-1 text-sm">
            <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="rounded-full px-3 py-2 hover:bg-white disabled:opacity-30">↑</button>
            <button aria-label="Move down" disabled={i === projects.length - 1} onClick={() => move(i, 1)} className="rounded-full px-3 py-2 hover:bg-white disabled:opacity-30">↓</button>
            <Link href={`/hq/portfolio/projects/${p.id}`} className="btn-ghost !px-4 !py-2">Edit</Link>
            <button onClick={() => del(p)} className="rounded-full px-3 py-2 text-red-700 hover:bg-white">Delete</button>
          </div>
        </div>); })}
    </div>
  );
}
