import { redirect } from "next/navigation";
import { requirePortfolioUser } from "@/lib/portfolio-server";
export default async function Page() {
  const { sb, user, pf } = await requirePortfolioUser();
  if (!pf) redirect("/hq/portfolio/profile");
  const { data } = await sb.from("portfolio_enquiries").select("*").eq("portfolio_user_id", user.id).order("created_at", { ascending: false });
  return (
    <div className="space-y-4"><h1 className="text-2xl font-semibold">Enquiries</h1>
      {!data?.length ? <div className="glass-solid p-8 text-center"><p className="font-medium">No enquiries yet</p><p className="mt-1 text-sm text-mist">Messages from your public page will appear here once it is published.</p></div> :
        data.map((e) => (<article key={e.id} className="glass-solid p-5"><div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{e.name}</p><time className="text-sm text-mist">{new Date(e.created_at).toLocaleString()}</time></div><a className="text-sm text-steel underline" href={`mailto:${e.email}`}>{e.email}</a><p className="mt-3 whitespace-pre-wrap text-sm">{e.message}</p></article>))}</div>
  );
}
