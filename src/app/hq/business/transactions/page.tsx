import { redirect } from "next/navigation";
import { requireBusinessUser } from "@/lib/business-server";
import { naira } from "@/lib/plans";
export default async function Page() {
  const { sb, user, biz } = await requireBusinessUser();
  if (!biz) redirect("/hq/business/profile");
  const { data } = await sb.from("platform_transactions").select("*").eq("business_id", user.id).order("created_at", { ascending: false }).limit(100);
  const ids = (data ?? []).map((t) => t.order_id).filter(Boolean); const { data: os } = ids.length ? await sb.from("orders").select("id, ref").in("id", ids) : { data: [] };
  const sum = (k: string) => (data ?? []).reduce((n, t) => n + Number((t as Record<string, number | string>)[k]), 0);
  return (
    <div className="space-y-4"><h1 className="text-2xl font-semibold">Online sales</h1><p className="text-sm text-mist">Orders paid online through Flutterwave. Cash and bank-transfer orders are not listed here. Commission and gateway fees are shown separately.</p>
      {!data?.length ? <div className="glass-solid p-8 text-center"><p className="font-medium">No online payments yet</p></div> : <>
        <div className="grid gap-4 md:grid-cols-4">{[["Gross", "gross_kobo"], ["Commission", "commission_kobo"], ["Gateway fees", "gateway_fee_kobo"], ["Net to you", "seller_net_kobo"]].map(([l, k]) => <div key={k} className="glass-solid p-5"><p className="text-sm text-mist">{l}</p><p className="text-xl font-semibold">{naira(sum(k))}</p></div>)}</div>
        {data.map((t) => <div key={t.id} className="glass-solid flex flex-wrap justify-between gap-2 p-4 text-sm"><span>{os?.find((o) => o.id === t.order_id)?.ref ?? "Order"} · {new Date(t.created_at).toLocaleDateString("en-NG")}{t.mode === "test" && <span className="ml-2 rounded-full bg-steel/10 px-2 py-0.5 text-xs text-steel">test mode</span>}</span><span>{naira(Number(t.gross_kobo))} − {naira(Number(t.commission_kobo))} commission ({t.commission_bps / 100}%) − {naira(Number(t.gateway_fee_kobo))} fee = <b>{naira(Number(t.seller_net_kobo))}</b></span></div>)}</>}</div>
  );
}
