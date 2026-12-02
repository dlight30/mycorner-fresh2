"use client";
import { useEffect, useState } from "react";
import { money } from "@/lib/business";
import { METHOD_LABEL, PAY_LABEL, STATUS_LABEL, lineDetail, orderWaText, statusClass, type OrderJson } from "@/lib/orders";
import { waLink } from "@/lib/business";
export default function OrderView({ refId, token }: { refId: string; token?: string }) {
  const [o, setO] = useState<OrderJson | null>(null); const [secret, setSecret] = useState(token ?? ""); const [phone, setPhone] = useState("");
  const [state, setState] = useState<"loading" | "ask" | "ready">(token ? "loading" : "ask"); const [err, setErr] = useState(""); const [paying, setPaying] = useState(false);
  async function load(s: string) {
    setErr(""); setState("loading");
    const r = await fetch("/api/orders/lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref: refId, secret: s }) }).catch(() => null);
    const j = await r?.json().catch(() => ({}));
    if (r?.ok) { setO(j); setSecret(s); setState("ready"); } else { setErr(j?.error ?? "Network error. Try again."); setState("ask"); }
  }
  useEffect(() => { if (token) load(token); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  async function pay() {
    setPaying(true); setErr("");
    const j = await fetch("/api/flutterwave/init", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref: refId, secret }) }).then((r) => r.json()).catch(() => ({}));
    if (j.url) window.location.href = j.url; else { setErr(j.error ?? "Could not start payment."); setPaying(false); }
  }
  if (state === "loading") return <p className="py-20 text-center text-mist">Loading your order…</p>;
  if (state === "ask" || !o) return (
    <form onSubmit={(e) => { e.preventDefault(); load(phone); }} className="mx-auto max-w-md space-y-4 rounded-3xl bg-white p-8 shadow-sm"><h1 className="text-xl font-semibold">Find your order</h1><p className="text-sm text-mist">Order {refId}. Enter the phone number you used at checkout to view it.</p>
      <input className="field" inputMode="tel" aria-label="Phone number" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />{err && <p role="alert" className="text-sm text-red-800">{err}</p>}<button className="btn w-full">View order</button></form>);
  const cur = o.currency; const wa = o.business.whatsapp; const unpaidOnline = o.payment_method === "flutterwave" && ["awaiting_payment", "failed"].includes(o.payment_status) && o.status !== "cancelled";
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="rounded-3xl bg-white p-7 shadow-sm"><p className="text-sm text-mist">Order confirmed from {o.business.name}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{o.ref}</h1><p className="mt-1 text-sm text-mist">Keep this reference. You will need it to check your order.</p>
        <div className="mt-4 flex flex-wrap gap-2"><span className={`rounded-full px-3 py-1 text-sm font-medium ${statusClass(o.status)}`}>{STATUS_LABEL[o.status]}</span><span className={`rounded-full px-3 py-1 text-sm font-medium ${o.payment_status === "paid" ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>{PAY_LABEL[o.payment_status]}</span></div></div>
      <div className="space-y-3 rounded-3xl bg-white p-7 shadow-sm"><h2 className="font-semibold">Summary</h2>
        {o.items.map((l, i) => <div key={i} className="flex justify-between text-sm"><span>{l.qty} × {l.name}{lineDetail(l) && <span className="block text-xs text-mist">{lineDetail(l)}</span>}</span><span>{money(l.line_total, cur)}</span></div>)}
        <div className="space-y-1 border-t border-neutral-100 pt-3 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{money(o.subtotal, cur)}</span></div>{o.fulfilment === "delivery" && <div className="flex justify-between"><span>Delivery fee</span><span>{money(o.delivery_fee, cur)}</span></div>}<div className="flex justify-between pt-1 text-base font-semibold"><span>Total</span><span>{money(o.total, cur)}</span></div></div></div>
      <div className="space-y-2 rounded-3xl bg-white p-7 text-sm shadow-sm"><h2 className="font-semibold">{o.fulfilment === "delivery" ? "Delivery" : "Collection"}</h2>{o.delivery_address && <p>{o.delivery_address}</p>}{o.fulfilment_instructions && <p className="text-mist">{o.fulfilment_instructions}</p>}{o.instructions && <p className="text-mist">Your note: {o.instructions}</p>}
        <h2 className="pt-3 font-semibold">Payment</h2><p>{METHOD_LABEL[o.payment_method]}: {PAY_LABEL[o.payment_status]}</p>
        {o.bank_instructions && <div className="rounded-2xl bg-neutral-50 p-4"><p className="font-medium">Bank transfer details</p><p className="mt-1 whitespace-pre-wrap text-mist">{o.bank_instructions}</p><p className="mt-2 text-xs text-mist">The business confirms your payment manually after checking their account.</p></div>}
        {unpaidOnline && <div className="mt-2 flex flex-wrap gap-2"><button className="btn" onClick={pay} disabled={paying}>{paying ? "Opening payment…" : "Pay online now"}</button></div>}{err && <p role="alert" className="text-red-800">{err}</p>}</div>
      {o.history.length > 0 && <div className="rounded-3xl bg-white p-7 shadow-sm"><h2 className="mb-2 font-semibold">Progress</h2><ol className="space-y-1 text-sm">{o.history.map((h, i) => <li key={i} className="flex justify-between"><span>{STATUS_LABEL[h.status]}</span><time className="text-mist">{new Date(h.at).toLocaleString()}</time></li>)}</ol></div>}
      <div className="flex flex-wrap gap-3">{wa && <a className="btn !bg-emerald-700 hover:!bg-emerald-800" href={waLink(wa, orderWaText(o))} target="_blank" rel="noopener noreferrer">Send order on WhatsApp</a>}<a className="btn-ghost" href={`/${o.business.username}`}>Back to {o.business.name}</a></div>
    </div>
  );
}
