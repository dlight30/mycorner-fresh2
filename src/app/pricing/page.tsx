import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import PlanGrid from "@/components/PlanGrid";
import PromoSection from "@/components/PromoSection";
import { getPlans, getPromos } from "@/lib/plans-server";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
const PRICING = { title: "Pricing · My Corner", description: "Simple pricing in Naira for portfolios and businesses." };
/* Relative paths resolve against metadataBase (NEXT_PUBLIC_SITE_URL), so these are https://mycorner.sbs/pricing. */
export const metadata = { ...PRICING, alternates: { canonical: "/pricing" }, openGraph: { ...PRICING, url: "/pricing", siteName: "My Corner", type: "website" as const }, twitter: { card: "summary" as const, ...PRICING } };
export default async function Page() {
  const sb = createClient(); const [{ data: { user } }, plans, promos] = await Promise.all([sb.auth.getUser(), getPlans(sb), getPromos(sb)]);
  return (
    <>
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-3 px-5 py-5"><Logo /><div className="flex items-center gap-2"><ThemeToggle /><Link href={user ? "/hq" : "/login"} className="btn-ghost !px-4 !py-2.5 sm:!px-5">{user ? "Corner HQ" : "Sign in"}</Link>{!user && <Link href="/signup" className="btn !px-4 !py-2.5 sm:!px-5">Get started</Link>}</div></header>
      <main className="mx-auto max-w-6xl space-y-14 px-5 pb-24 pt-8">
        <div><h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Pricing in Naira</h1><p className="mt-3 max-w-xl text-lg text-mist">Start free. Upgrade when you need more. Pay monthly or yearly.</p></div>
        <PromoSection promos={promos} loggedIn={!!user} />
        {(["portfolio", "business"] as const).map((k) => (<section key={k}><h2 className="mb-4 text-2xl font-semibold capitalize">{k}</h2>{plans.filter((p) => p.kind === k).length ? <PlanGrid plans={plans.filter((p) => p.kind === k)} mode="public" loggedIn={!!user} promos={promos} /> : <p className="text-mist">Plans are not available right now.</p>}</section>))}
        <p className="text-sm text-mist">Prices are in Nigerian Naira. Custom domains must be purchased separately from a domain registrar.</p>
      </main>
    </>
  );
}
