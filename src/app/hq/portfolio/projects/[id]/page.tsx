import { notFound } from "next/navigation";
import ProjectForm from "@/components/ProjectForm";
import ProjectLinks from "@/components/ProjectLinks";
import ProjectMedia from "@/components/ProjectMedia";
import { getUsage, requirePortfolioUser } from "@/lib/portfolio-server";
import type { Project } from "@/lib/portfolio";
export default async function Page({ params }: { params: { id: string } }) {
  const { sb, user, pf } = await requirePortfolioUser();
  const [{ data }, { used, limit }] = await Promise.all([sb.from("portfolio_projects").select("*, portfolio_media(*), portfolio_external_links(*)").eq("id", params.id).eq("user_id", user.id).maybeSingle(), getUsage(sb, user.id)]);
  if (!data || !pf) notFound();
  const p = data as Project;
  return (
    <div className="space-y-5"><h1 className="text-2xl font-semibold">{p.title}</h1>
      <ProjectForm project={p} userId={user.id} defaultCategory={pf.category} />
      <ProjectMedia projectId={p.id} initial={[...p.portfolio_media].sort((a, b) => a.sort_order - b.sort_order)} used={used} limit={limit} />
      <ProjectLinks projectId={p.id} initial={p.portfolio_external_links} userId={user.id} /></div>
  );
}
