"use client";
import Link from "next/link";
import { createContext, useContext, useEffect, useState } from "react";
import { money, type Item } from "@/lib/business";

export type CartLine = { key: string; itemId: string; name: string; qty: number; unit: number; variants: { id: string; group: string; label: string; delta: number }[]; addons: { id: string; name: string; price: number }[] };
type Ctx = { lines: CartLine[]; ready: boolean; count: number; subtotal: number; username: string; currency: string; businessName: string; open: boolean; setOpen: (o: boolean) => void; add: (l: Omit<CartLine, "key">) => boolean; setQty: (k: string, q: number) => void; remove: (k: string) => void; clear: () => void };
const C = createContext<Ctx | null>(null);
const KEY = "mycorner_cart_v1";
export const useCart = () => { const c = useContext(C); if (!c) throw new Error("CartProvider missing"); return c; };
const read = (): { username: string; lines: CartLine[] } | null => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } };

export function CartProvider({ username, businessName, currency, children }: { username: string; businessName: string; currency: string; children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]); const [ready, setReady] = useState(false); const [open, setOpen] = useState(false);
  useEffect(() => { const s = read(); if (s?.username === username && Array.isArray(s.lines)) setLines(s.lines); setReady(true); }, [username]);
  useEffect(() => {
    if (!ready) return;
    try { if (lines.length) localStorage.setItem(KEY, JSON.stringify({ username, lines })); else if (read()?.username === username) localStorage.removeItem(KEY); } catch {}
  }, [lines, ready, username]);
  const value: Ctx = {
    lines, ready, username, currency, businessName, open, setOpen,
    count: lines.reduce((n, l) => n + l.qty, 0), subtotal: lines.reduce((n, l) => n + l.unit * l.qty, 0),
    add: (l) => {
      const other = read(); // a cart belongs to exactly one business
      if (other && other.username !== username && other.lines.length && !confirm("Your cart has items from another business. Start a new cart here?")) return false;
      const key = [l.itemId, ...l.variants.map((v) => v.id).sort(), "|", ...l.addons.map((a) => a.id).sort()].join(":");
      setLines((cur) => (cur.some((x) => x.key === key) ? cur.map((x) => (x.key === key ? { ...x, qty: Math.min(99, x.qty + l.qty) } : x)) : [...cur, { ...l, key }])); return true;
    },
    setQty: (k, q) => setLines((cur) => (q < 1 ? cur.filter((x) => x.key !== k) : cur.map((x) => (x.key === k ? { ...x, qty: Math.min(99, q) } : x)))),
    remove: (k) => setLines((cur) => cur.filter((x) => x.key !== k)), clear: () => setLines([]),
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function AddToCart({ item, currency }: { item: Item; currency: string }) {
  const { add, setOpen } = useCart();
  const groups = Object.entries(item.business_item_variants.reduce<Record<string, Item["business_item_variants"]>>((a, v) => ((a[v.group_name] ??= []).push(v), a), {}));
  const [pick, setPick] = useState<Record<string, string>>({}); const [extra, setExtra] = useState<string[]>([]); const [msg, setMsg] = useState("");
  const chosen = item.business_item_variants.filter((v) => pick[v.group_name] === v.id);
  const unit = (item.price ?? 0) + chosen.reduce((n, v) => n + v.price_delta, 0) + item.business_item_addons.filter((a) => extra.includes(a.id)).reduce((n, a) => n + a.price, 0);
  function submit() {
    const missing = groups.find(([g]) => !pick[g]); if (missing) return setMsg(`Choose a ${missing[0].toLowerCase()} first.`);
    const ok = add({ itemId: item.id, name: item.name, qty: 1, unit, variants: chosen.map((v) => ({ id: v.id, group: v.group_name, label: v.label, delta: v.price_delta })), addons: item.business_item_addons.filter((a) => extra.includes(a.id)).map((a) => ({ id: a.id, name: a.name, price: a.price })) });
    if (ok) { setMsg(""); setOpen(true); }
  }
  const chip = (on: boolean, dis = false) => `rounded-full border px-3 py-1 text-sm ${on ? "border-ink bg-ink text-white" : "border-steel/25 bg-white"} ${dis ? "line-through opacity-40" : ""}`;
  return (
    <div className="mt-4 space-y-3">
      {groups.map(([g, vs]) => <fieldset key={g}><legend className="mb-1 text-sm text-mist">{g}</legend><div className="flex flex-wrap gap-1.5">{vs.map((v) => <button key={v.id} type="button" disabled={v.stock === 0} aria-pressed={pick[g] === v.id} onClick={() => setPick({ ...pick, [g]: v.id })} className={chip(pick[g] === v.id, v.stock === 0)}>{v.label}{v.price_delta ? ` (${v.price_delta > 0 ? "+" : "-"}${money(Math.abs(v.price_delta), currency)})` : ""}</button>)}</div></fieldset>)}
      {item.business_item_addons.length > 0 && <fieldset><legend className="mb-1 text-sm text-mist">Optional add-ons</legend><div className="flex flex-wrap gap-1.5">{item.business_item_addons.map((a) => <button key={a.id} type="button" aria-pressed={extra.includes(a.id)} onClick={() => setExtra(extra.includes(a.id) ? extra.filter((x) => x !== a.id) : [...extra, a.id])} className={chip(extra.includes(a.id))}>{a.name} {a.price ? `+${money(a.price, currency)}` : ""}</button>)}</div></fieldset>}
      {msg && <p role="alert" className="text-sm text-red-800">{msg}</p>}
      <button type="button" className="btn !px-5 !py-2.5" onClick={submit}>Add to cart · {money(unit, currency)}</button>
    </div>
  );
}

export function CartButton() {
  const { lines, count, subtotal, currency, open, setOpen, setQty, remove, username, businessName, ready } = useCart();
  return (
    <>
      {ready && count > 0 && !open && <button onClick={() => setOpen(true)} className="btn fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-20 shadow-lg sm:left-1/2 sm:right-auto sm:-translate-x-1/2">View cart ({count}) · {money(subtotal, currency)}</button>}
      {open && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-ink/40 sm:items-center" role="dialog" aria-modal="true" aria-label="Your cart" onClick={() => setOpen(false)}>
          <div className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between"><div><h2 className="text-xl font-semibold">Your cart</h2><p className="text-sm text-mist">From {businessName}</p></div><button onClick={() => setOpen(false)} className="rounded-full px-3.5 py-2 text-mist hover:bg-neutral-100" aria-label="Close cart">✕</button></div>
            {lines.length === 0 ? <p className="py-10 text-center text-mist">Your cart is empty.</p> : (
              <ul className="mt-4 divide-y divide-neutral-100">{lines.map((l) => (
                <li key={l.key} className="py-4"><div className="flex justify-between gap-3"><div><p className="font-medium">{l.name}</p><p className="text-sm text-mist">{[...l.variants.map((v) => `${v.group}: ${v.label}`), ...l.addons.map((a) => `+ ${a.name}`)].join(", ")}</p></div><p className="font-medium">{money(l.unit * l.qty, currency)}</p></div>
                  <div className="mt-2 flex items-center gap-3"><div className="flex items-center rounded-full border border-neutral-200"><button aria-label="Decrease quantity" className="px-4 py-2.5" onClick={() => setQty(l.key, l.qty - 1)}>−</button><span className="min-w-6 text-center text-sm" aria-live="polite">{l.qty}</span><button aria-label="Increase quantity" className="px-4 py-2.5" onClick={() => setQty(l.key, l.qty + 1)}>+</button></div><button onClick={() => remove(l.key)} className="px-2 py-2 text-sm text-red-700">Remove</button><span className="text-sm text-mist">{money(l.unit, currency)} each</span></div></li>))}</ul>)}
            {lines.length > 0 && <><div className="mt-2 flex justify-between border-t border-neutral-100 pt-4 font-semibold"><span>Subtotal</span><span>{money(subtotal, currency)}</span></div><p className="mt-1 text-xs text-mist">Prices and availability are confirmed again at checkout.</p></>}
            <div className="mt-5 grid gap-2 sm:grid-cols-2"><button className="btn-ghost" onClick={() => setOpen(false)}>Continue shopping</button>{lines.length > 0 && <Link href={`/${username}/checkout`} className="btn">Checkout</Link>}</div>
          </div>
        </div>)}
    </>
  );
}
