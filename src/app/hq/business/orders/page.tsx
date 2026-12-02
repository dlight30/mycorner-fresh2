import Link from "next/link";
import { redirect } from "next/navigation";
import { money } from "@/lib/business";
import { requireBusinessUser } from "@/lib/business-server";
import { PAY_LABEL, STATUS_LABEL, statusClass } from "@/lib/orders";
export default async function Page({ searchParams }: { searchParams: { q?: string; status?: string; from?: string; to?: string } }) {
  const { sb, user, biz } = await requireBusinessUser();
  if (!biz) redirect("/hq/business/profile");
  const q = (searchParams.q ?? "").replace(/[^\w\s+\-]/g, "").trim();
  let query = sb.from("orders").select("id, ref, status, customer_name, customer_phone, total, currency, payment_status, fulfilment, created_at").eq("business_id", user.id).order("created_at", { ascending: false }).limit(100);
  if (searchParams.status && STATUS_LABEL[searchParams.status]) query = query.eq("status", searchParams.status);
  if (q) query = query.or(`ref.ilike.%${q}%,customer_name.ilike.%${q}%,customer_phone.ilike.%${q}%`);
  if (/^\d{4}-\d{2}-\d{2}$/.test(searchParams.from ?? "")) query = query.gte("created_at", searchParams.from!);
  if (/^\d{4}-\d{2}-\d{2}$/.test(searchParams.to ?? "")) query = query.lt("created_at", new Date(new Date(searchParams.to!).getTime() + 86400000).toISOString());
  const { data: orders } = await query; const filtered = !!(q || searchParams.status || searchParams.from || searchParams.to);
  return (
    <div className="space-y-4"><h1 className="text-2xl font-semibold">Orders</h1>
      <form className="glass-solid grid gap-3 p-4 sm:grid-cols-[1fr_160px_150px_150px_auto]"><input className="field" name="q" defaultValue={q} placeholder="Search reference, name or phone" aria-label="Search" />
        <select className="field" name="status" defaultValue={searchParams.status ?? ""} aria-label="Status"><option value="">All statuses</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input className="field" type="date" name="from" defaultValue={searchParams.from} aria-label="From date" /><input className="field" type="date" name="to" defaultValue={searchParams.to} aria-label="To date" /><button className="btn">Filter</button></form>
      {!orders?.length ? <div className="glass-solid p-8 text-center"><p className="font-medium">{filtered ? "No orders match those filters" : "No orders yet"}</p><p className="mt-1 text-sm text-mist">{filtered ? "Try clearing the filters." : "Orders placed on your public page will appear here. Make sure ordering is switched on in the Ordering tab."}</p></div> :
        orders.map((o) => (<Link key={o.id} href={`/hq/business/orders/${o.id}`} className="glass-solid flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-white">
          <div><p className="font-medium">{o.ref} · {o.customer_name}</p><p className="text-sm text-mist">{new Date(o.created_at).toLocaleString()} · {o.fulfilment === "delivery" ? "Delivery" : "Collection"} · {PAY_LABEL[o.payment_status]}</p></div>
          <div className="flex items-center gap-3"><span className="font-semibold">{money(Number(o.total), o.currency)}</span><span className={`rounded-full px-3 py-1 text-sm font-medium ${statusClass(o.status)}`}>{STATUS_LABEL[o.status]}</span></div></Link>))}</div>
  );
}
