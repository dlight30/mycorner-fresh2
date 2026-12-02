import { EndPromotion, PromotionForm } from "@/components/AdminPromotions";
import { naira, promoEnd } from "@/lib/plans";
import { requireAdmin } from "@/lib/plans-server";
export const dynamic = "force-dynamic";
type Pr = { id: string; name: string; plan_id: string; billing_interval: string; promo_price_kobo: number; starts_at: string; ends_at: string; active: boolean };
export default async function Page() {
  const { sb } = await requireAdmin();
  const [{ data: rows }, { data: plans }] = await Promise.all([sb.from("promotions").select("*").order("ends_at", { ascending: false }).limit(100), sb.from("subscription_plans").select("id, name, price_monthly_kobo, price_annual_kobo").eq("active", true).gt("price_monthly_kobo", 0).order("sort_order")]);
  const now = Date.now(); const state = (p: Pr) => !p.active ? "Ended early" : now < Date.parse(p.starts_at) ? "Scheduled" : now < Date.parse(p.ends_at) ? "Running" : "Finished";
  const name = (id: string) => plans?.find((p) => p.id === id)?.name ?? id;
  return (
    <div className="space-y-6"><h1 className="text-2xl font-semibold">Promotions</h1>
      <PromotionForm plans={plans ?? []} />
      <section className="space-y-3"><h2 className="font-semibold">All promotions</h2>{!rows?.length && <p className="text-sm text-mist">None yet. Nothing is shown on the pricing page until you create one.</p>}
        <ul className="space-y-3">{(rows as Pr[] | null ?? []).map((p) => (
          <li key={p.id} className="glass-solid flex flex-wrap items-center justify-between gap-3 p-5"><div className="min-w-0"><p className="font-medium">{p.name} <span className="ml-1 rounded-full bg-steel/10 px-2.5 py-0.5 text-xs text-steel">{state(p)}</span></p>
            <p className="text-sm text-mist">{name(p.plan_id)} · {p.billing_interval} · {naira(Number(p.promo_price_kobo))}</p><p className="text-sm text-mist">{promoEnd(p.starts_at)} to {promoEnd(p.ends_at)}</p></div>{state(p) === "Running" || state(p) === "Scheduled" ? <EndPromotion id={p.id} /> : null}</li>))}</ul></section>
    </div>);
}
