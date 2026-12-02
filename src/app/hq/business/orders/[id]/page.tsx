import Link from "next/link";
import { notFound } from "next/navigation";
import OrderActions from "@/components/OrderActions";
import { money, waLink } from "@/lib/business";
import { requireBusinessUser } from "@/lib/business-server";
import { METHOD_LABEL, PAY_LABEL, STATUS_LABEL, customerWa, lineDetail, statusClass, type OrderLine } from "@/lib/orders";
export default async function Page({ params }: { params: { id: string } }) {
  const { sb, user } = await requireBusinessUser();
  const { data: o } = await sb.from("orders").select("*").eq("id", params.id).eq("business_id", user.id).maybeSingle();
  if (!o) notFound();
  const [{ data: items }, { data: history }] = await Promise.all([sb.from("order_items").select("*").eq("order_id", o.id), sb.from("order_status_history").select("*").eq("order_id", o.id).order("created_at")]);
  const cur = o.currency as string; const wa = customerWa(o.customer_phone, cur);
  const waHref = wa.length >= 8 ? waLink(wa, `Hello ${o.customer_name}, this is about your order ${o.ref}.`) : null;
  return (
    <div className="space-y-5"><Link href="/hq/business/orders" className="text-sm text-mist underline">All orders</Link>
      <section className="glass p-7"><div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold">{o.ref}</h1><p className="text-sm text-mist">{new Date(o.created_at).toLocaleString()}</p></div><div className="flex gap-2"><span className={`rounded-full px-3 py-1 text-sm font-medium ${statusClass(o.status)}`}>{STATUS_LABEL[o.status]}</span><span className={`rounded-full px-3 py-1 text-sm font-medium ${o.payment_status === "paid" ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>{PAY_LABEL[o.payment_status]}</span></div></div>
        <div className="mt-5"><OrderActions orderId={o.id} status={o.status} fulfilment={o.fulfilment} method={o.payment_method} payStatus={o.payment_status} waHref={waHref} /></div></section>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="glass-solid p-6"><h2 className="font-semibold">Customer</h2><p className="mt-2 text-sm">{o.customer_name}</p><p className="text-sm text-mist">{o.customer_phone}{o.customer_email ? ` · ${o.customer_email}` : ""}</p>
          <h2 className="mt-4 font-semibold">{o.fulfilment === "delivery" ? "Delivery" : "Collection"}</h2>{o.delivery_address && <p className="mt-1 text-sm">{o.delivery_address}</p>}{o.instructions && <p className="mt-1 text-sm text-mist">Note: {o.instructions}</p>}
          <h2 className="mt-4 font-semibold">Payment</h2><p className="mt-1 text-sm">{METHOD_LABEL[o.payment_method]}</p></section>
        <section className="glass-solid p-6"><h2 className="font-semibold">Items</h2><div className="mt-2 space-y-2">{(items ?? []).map((i) => <div key={i.id} className="flex justify-between text-sm"><span>{i.quantity} × {i.name}{lineDetail({ ...(i as unknown as OrderLine), qty: i.quantity }) && <span className="block text-xs text-mist">{lineDetail({ ...(i as unknown as OrderLine), qty: i.quantity })}</span>}</span><span>{money(Number(i.line_total), cur)}</span></div>)}</div>
          <div className="mt-3 space-y-1 border-t border-white/70 pt-3 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{money(Number(o.subtotal), cur)}</span></div>{o.fulfilment === "delivery" && <div className="flex justify-between"><span>Delivery fee</span><span>{money(Number(o.delivery_fee), cur)}</span></div>}<div className="flex justify-between font-semibold"><span>Total</span><span>{money(Number(o.total), cur)}</span></div></div></section>
      </div>
      <section className="glass-solid p-6"><h2 className="font-semibold">Status history</h2><ol className="mt-2 space-y-1 text-sm">{(history ?? []).map((h) => <li key={h.id} className="flex justify-between gap-3"><span>{h.from_status ? `${STATUS_LABEL[h.from_status]} → ` : ""}{STATUS_LABEL[h.to_status]}{h.note ? <span className="text-mist"> · {h.note}</span> : ""}</span><time className="text-mist">{new Date(h.created_at).toLocaleString()}</time></li>)}</ol></section>
    </div>
  );
}
