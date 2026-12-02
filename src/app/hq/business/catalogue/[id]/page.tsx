import { notFound } from "next/navigation";
import ItemForm from "@/components/ItemForm";
import ItemImages from "@/components/ItemImages";
import ItemOptions from "@/components/ItemOptions";
import type { Cat, Item } from "@/lib/business";
import { getBizUsage, requireBusinessUser } from "@/lib/business-server";
import { can } from "@/lib/plans";
import { getEntitlements } from "@/lib/plans-server";
export default async function Page({ params }: { params: { id: string } }) {
  const { sb, user, biz } = await requireBusinessUser();
  const { data } = await sb.from("business_items").select("*, business_item_images(*), business_item_variants(*), business_item_addons(*)").eq("id", params.id).eq("user_id", user.id).maybeSingle();
  if (!data || !biz) notFound();
  const item = data as Item; const [{ data: cats }, u] = await Promise.all([sb.from("business_categories").select("*").eq("user_id", user.id).order("sort_order"), getBizUsage(sb, user.id)]); const ent = await getEntitlements(sb, "business");
  return (
    <div className="space-y-5"><h1 className="text-2xl font-semibold">{item.name}</h1>
      <ItemForm item={item} userId={user.id} bizCategory={biz.category} cats={(cats ?? []) as Cat[]} limit={u.limit} />
      <ItemImages itemId={item.id} initial={[...item.business_item_images].sort((a, b) => a.sort_order - b.sort_order)} perItem={u.perItem} />
      <ItemOptions key={item.kind} itemId={item.id} userId={user.id} kind={item.kind} variants={item.business_item_variants} addons={item.business_item_addons} locked={!can(ent, "variations")} /></div>
  );
}
