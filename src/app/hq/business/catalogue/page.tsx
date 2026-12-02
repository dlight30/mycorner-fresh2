import Link from "next/link";
import { redirect } from "next/navigation";
import CatalogueList from "@/components/CatalogueList";
import type { Cat, Item } from "@/lib/business";
import { getBizUsage, requireBusinessUser } from "@/lib/business-server";
export default async function Page() {
  const { sb, user, biz } = await requireBusinessUser();
  if (!biz) redirect("/hq/business/profile");
  const [{ data: items }, { data: cats }, u] = await Promise.all([sb.from("business_items").select("*, business_item_images(*), business_item_variants(*), business_item_addons(*)").eq("user_id", user.id).order("sort_order"), sb.from("business_categories").select("*").eq("user_id", user.id).order("sort_order"), getBizUsage(sb, user.id)]);
  const list = (items ?? []) as Item[]; const full = u.items >= u.limit;
  return (
    <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold">Catalogue</h1><p className="text-sm text-mist">{u.items} of {u.limit} items used</p></div>{full ? <span className="rounded-full bg-steel/10 px-4 py-2 text-sm">Limit reached</span> : <Link href="/hq/business/catalogue/new" className="btn">Add item</Link>}</div>
      {full && <p className="rounded-2xl bg-steel/10 px-4 py-3 text-sm">You have used all {u.limit} items on your plan. Delete an item to free a slot, or <Link href="/hq/billing" className="font-medium underline">upgrade</Link> to add more.</p>}
      {list.length ? <CatalogueList items={list} cats={(cats ?? []) as Cat[]} currency={biz.currency} /> : <div className="glass-solid p-8 text-center"><p className="font-medium">Your catalogue is empty</p><p className="mt-1 text-sm text-mist">Add your first product, menu item or service. Visitors will see it on your public page.</p></div>}</div>
  );
}
