"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Addon, Kind, Variant } from "@/lib/business";
export default function ItemOptions({ itemId, userId, kind, variants: v0, addons: a0, locked = false }: { itemId: string; userId: string; kind: Kind; variants: Variant[]; addons: Addon[]; locked?: boolean }) {
  const [vs, setVs] = useState(v0); const [as, setAs] = useState(a0); const [err, setErr] = useState("");
  const [v, setV] = useState({ g: "", l: "", d: "", s: "" }); const [a, setA] = useState({ n: "", p: "" });
  if (kind === "service") return <section className="glass-solid p-6"><h2 className="font-semibold">Options</h2><p className="mt-1 text-sm text-mist">Services use the description, price note and enquiry method above. Variations and add-ons are for products and menu items.</p></section>;
  if (locked) return <section className="glass-solid p-6"><h2 className="font-semibold">Variations and add-ons</h2><p className="mt-1 text-sm text-mist">Sizes, colours, portions and add-ons are part of Business Pro. <a href="/hq/billing" className="font-medium underline">See plans</a></p></section>;
  async function addV(e: React.FormEvent) {
    e.preventDefault(); setErr(""); const d = v.d.trim() === "" ? 0 : Number(v.d);
    if (!v.g.trim() || !v.l.trim()) return setErr("Add a group (e.g. Size) and a label (e.g. Large)."); if (!Number.isFinite(d)) return setErr("Price change must be a number.");
    const stock = v.s.trim() === "" ? null : Math.floor(Number(v.s)); if (stock !== null && (!Number.isFinite(stock) || stock < 0)) return setErr("Stock must be 0 or more.");
    const { data, error } = await createClient().from("business_item_variants").insert({ item_id: itemId, user_id: userId, group_name: v.g.trim(), label: v.l.trim(), price_delta: d, stock, sort_order: vs.length }).select().single();
    if (error) return setErr(error.message); setVs([...vs, data as Variant]); setV({ ...v, l: "", d: "", s: "" });
  }
  async function addA(e: React.FormEvent) {
    e.preventDefault(); setErr(""); const p = a.p.trim() === "" ? 0 : Number(a.p);
    if (!a.n.trim()) return setErr("Name the add-on."); if (!Number.isFinite(p) || p < 0) return setErr("Add-on price must be 0 or more.");
    const { data, error } = await createClient().from("business_item_addons").insert({ item_id: itemId, user_id: userId, name: a.n.trim(), price: p, sort_order: as.length }).select().single();
    if (error) return setErr(error.message); setAs([...as, data as Addon]); setA({ n: "", p: "" });
  }
  async function del(table: "business_item_variants" | "business_item_addons", id: string) {
    const { error } = await createClient().from(table).delete().eq("id", id); if (error) return setErr(error.message);
    table === "business_item_variants" ? setVs(vs.filter((x) => x.id !== id)) : setAs(as.filter((x) => x.id !== id));
  }
  const row = "flex items-center justify-between rounded-2xl bg-white/70 px-4 py-2.5 text-sm";
  return (
    <section className="glass-solid space-y-6 p-6">
      <div><h2 className="font-semibold">{kind === "food" ? "Portions and choices" : "Sizes, colours and variations"}</h2><ul className="mt-3 space-y-2">{vs.map((x) => <li key={x.id} className={row}><span><b>{x.group_name}:</b> {x.label} <span className="text-mist">{x.price_delta ? `(${x.price_delta > 0 ? "+" : ""}${x.price_delta})` : ""}{x.stock != null ? ` · stock ${x.stock}` : ""}</span></span><button onClick={() => del("business_item_variants", x.id)} className="text-red-700">Remove</button></li>)}</ul>
        <form onSubmit={addV} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_110px_110px_auto]" noValidate><input list="groups" className="field" aria-label="Group" placeholder="Group, e.g. Size" value={v.g} onChange={(e) => setV({ ...v, g: e.target.value })} /><datalist id="groups"><option value="Size" /><option value="Colour" /><option value="Portion" /><option value="Flavour" /></datalist><input className="field" aria-label="Label" placeholder="Label, e.g. Large" value={v.l} onChange={(e) => setV({ ...v, l: e.target.value })} /><input inputMode="decimal" className="field" aria-label="Price change" placeholder="Price +/-" value={v.d} onChange={(e) => setV({ ...v, d: e.target.value })} /><input inputMode="numeric" className="field" aria-label="Stock" placeholder="Stock" value={v.s} onChange={(e) => setV({ ...v, s: e.target.value })} /><button className="btn">Add</button></form></div>
      <div><h2 className="font-semibold">{kind === "food" ? "Extras" : "Optional add-ons"}</h2><ul className="mt-3 space-y-2">{as.map((x) => <li key={x.id} className={row}><span>{x.name} <span className="text-mist">+{x.price}</span></span><button onClick={() => del("business_item_addons", x.id)} className="text-red-700">Remove</button></li>)}</ul>
        <form onSubmit={addA} className="mt-3 grid gap-3 sm:grid-cols-[1fr_130px_auto]" noValidate><input className="field" aria-label="Add-on name" placeholder="Name" value={a.n} onChange={(e) => setA({ ...a, n: e.target.value })} /><input inputMode="decimal" className="field" aria-label="Add-on price" placeholder="Price" value={a.p} onChange={(e) => setA({ ...a, p: e.target.value })} /><button className="btn">Add</button></form></div>
      {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
    </section>
  );
}
