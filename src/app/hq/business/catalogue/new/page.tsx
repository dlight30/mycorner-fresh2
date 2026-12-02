import { redirect } from "next/navigation";
import ItemForm from "@/components/ItemForm";
import type { Cat } from "@/lib/business";
import { getBizUsage, requireBusinessUser } from "@/lib/business-server";
export default async function Page() {
  const { sb, user, biz } = await requireBusinessUser();
  if (!biz) redirect("/hq/business/profile");
  const [{ data: cats }, u] = await Promise.all([sb.from("business_categories").select("*").eq("user_id", user.id).order("sort_order"), getBizUsage(sb, user.id)]);
  if (u.items >= u.limit) return (<div className="glass-solid p-8"><h1 className="text-xl font-semibold">Item limit reached</h1><p className="mt-2 text-sm text-mist">Your plan allows {u.limit} items. Delete an item or upgrade to add more.</p></div>);
  return (<div className="space-y-4"><h1 className="text-2xl font-semibold">New item</h1><ItemForm userId={user.id} bizCategory={biz.category} cats={(cats ?? []) as Cat[]} limit={u.limit} /></div>);
}
