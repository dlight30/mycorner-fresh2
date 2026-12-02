import { redirect } from "next/navigation";
import CategoriesManager from "@/components/CategoriesManager";
import type { Cat } from "@/lib/business";
import { requireBusinessUser } from "@/lib/business-server";
export default async function Page() {
  const { sb, user, biz } = await requireBusinessUser();
  if (!biz) redirect("/hq/business/profile");
  const { data } = await sb.from("business_categories").select("*").eq("user_id", user.id).order("sort_order");
  return (<div className="space-y-4"><h1 className="text-2xl font-semibold">Categories</h1><CategoriesManager cats={(data ?? []) as Cat[]} userId={user.id} /></div>);
}
