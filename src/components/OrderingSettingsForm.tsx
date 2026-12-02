"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { OrderSettings } from "@/lib/business";
export default function OrderingSettingsForm({ initial, userId, currency, onlineMode, hasSubaccount, can }: { initial: OrderSettings; userId: string; currency: string; onlineMode: "off" | "test" | "live"; hasSubaccount: boolean; can: { cart_checkout: boolean; delivery_options: boolean; online_payments: boolean } }) {
  const router = useRouter(); const [f, setF] = useState({ ...initial, delivery_instructions: initial.delivery_instructions ?? "", collection_instructions: initial.collection_instructions ?? "", bank_instructions: initial.bank_instructions ?? "", fee: String(initial.delivery_fee ?? 0) });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  const cb = (k: keyof OrderSettings, label: string, disabled = false) => <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={disabled} checked={!!f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />{label}</label>;
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(null); const fee = Number(f.fee || 0);
    if (!Number.isFinite(fee) || fee < 0) return setMsg({ ok: false, t: "Delivery fee must be 0 or more." });
    if (f.orders_enabled && !(f.delivery_enabled || f.collection_enabled)) return setMsg({ ok: false, t: "Turn on delivery or collection before accepting orders." });
    if (f.orders_enabled && !(f.allow_cash || f.allow_transfer || f.allow_online)) return setMsg({ ok: false, t: "Turn on at least one payment method." });
    if (f.allow_transfer && !f.bank_instructions.trim()) return setMsg({ ok: false, t: "Add your bank transfer instructions." });
    setBusy(true);
    const { error } = await createClient().from("business_delivery_settings").upsert({ user_id: userId, orders_enabled: f.orders_enabled && can.cart_checkout, delivery_enabled: f.delivery_enabled && can.delivery_options, collection_enabled: f.collection_enabled, delivery_fee: fee, delivery_instructions: f.delivery_instructions.trim() || null, collection_instructions: f.collection_instructions.trim() || null, allow_cash: f.allow_cash, allow_transfer: f.allow_transfer, bank_instructions: f.bank_instructions.trim() || null, allow_online: f.allow_online && onlineMode !== "off" && can.online_payments, track_stock: f.track_stock ?? true }, { onConflict: "user_id" });
    setBusy(false); setMsg(error ? { ok: false, t: error.message } : { ok: true, t: "Saved." }); if (!error) router.refresh();
  }
  return (
    <form onSubmit={save} className="space-y-5" noValidate>
      <section className="glass-solid space-y-3 p-6"><h2 className="font-semibold">Online ordering</h2>{!can.cart_checkout && <p role="status" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Cart and checkout are part of Business Pro. Until you upgrade, the buttons on your page are WhatsApp enquiries and are <b>not saved as orders</b>. <a href="/hq/billing" className="font-medium underline">See plans</a></p>}{cb("orders_enabled", "Accept orders on my public page", !can.cart_checkout)}<p className="text-sm text-mist">When off, visitors only see the WhatsApp enquiry buttons.</p></section>
      <section className="glass-solid space-y-3 p-6"><h2 className="font-semibold">Delivery and collection</h2>{cb("delivery_enabled", can.delivery_options ? "Delivery available" : "Delivery available (Business Growth)", !can.delivery_options)}
        <label className="block text-sm font-medium">Delivery fee ({currency})<input inputMode="decimal" className="field mt-1.5 max-w-xs" value={f.fee} onChange={(e) => setF({ ...f, fee: e.target.value })} /></label>
        <textarea className="field min-h-16" aria-label="Delivery instructions" placeholder="Delivery instructions (areas covered, timing)" value={f.delivery_instructions} onChange={(e) => setF({ ...f, delivery_instructions: e.target.value })} />
        {cb("collection_enabled", "Collection available")}<textarea className="field min-h-16" aria-label="Collection instructions" placeholder="Collection instructions (address, hours)" value={f.collection_instructions} onChange={(e) => setF({ ...f, collection_instructions: e.target.value })} /></section>
      <section className="glass-solid space-y-3 p-6"><h2 className="font-semibold">Payment methods</h2>{cb("allow_cash", "Pay on delivery or collection (you mark it paid when you receive the cash)")}{cb("allow_transfer", "Bank transfer (you confirm payment manually)")}
        {f.allow_transfer && <textarea className="field min-h-20" aria-label="Bank transfer instructions" placeholder={"Bank, account name, account number"} value={f.bank_instructions} onChange={(e) => setF({ ...f, bank_instructions: e.target.value })} />}
        {cb("allow_online", "Online payment (card, bank transfer, USSD and more)", onlineMode === "off" || currency !== "NGN" || !can.online_payments || (onlineMode === "live" && !hasSubaccount))}
        <p className="rounded-2xl bg-steel/10 px-4 py-3 text-sm">{currency !== "NGN" ? "Online payment currently supports NGN only." : onlineMode === "off" ? "Online payment is not available yet: the platform has no Flutterwave keys configured." : onlineMode === "test" ? "Flutterwave is in test mode. Customers can complete test payments only; no real money moves. In live mode, online payment needs a payout account (a Flutterwave subaccount) for your business." : hasSubaccount ? "Live payments are enabled for your payout account." : "Add your payout account above to accept online payments."}</p></section>
      <section className="glass-solid space-y-2 p-6"><h2 className="font-semibold">Stock</h2>{cb("track_stock", "Track stock and deduct it when orders are placed (restored if an order is cancelled)")}<p className="text-sm text-mist">Items and options with an empty stock field are never limited.</p></section>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{msg.t}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving" : "Save settings"}</button>
    </form>
  );
}
