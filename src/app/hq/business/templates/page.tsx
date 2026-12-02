import { redirect } from "next/navigation";
import BizTemplatePicker from "@/components/BusinessTemplates";
import Link from "next/link";
import { BIZ_TEMPLATES, suggestBizTemplate } from "@/lib/business";
import { requireBusinessUser } from "@/lib/business-server";
import { allowedBizTemplates } from "@/lib/plans";
import { getEntitlements } from "@/lib/plans-server";
export default async function Page() {
  const { sb, user, profile, biz } = await requireBusinessUser();
  if (!biz) redirect("/hq/business/profile");
  const [ent, { count }] = await Promise.all([getEntitlements(sb, "business"), sb.from("business_items").select("id", { count: "exact", head: true }).eq("user_id", user.id)]);
  const allowed = allowedBizTemplates(ent);
  return (
    <div className="space-y-4"><h1 className="text-2xl font-semibold">Template and brand</h1>
      <p className="text-sm text-mist">Choose how your public page looks, then make it yours with a ready-made brand style, your own accent colour, typeface and corner shape. Explore each one as a complete website first. You can switch any time and your products and orders are never affected.</p>
      <BizTemplatePicker userId={user.id} username={profile.username} current={biz.template ?? "classic"} currentBrand={biz.brand ?? {}} suggested={suggestBizTemplate(biz.category)} allowed={allowed} hasContent={(count ?? 0) > 0} />
      {BIZ_TEMPLATES.some((t) => t.id !== "classic" && !allowed.includes(t.id)) && <p className="text-sm text-mist">More templates are part of <Link href="/hq/billing" className="font-medium underline">Business Pro</Link>.</p>}
    </div>
  );
}
