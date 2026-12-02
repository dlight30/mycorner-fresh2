"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Project } from "@/lib/portfolio";

export default function ProjectForm({ project, userId, defaultCategory }: { project?: Project; userId: string; defaultCategory: string }) {
  const router = useRouter();
  const [f, setF] = useState({ title: project?.title ?? "", description: project?.description ?? "", category: project?.category ?? defaultCategory, role: project?.role ?? "", project_date: project?.project_date ?? "", tags: (project?.tags ?? []).join(", "), featured: project?.featured ?? false });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (f.title.trim().length < 2) return setMsg({ ok: false, t: "Give the project a title." });
    setBusy(true);
    const sb = createClient();
    const row = { title: f.title.trim(), description: f.description.trim(), category: f.category.trim() || null, role: f.role.trim() || null, project_date: f.project_date || null, tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 12), featured: f.featured };
    if (project) {
      const { error } = await sb.from("portfolio_projects").update(row).eq("id", project.id);
      setBusy(false); setMsg(error ? { ok: false, t: error.message } : { ok: true, t: "Saved." }); if (!error) router.refresh();
    } else {
      const { data: last } = await sb.from("portfolio_projects").select("sort_order").eq("user_id", userId).order("sort_order", { ascending: false }).limit(1);
      const { data, error } = await sb.from("portfolio_projects").insert({ ...row, user_id: userId, sort_order: (last?.[0]?.sort_order ?? -1) + 1 }).select("id").single();
      if (error) { setBusy(false); return setMsg({ ok: false, t: error.message }); }
      router.push(`/hq/portfolio/projects/${data.id}`); router.refresh();
    }
  }
  return (
    <form onSubmit={save} className="glass-solid space-y-4 p-6" noValidate>
      <label className="block text-sm font-medium">Project title<input className="field mt-1.5" value={f.title} onChange={set("title")} /></label>
      <label className="block text-sm font-medium">Description<textarea className="field mt-1.5 min-h-28" maxLength={3000} value={f.description} onChange={set("description")} /></label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium">Category<input className="field mt-1.5" value={f.category} onChange={set("category")} /></label>
        <label className="block text-sm font-medium">Your role<input className="field mt-1.5" value={f.role} onChange={set("role")} /></label>
        <label className="block text-sm font-medium">Date (optional)<input type="date" className="field mt-1.5" value={f.project_date} onChange={set("project_date")} /></label>
      </div>
      <label className="block text-sm font-medium">Technologies or skills (comma separated)<input className="field mt-1.5" value={f.tags} onChange={set("tags")} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.featured} onChange={(e) => setF({ ...f, featured: e.target.checked })} /> Feature this project at the top</label>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{msg.t}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving" : project ? "Save project" : "Create project and add work"}</button>
    </form>
  );
}
