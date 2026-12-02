import Link from "next/link";
import { redirect } from "next/navigation";
import ProjectList from "@/components/ProjectList";
import { requirePortfolioUser } from "@/lib/portfolio-server";
import type { Project } from "@/lib/portfolio";
export default async function Page() {
  const { sb, user, pf } = await requirePortfolioUser();
  if (!pf) redirect("/hq/portfolio/profile");
  const { data } = await sb.from("portfolio_projects").select("*, portfolio_media(*), portfolio_external_links(*)").eq("user_id", user.id).order("sort_order");
  const projects = (data ?? []) as Project[];
  return (
    <div className="space-y-4"><div className="flex items-center justify-between"><h1 className="text-2xl font-semibold">Projects</h1><Link href="/hq/portfolio/projects/new" className="btn">Add project</Link></div>
      {projects.length ? <ProjectList projects={projects} /> : <div className="glass-solid p-8 text-center"><p className="font-medium">No projects yet</p><p className="mt-1 text-sm text-mist">Add your first project with images, or link work that already lives online.</p></div>}</div>
  );
}
