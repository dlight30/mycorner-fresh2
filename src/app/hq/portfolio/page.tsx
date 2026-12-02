import Link from "next/link";
import { headers } from "next/headers";
import { EmptyState, Meter, SitePreview, Stat, Status, rise } from "@/components/dash";
import { PublishToggle } from "@/components/PortfolioControls";
import { getUsage, requirePortfolioUser } from "@/lib/portfolio-server";
import { publicHost } from "@/lib/site-url";
export default async function Page() {
  const { sb, user, profile, pf } = await requirePortfolioUser();
  if (!pf) return (
    <EmptyState kind="portfolio" eyebrow="Portfolio" title="Set up your portfolio" body="Add your name, title, bio and contact details. It takes a couple of minutes."
      action={<Link href="/hq/portfolio/profile" className="btn hq-link">Start setup<span className="hq-arrow ml-2" aria-hidden>→</span></Link>} />);
  const [{ used, limit }, projects, enq] = await Promise.all([getUsage(sb, user.id), sb.from("portfolio_projects").select("id", { count: "exact", head: true }).eq("user_id", user.id), sb.from("portfolio_enquiries").select("id", { count: "exact", head: true }).eq("portfolio_user_id", user.id)]);
  const host = publicHost(headers().get("host")); const url = `${host}/${profile.username}`;
  return (
    <div className="space-y-12">
      <section className="hq-rise grid items-center gap-8 xl:grid-cols-12 xl:gap-12">
        <div className="xl:col-span-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1"><p className="eyebrow">Portfolio</p><Status published={!!pf.published} /></div>
          <h1 className="display mt-3 break-words text-[clamp(2.25rem,5vw,3.5rem)]">{pf.display_name}</h1>
          <p className="mt-2 text-lg text-mist">{pf.title}</p>
          <p className="mt-5 break-all text-sm">Public link: {pf.published ? <a className="font-medium text-steel underline underline-offset-4" href={`/${profile.username}`} target="_blank" rel="noopener noreferrer">{url}</a> : <span className="text-mist">{url} (visible once published)</span>}</p>
          <div className="mt-6 flex flex-wrap gap-3"><a href={`/${profile.username}`} target="_blank" rel="noopener noreferrer" className="btn-ghost">Preview</a><PublishToggle userId={user.id} published={!!pf.published} /></div>
        </div>
        <div className="xl:col-span-7"><SitePreview kind="portfolio" name={pf.display_name} tagline={pf.title} address={url} href={`/${profile.username}`} external label="Preview your portfolio" /></div>
      </section>
      <section className="hq-rise grid divide-y divide-ink/10 border-y border-ink/10 lg:grid-cols-3 lg:divide-x lg:divide-y-0" style={rise(2)}>
        <Stat label="Image uploads" value={used} of={limit} note={`${Math.max(limit - used, 0)} remaining on the Free plan`}><Meter used={used} limit={limit} /></Stat>
        <Stat label="Projects" value={projects.count ?? 0} href="/hq/portfolio/projects" cta="Manage projects" />
        <Stat label="Enquiries" value={enq.count ?? 0} href="/hq/portfolio/enquiries" cta="Read enquiries" />
      </section>
    </div>
  );
}
