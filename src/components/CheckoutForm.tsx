"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CartProvider, useCart } from "./CartUI";
import { money, type OrderSettings } from "@/lib/business";
import { METHOD_LABEL, lineDetail } from "@/lib/orders";

type Quote = { lines: { name: string; qty: number; unit_price: number; line_total: number; variants: { group: string; label: string; delta: number }[]; addons: { name: string; price: number }[] }[]; subtotal: number; delivery_fee: number; total: number };
function Inner({ settings, online }: { settings: OrderSettings; online: boolean }) {
  const router = useRouter(); const cart = useCart(); const key = useRef(crypto.randomUUID());
  const methods = (["cash", "transfer", "flutterwave"] as const).filter((m) => (m === "cash" ? settings.allow_cash : m === "transfer" ? settings.allow_transfer : online));
  const [ful, setFul] = useState<"delivery" | "collection">(settings.collection_enabled ? "collection" : "delivery");
  const [method, setMethod] = useState<string>(methods[0]);
  const [c, setC] = useState({ name: "", phone: "", email: "", address: "", instructions: "" });
  const isOnline = method === "flutterwave";
  const [quote, setQuote] = useState<Quote | null>(null); const [qErr, setQErr] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const payload = () => ({ username: cart.username, customer: c, fulfilment: ful, method, lines: cart.lines.map((l) => ({ item_id: l.itemId, qty: l.qty, variant_ids: l.variants.map((v) => v.id), addon_ids: l.addons.map((a) => a.id) })) });
  useEffect(() => {
    if (!cart.ready || !cart.lines.length) return; let live = true; setQErr("");
    fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload(), quote: true, customer: {} }) })
      .then(async (r) => ({ ok: r.ok, j: await r.json() })).then(({ ok, j }) => { if (!live) return; if (ok) setQuote(j); else { setQuote(null); setQErr(j.error); } }).catch(() => live && setQErr("Could not check your cart. Check your connection."));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.ready, cart.lines, ful]);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (busy) return; setErr("");
    if (c.name.trim().length < 2) return setErr("Enter your full name."); if (c.phone.replace(/\D/g, "").length < 7) return setErr("Enter a valid phone number.");
    if (ful === "delivery" && c.address.trim().length < 5) return setErr("Enter your delivery address."); if (isOnline && !/^\S+@\S+\.\S+$/.test(c.email)) return setErr("Enter your email address to pay online.");
    setBusy(true);
    const r = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload(), key: key.current }) }).catch(() => null);
    const j = await r?.json().catch(() => ({}));
    if (!r || !r.ok) { setBusy(false); return setErr(j?.error ?? "Network error. Your order was not placed; please try again."); }
    cart.clear();
    if (method === "flutterwave" && j.token) {
      const p = await fetch("/api/flutterwave/init", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref: j.ref, secret: j.token }) }).then((x) => x.json()).catch(() => ({}));
      if (p.url) { window.location.href = p.url; return; }
    }
    router.push(`/order/${j.ref}${j.token ? `?t=${j.token}` : ""}`);
  }
  if (!cart.ready) return <p className="py-20 text-center text-mist">Loading your cart…</p>;
  if (!cart.lines.length) return (<div className="rounded-3xl bg-white p-10 text-center shadow-sm"><h1 className="text-xl font-semibold">Your cart is empty</h1><p className="mt-2 text-mist">Add something from {cart.businessName} to check out.</p><Link href={`/${cart.username}`} className="btn mt-5">Back to the shop</Link></div>);
  const fee = ful === "delivery" ? settings.delivery_fee : 0; const row = "flex justify-between text-sm";
  const opt = (on: boolean) => `flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-sm ${on ? "border-ink bg-neutral-50" : "border-neutral-200"}`;
  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_380px]" noValidate>
      <div className="space-y-6">
        <section className="space-y-3 rounded-3xl bg-white p-6 shadow-sm"><h2 className="font-semibold">Your details</h2>
          <input className="field" aria-label="Full name" placeholder="Full name" autoComplete="name" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
          <input className="field" aria-label="Phone number" inputMode="tel" placeholder="Phone number" autoComplete="tel" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} />
          <input className="field" type="email" aria-label="Email (optional)" placeholder={isOnline ? "Email address" : "Email address (optional)"} autoComplete="email" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} /></section>
        <section className="space-y-3 rounded-3xl bg-white p-6 shadow-sm"><h2 className="font-semibold">Delivery or collection</h2>
          {settings.collection_enabled && <label className={opt(ful === "collection")}><input type="radio" name="ful" checked={ful === "collection"} onChange={() => setFul("collection")} />Collection{settings.collection_instructions && <span className="text-mist"> · {settings.collection_instructions}</span>}</label>}
          {settings.delivery_enabled && <label className={opt(ful === "delivery")}><input type="radio" name="ful" checked={ful === "delivery"} onChange={() => setFul("delivery")} />Delivery · {settings.delivery_fee ? money(settings.delivery_fee, cart.currency) : "Free"}{settings.delivery_instructions && <span className="text-mist"> · {settings.delivery_instructions}</span>}</label>}
          {ful === "delivery" && <textarea className="field min-h-20" aria-label="Delivery address" placeholder="Delivery address" value={c.address} onChange={(e) => setC({ ...c, address: e.target.value })} />}
          <textarea className="field min-h-16" aria-label="Order instructions (optional)" placeholder="Order instructions (optional)" maxLength={500} value={c.instructions} onChange={(e) => setC({ ...c, instructions: e.target.value })} /></section>
        <section className="space-y-3 rounded-3xl bg-white p-6 shadow-sm"><h2 className="font-semibold">Payment</h2>
          {methods.map((m) => <label key={m} className={opt(method === m)}><input type="radio" name="pay" checked={method === m} onChange={() => setMethod(m)} />{METHOD_LABEL[m]}</label>)}
          {method === "flutterwave" && <p className="text-sm text-mist">You will choose how to pay (card, bank transfer, USSD and more) on Flutterwave’s secure page after you place the order.</p>}
          {method === "transfer" && <p className="text-sm text-mist">Bank details are shown after you place the order. The business confirms your payment manually.</p>}
          {method === "cash" && <p className="text-sm text-mist">You pay when you receive or collect your order.</p>}</section>
      </div>
      <aside className="h-fit space-y-3 rounded-3xl bg-white p-6 shadow-sm lg:sticky lg:top-6"><h2 className="font-semibold">Order summary</h2><p className="text-sm text-mist">{cart.businessName}</p>
        {qErr && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{qErr} <Link className="underline" href={`/${cart.username}`}>Back to the shop</Link></p>}
        {quote ? <>{quote.lines.map((l, i) => <div key={i} className={row}><span>{l.qty} × {l.name}{lineDetail(l) && <span className="block text-xs text-mist">{lineDetail(l)}</span>}</span><span>{money(l.line_total, cart.currency)}</span></div>)}
          <div className="space-y-1 border-t border-neutral-100 pt-3"><div className={row}><span>Subtotal</span><span>{money(quote.subtotal, cart.currency)}</span></div>{ful === "delivery" && <div className={row}><span>Delivery fee</span><span>{money(fee, cart.currency)}</span></div>}<div className="flex justify-between pt-1 font-semibold"><span>Total</span><span>{money(quote.total, cart.currency)}</span></div></div></> : !qErr && <p className="text-sm text-mist">Checking prices…</p>}
        {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
        <button className="btn w-full" disabled={busy || !quote}>{busy ? "Placing order…" : isOnline ? "Place order and pay" : "Place order"}</button>
        <Link href={`/${cart.username}`} className="block text-center text-sm text-mist underline">Continue shopping</Link></aside>
    </form>
  );
}
export default function CheckoutForm(p: { username: string; businessName: string; currency: string; settings: OrderSettings; online: boolean }) {
  return <CartProvider username={p.username} businessName={p.businessName} currency={p.currency}><Inner settings={p.settings} online={p.online} /></CartProvider>;
}
