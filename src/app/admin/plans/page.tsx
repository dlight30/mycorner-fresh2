import { AdminPlanEditor } from "@/components/AdminPlanEditor";
import { requireAdmin } from "@/lib/plans-server";
import type { Plan } from "@/lib/plans";
export default async function Page() {
  const { sb } = await requireAdmin();
  const { data } = await sb.from("subscription_plans").select("*").order("sort_order");
  return (<div className="space-y-5"><h1 className="text-2xl font-semibold">Plans</h1><p className="text-sm text-mist">Prices, limits and features live here only. Every limit and feature check in the app reads this table.</p>{((data ?? []) as Plan[]).map((p) => <AdminPlanEditor key={p.id} plan={p} />)}</div>);
}
