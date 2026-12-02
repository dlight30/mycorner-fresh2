"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { optimizeImage } from "@/lib/image";
import { CATEGORIES, IMG_TYPES, SOCIALS, defaultTemplate, isHttp, publicUrl, type PP } from "@/lib/portfolio";

/** Declared at module level on purpose: a component defined inside PortfolioProfileForm gets a new identity on every render, so React would unmount and
 *  remount the input on each keystroke, dropping focus and closing the mobile keyboard. */
const L = ({ l, children }: { l: string; children: React.ReactNode }) => <label className="block text-sm font-medium">{l}<div className="mt-1.5">{children}</div></label>;

export default function PortfolioProfileForm({ initial, isNew, userId }: { initial: PP; isNew: boolean; userId: string }) {
  const router = useRouter();
  const [f, setF] = useState({ ...initial, location: initial.location ?? "", phone: initial.phone ?? "", website: initial.website ?? "", contact_email: initial.contact_email ?? "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => { const v = e.target.value; setF((p) => ({ ...p, [k]: v })); };

  async function avatar(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.files?.[0]; if (!raw) return;
    const file = await optimizeImage(raw); // shrink big phone photos before upload
    if (!IMG_TYPES.includes(file.type) || file.size > 2 * 1024 * 1024) return setMsg({ ok: false, t: "Profile image must be a JPG, PNG or WebP under 2 MB." });
    setBusy(true); setMsg(null);
    const sb = createClient();
    const path = `${userId}/${crypto.randomUUID()}.${file.type.split("/")[1].replace("jpeg", "jpg")}`;
    const { error } = await sb.storage.from("portfolio-avatars").upload(path, file, { contentType: file.type });
    if (error) { setBusy(false); return setMsg({ ok: false, t: error.message }); }
    if (f.avatar_path) await sb.storage.from("portfolio-avatars").remove([f.avatar_path]);
    if (!isNew) await sb.from("portfolio_profiles").update({ avatar_path: path }).eq("user_id", userId);
    setF((p) => ({ ...p, avatar_path: path })); setBusy(false); setMsg({ ok: true, t: "Profile image uploaded." });
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (f.display_name.trim().length < 2 || f.title.trim().length < 2) return setMsg({ ok: false, t: "Add a display name and a professional title." });
    if (!f.category) return setMsg({ ok: false, t: "Choose a profession." });
    if (!/^\S+@\S+\.\S+$/.test(f.contact_email)) return setMsg({ ok: false, t: "Enter a valid contact email." });
    if (f.website && !isHttp(f.website)) return setMsg({ ok: false, t: "Website must start with http:// or https://." });
    const bad = SOCIALS.find((s) => f.socials[s] && !isHttp(f.socials[s]));
    if (bad) return setMsg({ ok: false, t: `The ${bad} link must be a full URL starting with https://.` });
    setBusy(true);
    const socials = Object.fromEntries(SOCIALS.filter((s) => f.socials[s]).map((s) => [s, f.socials[s].trim()]));
    const row = { user_id: userId, display_name: f.display_name.trim(), title: f.title.trim(), bio: f.bio.trim(), category: f.category, location: f.location.trim() || null, avatar_path: f.avatar_path, contact_email: f.contact_email.trim(), phone: f.phone.trim() || null, website: f.website.trim() || null, socials, show_contact: f.show_contact ?? true };
    const { error } = await createClient().from("portfolio_profiles").upsert(row, { onConflict: "user_id" });
    setBusy(false);
    if (error) return setMsg({ ok: false, t: error.message });
    if (isNew) { router.push("/hq/portfolio"); router.refresh(); } else { setMsg({ ok: true, t: "Saved." }); router.refresh(); }
  }
  return (
    <form onSubmit={save} className="glass-solid space-y-5 p-6 sm:p-8" noValidate>
      <div className="flex items-center gap-4">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-white bg-steel/15">{f.avatar_path && <img loading="lazy" decoding="async" src={publicUrl("portfolio-avatars", f.avatar_path)} alt="Profile" className="h-full w-full object-cover" />}</div>
        <label className="btn-ghost cursor-pointer">Upload profile image<input type="file" accept={IMG_TYPES.join(",")} className="sr-only" onChange={avatar} /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <L l="Portfolio display name"><input className="field" value={f.display_name} onChange={set("display_name")} /></L>
        <L l="Professional title"><input className="field" value={f.title} onChange={set("title")} placeholder="e.g. Documentary photographer" /></L>
        <L l="Profession"><select className="field" value={f.category} onChange={set("category")}><option value="">Choose one</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></L>
        <L l="Location (optional)"><input className="field" value={f.location} onChange={set("location")} /></L>
      </div>
      <L l="Short biography"><textarea className="field min-h-28" maxLength={1000} value={f.bio} onChange={set("bio")} /></L>
      <div className="grid gap-4 sm:grid-cols-2">
        <L l="Contact email"><input className="field" type="email" value={f.contact_email} onChange={set("contact_email")} /></L>
        <L l="Phone (optional)"><input className="field" value={f.phone} onChange={set("phone")} /></L>
        <L l="Website (optional)"><input className="field" value={f.website} onChange={set("website")} placeholder="https://" /></L>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.show_contact ?? true} onChange={(e) => { const c = e.target.checked; setF((p) => ({ ...p, show_contact: c })); }} /> Show my email and phone on my public page (enquiries always work)</label>
      <div><p className="text-sm font-medium">Social links</p><div className="mt-1.5 grid gap-3 sm:grid-cols-2">{SOCIALS.map((s) => <input key={s} className="field" aria-label={s} placeholder={`${s[0].toUpperCase() + s.slice(1)} URL`} value={f.socials[s] ?? ""} onChange={(e) => { const v = e.target.value; setF((p) => ({ ...p, socials: { ...p.socials, [s]: v } })); }} />)}</div></div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{msg.t}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving" : isNew ? "Save and continue" : "Save changes"}</button>
    </form>
  );
}
