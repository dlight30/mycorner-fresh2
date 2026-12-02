import { redirect } from "next/navigation";
import { TemplatePicker } from "@/components/PortfolioControls";
import Link from "next/link";
import { TEMPLATES, suggestTemplate } from "@/lib/portfolio";
import { allowedTemplates } from "@/lib/plans";
import { getEntitlements } from "@/lib/plans-server";
import { requirePortfolioUser } from "@/lib/portfolio-server";
export default async function Page() {
  const { sb, user, profile, pf } = await requirePortfolioUser();
  if (!pf) redirect("/hq/portfolio/profile");
  const [ent, { count }] = await Promise.all([getEntitlements(sb, "portfolio"), sb.from("portfolio_projects").select("id", { count: "exact", head: true }).eq("user_id", user.id)]);
  const allowed = allowedTemplates(ent);
  return (<div className="space-y-4"><h1 className="text-2xl font-semibold">Template</h1><p className="text-sm text-mist">Pick how your public page presents your work. Explore any template as a complete website, with your real projects or with sample content, before choosing. You can switch any time.</p><TemplatePicker userId={user.id} username={profile.username} current={pf.template} suggested={suggestTemplate(pf.category)} allowed={allowed} hasContent={(count ?? 0) > 0} />{TEMPLATES.some((t) => !allowed.includes(t.id)) && <p className="text-sm text-mist">More templates are part of <Link href="/hq/billing" className="font-medium underline">Portfolio Pro</Link>.</p>}</div>);
}
