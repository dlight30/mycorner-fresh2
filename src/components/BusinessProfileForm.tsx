"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { optimizeImage } from "@/lib/image";
import { BIZ_CATEGORIES, CURRENCIES, bizUrl, normWa, type BP } from "@/lib/business";
import { IMG_TYPES, isHttp } from "@/lib/portfolio";

const SOC = ["instagram", "facebook", "tiktok", "x", "youtube", "website"];
export default function BusinessProfileForm({ initial, isNew, userId }: { initial: BP; isNew: boolean; userId: string }) {
  const router = useRouter();
  const [f, setF] = useState({ ...initial, location: initial.location ?? "", phone: initial.phone ?? "", whatsapp: initial.whatsapp ?? "", contact_email: initial.contact_email ?? "", opening_hours: initial.opening_hours ?? "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function brand(kind: "logo" | "cover", e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.files?.[0]; if (!raw) return; const file = await optimizeImage(raw); // shrink big phone photos before upload
    const key = `${kind}_path` as "logo_path" | "cover_path";
    if (!IMG_TYPES.includes(file.type) || file.size > 3 * 1024 * 1024) return setMsg({ ok: false, t: "Use a JPG, PNG or WebP image under 3 MB." });
    setBusy(true); setMsg(null); const sb = createClient();
    const path = `${userId}/${kind}-${crypto.randomUUID()}.${file.type.split("/")[1].replace("jpeg", "jpg")}`;
    const { error } = await sb.storage.from("business-brand").upload(path, file, { contentType: file.type });
    if (error) { setBusy(false); return setMsg({ ok: false, t: error.message }); }
    if (f[key]) await sb.storage.from("business-brand").remove([f[key]!]);
    if (!isNew) await sb.from("business_profiles").update({ [key]: path }).eq("user_id", userId);
    setF({ ...f, [key]: path }); setBusy(false); setMsg({ ok: true, t: `${kind === "logo" ? "Logo" : "Cover image"} uploaded.` });
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (f.name.trim().length < 2) return setMsg({ ok: false, t: "Enter your business name." });
    if (!BIZ_CATEGORIES.includes(f.category)) return setMsg({ ok: false, t: "Choose a business category." });
    if (!/^\S+@\S+\.\S+$/.test(f.contact_email)) return setMsg({ ok: false, t: "Enter a valid contact email." });
    const wa = normWa(f.whatsapp); if (f.whatsapp && !/^\d{8,15}$/.test(wa)) return setMsg({ ok: false, t: "WhatsApp number must include the country code, e.g. 2348012345678." });
    const bad = SOC.find((s) => f.socials[s] && !isHttp(f.socials[s])); if (bad) return setMsg({ ok: false, t: `The ${bad} link must start with https://` });
    setBusy(true);
    const socials = Object.fromEntries(SOC.filter((s) => f.socials[s]).map((s) => [s, f.socials[s].trim()]));
    const row = { user_id: userId, name: f.name.trim(), category: f.category, description: f.description.trim(), logo_path: f.logo_path, cover_path: f.cover_path, location: f.location.trim() || null, contact_email: f.contact_email.trim(), phone: f.phone.trim() || null, whatsapp: wa || null, socials, opening_hours: f.opening_hours.trim() || null, currency: f.currency, show_contact: f.show_contact ?? true };
    const { error } = await createClient().from("business_profiles").upsert(row, { onConflict: "user_id" });
    setBusy(false);
    if (error) return setMsg({ ok: false, t: error.message });
    if (isNew) { router.push("/hq/business"); router.refresh(); } else { setMsg({ ok: true, t: "Saved." }); router.refresh(); }
  }
  return (
    <form onSubmit={save} className="glass-solid space-y-5 p-6 sm:p-8" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        {(["logo", "cover"] as const).map((k) => (<div key={k} className="space-y-2"><p className="text-sm font-medium capitalize">{k === "logo" ? "Business logo" : "Cover image"}</p>
          <div className={`overflow-hidden rounded-2xl border border-white bg-steel/10 ${k === "logo" ? "h-24 w-24" : "h-24 w-full"}`}>{f[`${k}_path`] && <img loading="lazy" decoding="async" src={bizUrl("business-brand", f[`${k}_path`]!)} alt="" className="h-full w-full object-cover" />}</div>
          <label className="btn-ghost cursor-pointer !py-2">Upload {k}<input type="file" accept={IMG_TYPES.join(",")} className="sr-only" onChange={(e) => brand(k, e)} /></label></div>))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Business name<input className="field mt-1.5" value={f.name} onChange={set("name")} /></label>
        <label className="block text-sm font-medium">Category<select className="field mt-1.5" value={f.category} onChange={set("category")}><option value="">Choose one</option>{BIZ_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="block text-sm font-medium">Location<input className="field mt-1.5" value={f.location} onChange={set("location")} placeholder="Area and city" /></label>
        <label className="block text-sm font-medium">Currency for prices<select className="field mt-1.5" value={f.currency} onChange={set("currency")}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      </div>
      <label className="block text-sm font-medium">Business description<textarea className="field mt-1.5 min-h-24" maxLength={1500} value={f.description} onChange={set("description")} /></label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium">Contact email<input type="email" className="field mt-1.5" value={f.contact_email} onChange={set("contact_email")} /></label>
        <label className="block text-sm font-medium">Phone<input className="field mt-1.5" value={f.phone} onChange={set("phone")} /></label>
        <label className="block text-sm font-medium">WhatsApp number<input className="field mt-1.5" value={f.whatsapp} onChange={set("whatsapp")} placeholder="2348012345678" /></label>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.show_contact ?? true} onChange={(e) => setF({ ...f, show_contact: e.target.checked })} /> Show email and phone on my public page (WhatsApp button uses the number above)</label>
      <label className="block text-sm font-medium">Opening hours (optional)<textarea className="field mt-1.5 min-h-20" maxLength={600} value={f.opening_hours} onChange={set("opening_hours")} placeholder={"Mon to Fri: 9am to 6pm\nSat: 10am to 4pm"} /></label>
      <div><p className="text-sm font-medium">Social links</p><div className="mt-1.5 grid gap-3 sm:grid-cols-2">{SOC.map((s) => <input key={s} className="field" aria-label={s} placeholder={`${s[0].toUpperCase() + s.slice(1)} URL`} value={f.socials[s] ?? ""} onChange={(e) => setF({ ...f, socials: { ...f.socials, [s]: e.target.value } })} />)}</div></div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{msg.t}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving" : isNew ? "Save and continue" : "Save changes"}</button>
    </form>
  );
}
