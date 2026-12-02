import { redirect } from "next/navigation";
import ProjectForm from "@/components/ProjectForm";
import { requirePortfolioUser } from "@/lib/portfolio-server";
export default async function Page() {
  const { user, pf } = await requirePortfolioUser();
  if (!pf) redirect("/hq/portfolio/profile");
  return (<div className="space-y-4"><h1 className="text-2xl font-semibold">New project</h1><ProjectForm userId={user.id} defaultCategory={pf.category} /><p className="text-sm text-mist">After you create the project you can upload images and add links.</p></div>);
}
