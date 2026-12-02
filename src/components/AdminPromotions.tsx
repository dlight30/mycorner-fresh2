"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { naira } from "@/lib/plans";
type PlanOpt = { id: string; name: string; price_monthly_kobo: number | null; price_annual_kobo: number | null };
const clean = (m: string) => m.replace(/^PROMO:\s*/, "");
export function PromotionForm({ plans }: { plans: PlanOpt[] }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [f, setF] = useState({ name: "", description: "", plan_id: plans[0]?.id ?? "", interval: "annual", price: "", starts: "", ends: "" }); const set = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });
  const plan = plans.find((p) => p.id === f.plan_id); const reg = plan ? (f.interval === "monthly" ? plan.price_monthly_kobo : plan.price_annual_kobo) : null;
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    const price = Math.round(Number(f.price) * 100); const ends = new Date(f.ends); const starts = f.starts ? new Date(f.starts) : new Date();
    if (f.name.trim().length < 2) return setMsg({ ok: false, t: "Give the offer a name." });
    if (!(price > 0)) return setMsg({ ok: false, t: "Enter the promotional price in naira." });
    if (reg && price >= reg) return setMsg({ ok: false, t: `The promotional price must be lower than the regular ${naira(reg)}.` });
    if (isNaN(ends.getTime()) || ends <= starts) return setMsg({ ok: false, t: "Choose an end date and time after the start." });
    setBusy(true);
    const { error } = await createClient().from("promotions").insert({ name: f.name.trim(), description: f.description.trim() || null, plan_id: f.plan_id, billing_interval: f.interval, promo_price_kobo: price, starts_at: starts.toISOString(), ends_at: ends.toISOString() });
    setBusy(false); if (error) return setMsg({ ok: false, t: clean(error.message) });
    setMsg({ ok: true, t: "Promotion created." }); setF({ ...f, name: "", description: "", price: "", ends: "" }); router.refresh();
  }
  return (
    <form onSubmit={submit} className="glass-solid space-y-4 p-6" noValidate>
      <h2 className="font-semibold">New promotion</h2>
      <p className="text-sm text-mist">Regular plan prices are never changed. A promotion cannot be edited once created, only ended. Times are in your device&apos;s time zone and shown to visitors in Nigerian time.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium sm:col-span-2">Name<input className="field mt-1.5" value={f.name} maxLength={80} onChange={(e) => set("name", e.target.value)} placeholder="Launch offer" /></label>
        <label className="block text-sm font-medium sm:col-span-2">Short description (optional)<input className="field mt-1.5" value={f.description} maxLength={200} onChange={(e) => set("description", e.target.value)} /></label>
        <label className="block text-sm font-medium">Plan<select className="field mt-1.5" value={f.plan_id} onChange={(e) => set("plan_id", e.target.value)}>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="block text-sm font-medium">Billing period<select className="field mt-1.5" value={f.interval} onChange={(e) => set("interval", e.target.value)}><option value="monthly">Monthly</option><option value="annual">Yearly</option></select></label>
        <label className="block text-sm font-medium">Promotional price (₦){reg ? <span className="font-normal text-mist"> · regular {naira(reg)}</span> : null}<input className="field mt-1.5" inputMode="decimal" value={f.price} onChange={(e) => set("price", e.target.value.replace(/[^0-9.]/g, ""))} /></label>
        <div className="hidden sm:block" />
        <label className="block text-sm font-medium">Starts (blank = now)<input className="field mt-1.5" type="datetime-local" value={f.starts} onChange={(e) => set("starts", e.target.value)} /></label>
        <label className="block text-sm font-medium">Ends<input className="field mt-1.5" type="datetime-local" value={f.ends} onChange={(e) => set("ends", e.target.value)} /></label>
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{msg.t}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving" : "Create promotion"}</button>
    </form>);
}
export function EndPromotion({ id }: { id: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function end() { if (!confirm("End this promotion now? Prices return to normal immediately.")) return; setBusy(true); const { error } = await createClient().from("promotions").update({ active: false }).eq("id", id); setBusy(false); error ? setErr(clean(error.message)) : router.refresh(); }
  return (<div><button className="btn-ghost !px-4 !py-2" onClick={end} disabled={busy}>End now</button>{err && <p role="alert" className="mt-1 text-sm text-red-800">{err}</p>}</div>);
}
