"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { FEATURES, type Plan } from "@/lib/plans";
export function AdminPlanEditor({ plan }: { plan: Plan }) {
  const router = useRouter(); const paid = !!plan.price_monthly_kobo;
  const [f, setF] = useState({ name: plan.name, monthly: String((plan.price_monthly_kobo ?? 0) / 100), annual: String((plan.price_annual_kobo ?? 0) / 100), image_limit: String(plan.image_limit), item_limit: String(plan.item_limit), images_per_item: String(plan.images_per_item), bps: String(plan.transaction_fee_bps), active: plan.active, features: plan.features });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  async function save() {
    const n = (v: string) => Math.floor(Number(v)); const nums = [f.image_limit, f.item_limit, f.images_per_item, f.bps].map(n);
    if (nums.some((x) => !Number.isFinite(x) || x < 0) || nums[3] > 10000) return setMsg({ ok: false, t: "Limits must be whole numbers 0 or more; commission is in basis points (100 = 1%), max 10000." });
    if (paid && (!(Number(f.monthly) > 0) || !(Number(f.annual) > 0))) return setMsg({ ok: false, t: "Paid plans need a monthly and annual price in Naira." });
    setBusy(true);
    const { error } = await createClient().from("subscription_plans").update({ name: f.name.trim(), ...(paid ? { price_monthly_kobo: Math.round(Number(f.monthly) * 100), price_annual_kobo: Math.round(Number(f.annual) * 100) } : {}), image_limit: nums[0], item_limit: nums[1], images_per_item: nums[2], transaction_fee_bps: nums[3], active: f.active, features: f.features }).eq("id", plan.id);
    setBusy(false); setMsg(error ? { ok: false, t: error.message } : { ok: true, t: "Saved. Changes apply to everyone on this plan immediately." }); if (!error) router.refresh();
  }
  const num = (k: keyof typeof f, label: string) => <label className="block text-sm font-medium">{label}<input className="field mt-1.5" inputMode="decimal" value={String(f[k])} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <section className="glass-solid space-y-4 p-6"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{plan.name} <span className="text-sm font-normal text-mist">({plan.id})</span></h2><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Active</label></div>
      <div className="grid gap-3 sm:grid-cols-3">{paid && <>{num("monthly", "Monthly price (₦)")}{num("annual", "Annual price (₦)")}</>}{num("image_limit", "Image limit (portfolio)")}{num("item_limit", "Item limit (business)")}{num("images_per_item", "Images per item")}{num("bps", "Commission (basis points)")}</div>
      <div><p className="text-sm font-medium">Features</p><div className="mt-2 grid gap-1.5 sm:grid-cols-2">{Object.entries(FEATURES).map(([k, v]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.features[k] === true} onChange={(e) => setF({ ...f, features: { ...f.features, [k]: e.target.checked } })} />{v.label}{!v.live && <span className="text-xs text-mist">(not built yet)</span>}</label>)}</div></div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{msg.t}</p>}
      <button className="btn" onClick={save} disabled={busy}>{busy ? "Saving" : "Save plan"}</button></section>
  );
}
export function AdminDomainRemove({ id }: { id: string }) {
  const router = useRouter();
  return <button className="text-red-700" onClick={async () => { if (!confirm("Remove this domain connection?")) return; await createClient().from("custom_domains").delete().eq("id", id); router.refresh(); }}>Remove</button>;
}
