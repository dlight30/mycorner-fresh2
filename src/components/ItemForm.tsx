"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { KIND_LABEL, defaultKind, type Cat, type Item, type Kind } from "@/lib/business";

export default function ItemForm({ item, userId, bizCategory, cats, limit }: { item?: Item; userId: string; bizCategory: string; cats: Cat[]; limit: number }) {
  const router = useRouter();
  const [f, setF] = useState({ kind: (item?.kind ?? defaultKind(bizCategory)) as Kind, name: item?.name ?? "", description: item?.description ?? "", price: item?.price?.toString() ?? "", unit_note: item?.unit_note ?? "", stock: item?.stock?.toString() ?? "", category_id: item?.category_id ?? "", contact_mode: item?.contact_mode ?? "whatsapp", available: item?.available ?? true, featured: item?.featured ?? false });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const svc = f.kind === "service";
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (f.name.trim().length < 2) return setMsg({ ok: false, t: "Give the item a name." });
    const price = f.price.trim() === "" ? null : Number(f.price);
    if (price !== null && (!Number.isFinite(price) || price < 0)) return setMsg({ ok: false, t: "Enter a valid price." });
    if (!svc && price === null) return setMsg({ ok: false, t: "Add a price." });
    const stock = f.kind === "product" && f.stock.trim() !== "" ? Math.floor(Number(f.stock)) : null;
    if (stock !== null && (!Number.isFinite(stock) || stock < 0)) return setMsg({ ok: false, t: "Stock must be 0 or more." });
    setBusy(true); const sb = createClient();
    const row = { kind: f.kind, name: f.name.trim(), description: f.description.trim(), price, unit_note: f.unit_note.trim() || null, stock, category_id: f.category_id || null, contact_mode: svc ? f.contact_mode : "whatsapp", available: f.available, featured: f.featured };
    if (item) {
      const { error } = await sb.from("business_items").update(row).eq("id", item.id); setBusy(false);
      setMsg(error ? { ok: false, t: error.message } : { ok: true, t: "Saved." }); if (!error) router.refresh();
    } else {
      const { data: last } = await sb.from("business_items").select("sort_order").eq("user_id", userId).order("sort_order", { ascending: false }).limit(1);
      const { data, error } = await sb.from("business_items").insert({ ...row, user_id: userId, sort_order: (last?.[0]?.sort_order ?? -1) + 1 }).select("id").single();
      if (error) { setBusy(false); return setMsg({ ok: false, t: error.message.includes("ITEM_LIMIT_REACHED") ? `You have reached your plan limit of ${limit} items. Delete an item or upgrade to add more.` : error.message }); }
      router.push(`/hq/business/catalogue/${data.id}`); router.refresh();
    }
  }
  return (
    <form onSubmit={save} className="glass-solid space-y-4 p-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Type<select className="field mt-1.5" value={f.kind} onChange={set("kind")}>{(Object.keys(KIND_LABEL) as Kind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></label>
        <label className="block text-sm font-medium">Category<select className="field mt-1.5" value={f.category_id} onChange={set("category_id")}><option value="">No category</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      </div>
      <label className="block text-sm font-medium">Name<input className="field mt-1.5" value={f.name} onChange={set("name")} /></label>
      <label className="block text-sm font-medium">Description<textarea className="field mt-1.5 min-h-24" maxLength={2000} value={f.description} onChange={set("description")} /></label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium">{svc ? "Price (optional)" : "Price"}<input inputMode="decimal" className="field mt-1.5" value={f.price} onChange={set("price")} placeholder={svc ? "Leave empty for contact for price" : "0.00"} /></label>
        <label className="block text-sm font-medium">{f.kind === "food" ? "Portion or serving" : svc ? "Price note" : "Short note"}<input className="field mt-1.5" value={f.unit_note} onChange={set("unit_note")} placeholder={f.kind === "food" ? "e.g. Serves 2" : svc ? "e.g. per hour" : "e.g. per pair"} /></label>
        {f.kind === "product" && <label className="block text-sm font-medium">Stock quantity<input inputMode="numeric" className="field mt-1.5" value={f.stock} onChange={set("stock")} placeholder="Empty = not tracked" /></label>}
        {svc && <label className="block text-sm font-medium">Enquiry or booking by<select className="field mt-1.5" value={f.contact_mode} onChange={set("contact_mode")}><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="phone">Phone call</option></select></label>}
      </div>
      <div className="flex flex-wrap gap-5 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={f.available} onChange={(e) => setF({ ...f, available: e.target.checked })} /> Available</label><label className="flex items-center gap-2"><input type="checkbox" checked={f.featured} onChange={(e) => setF({ ...f, featured: e.target.checked })} /> Featured</label></div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{msg.t}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving" : item ? "Save item" : "Create item and add images"}</button>
    </form>
  );
}
