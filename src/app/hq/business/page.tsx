import Link from "next/link";
import { headers } from "next/headers";
import { EmptyState, Meter, SitePreview, Stat, Status, rise } from "@/components/dash";
import { PublishToggle } from "@/components/PortfolioControls";
import { getBizUsage, requireBusinessUser } from "@/lib/business-server";
import { publicHost } from "@/lib/site-url";
export default async function Page() {
  const { sb, user, profile, biz } = await requireBusinessUser();
  if (!biz) return (
    <EmptyState kind="business" eyebrow="Business" title="Create your business page" body="Add your business details, logo and contact info. Then add what you sell."
      action={<Link href="/hq/business/profile" className="btn hq-link">Start setup<span className="hq-arrow ml-2" aria-hidden>→</span></Link>} />);
  const [u, cats, st, newOrders, allOrders] = await Promise.all([getBizUsage(sb, user.id), sb.from("business_categories").select("id", { count: "exact", head: true }).eq("user_id", user.id), sb.from("business_delivery_settings").select("orders_enabled").eq("user_id", user.id).maybeSingle(), sb.from("orders").select("id", { count: "exact", head: true }).eq("business_id", user.id).eq("status", "new"), sb.from("orders").select("id", { count: "exact", head: true }).eq("business_id", user.id)]);
  const url = `${publicHost(headers().get("host"))}/${profile.username}`; const full = u.items >= u.limit;
  return (
    <div className="space-y-12">
      <section className="hq-rise grid items-center gap-8 xl:grid-cols-12 xl:gap-12">
        <div className="xl:col-span-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1"><p className="eyebrow">Business</p><Status published={!!biz.published} /></div>
          <h1 className="display mt-3 break-words text-[clamp(2.25rem,5vw,3.5rem)]">{biz.name}</h1>
          <p className="mt-2 text-lg text-mist">{biz.category}</p>
          <p className="mt-5 break-all text-sm">Public link: {biz.published ? <a className="font-medium text-steel underline underline-offset-4" href={`/${profile.username}`} target="_blank" rel="noopener noreferrer">{url}</a> : <span className="text-mist">{url} (visible once published)</span>}</p>
          <div className="mt-6 flex flex-wrap gap-3"><a href={`/${profile.username}`} target="_blank" rel="noopener noreferrer" className="btn-ghost">Preview</a><PublishToggle userId={user.id} published={!!biz.published} table="business_profiles" label="business page" /></div>
        </div>
        <div className="xl:col-span-7"><SitePreview kind="business" name={biz.name} tagline={biz.category} address={url} href={`/${profile.username}`} external label="Preview your business page" /></div>
      </section>
      <section className="hq-rise grid divide-y divide-ink/10 border-y border-ink/10 lg:grid-cols-3 lg:divide-x lg:divide-y-0" style={rise(2)}>
        <Stat label="Products and services" value={u.items} of={u.limit} note={full ? "Limit reached. Delete an item or upgrade to add more." : `${u.limit - u.items} remaining on your plan`}><Meter used={u.items} limit={u.limit} /></Stat>
        <Stat label="Catalogue" value={u.items} note={u.items === 1 ? "item" : "items"} href="/hq/business/catalogue" cta="Open catalogue" />
        <Stat label="Categories" value={cats.count ?? 0} href="/hq/business/categories" cta="Manage categories" />
      </section>
      {!st.data?.orders_enabled && <p role="status" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900"><b>Online ordering is off.</b> Right now your page only shows WhatsApp enquiry buttons. Those open a chat and are <b>not saved</b> as orders. Turn on ordering in the <Link href="/hq/business/ordering" className="font-medium underline">Ordering tab</Link> so every order is recorded here.</p>}
      <Link href="/hq/business/orders" className="hq-rise hq-link group flex items-end justify-between gap-4 border-b border-ink/10 pb-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-steel" style={rise(3)}>
        <span><span className="eyebrow">Orders</span><span className="display num mt-2 block text-3xl sm:text-4xl">{allOrders.count ?? 0} total <span className="text-mist">· {newOrders.count ?? 0} new</span></span></span>
        <span className="shrink-0 text-sm font-medium text-steel">Open orders <span className="hq-arrow" aria-hidden>→</span></span>
      </Link>
      {!biz.whatsapp && <p className="rounded-2xl bg-steel/10 px-4 py-3 text-sm">Add a WhatsApp number in your <Link href="/hq/business/profile" className="font-medium underline">profile</Link> so visitors can message you about items.</p>}
    </div>
  );
}
