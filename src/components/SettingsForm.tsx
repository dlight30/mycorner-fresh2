"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/profile";
export default function SettingsForm({ p }: { p: Profile }) {
  const router = useRouter();
  const [name, setName] = useState(p.full_name);
  const [category, setCategory] = useState(p.category);
  const [second, setSecond] = useState(p.second_category ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2 || category.trim().length < 2 || (p.second_username && second.trim().length < 2)) return setMsg({ ok: false, t: "Name and category need at least 2 characters." });
    setBusy(true);
    const { error } = await createClient().from("profiles").update({ full_name: name.trim(), category: category.trim(), ...(p.second_username ? { second_category: second.trim() } : {}) }).eq("user_id", p.user_id);
    setBusy(false);
    setMsg(error ? { ok: false, t: error.message } : { ok: true, t: "Changes saved." });
    if (!error) router.refresh();
  }
  // Settings read as a ruled list: the label and its hint on the left, the field on the right. No card around the whole form.
  const row = "grid gap-2 border-t border-ink/10 py-5 lg:grid-cols-[13rem_1fr] lg:items-center lg:gap-10";
  const lab = (t: string, hint?: string) => <span><span className="block text-sm font-medium">{t}</span>{hint && <span className="mt-0.5 block text-xs text-mist">{hint}</span>}</span>;
  return (
    <form onSubmit={save} className="max-w-2xl" noValidate>
      <label className={row}>{lab("Full name", "Shown on your dashboard.")}<input className="field" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className={row}>{lab(p.account_type === "business" ? "Business category" : "Profession", "How you describe what you do.")}<input className="field" value={category} onChange={(e) => setCategory(e.target.value)} /></label>
      {p.second_username && <label className={row}>{lab(p.account_type === "business" ? "Profession (Portfolio)" : "Business category")}<input className="field" value={second} onChange={(e) => setSecond(e.target.value)} /></label>}
      <label className={row}>{lab(p.account_type === "business" ? "Business address" : "Portfolio address", "Can’t be changed here.")}<input className="field opacity-60" value={`@${p.username}`} disabled /></label>
      {p.second_username && <label className={row}>{lab(p.account_type === "business" ? "Portfolio address" : "Business address")}<input className="field opacity-60" value={`@${p.second_username}`} disabled /></label>}
      <div className="flex flex-wrap items-center gap-4 border-t border-ink/10 pt-6">
        <button className="btn" disabled={busy}>{busy ? "Saving" : "Save changes"}</button>
        {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-2.5 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{msg.t}</p>}
      </div>
    </form>
  );
}
