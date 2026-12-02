import Link from "next/link";
import { headers } from "next/headers";
import { EmptyState, PageHead, SitePreview, Status, rise } from "@/components/dash";
import { requireAccount } from "@/lib/account-server";
import { publicHost } from "@/lib/site-url";
import { expCategory, expUsername, hasExperience, KIND_LABEL, otherKind, type Kind, type Profile } from "@/lib/profile";
export const dynamic = "force-dynamic";
export default async function HQ() {
  const { sb: supabase, user: u, profile: p } = await requireAccount(); const user = u as typeof u | null;
  const [{ data: pf }, { data: biz }] = await Promise.all([
    supabase.from("portfolio_profiles").select("published, display_name, title").eq("user_id", user!.id).maybeSingle(),
    supabase.from("business_profiles").select("published, name, category").eq("user_id", user!.id).maybeSingle(),
  ]);
  const published: Record<Kind, boolean | null> = { portfolio: pf ? !!pf.published : null, business: biz ? !!biz.published : null };
  const shown: Record<Kind, { name?: string; tagline?: string }> = { portfolio: { name: pf?.display_name, tagline: pf?.title }, business: { name: biz?.name, tagline: biz?.category } };
  const host = publicHost(headers().get("host"));
  const first = p.full_name.split(" ")[0];
  const kinds = (["portfolio", "business"] as const).filter((k) => hasExperience(p, k));
  const site = (k: Kind, i: number) => (
    <section key={k} className="hq-rise grid items-center gap-8 xl:grid-cols-12 xl:gap-12" style={rise(i + 1)}>
      <div className={`xl:col-span-7 ${i % 2 ? "xl:order-2" : ""}`}>
        <SitePreview kind={k} ghost={published[k] === null} name={shown[k].name} tagline={shown[k].tagline} address={`${host}/${expUsername(p, k)}`} href={`/hq/${k}`} label={`Open ${KIND_LABEL[k]}`} />
      </div>
      <div className="xl:col-span-5">
        <div className="flex items-center justify-between gap-3"><p className="eyebrow">{KIND_LABEL[k]}</p><Status published={published[k]} /></div>
        <h2 className="display mt-3 break-all text-3xl sm:text-4xl">/{expUsername(p, k)}</h2>
        <dl className="mt-5 divide-y divide-ink/10 border-y border-ink/10 text-sm">
          <div className="flex justify-between gap-4 py-3"><dt className="text-mist">{k === "business" ? "Category" : "Profession"}</dt><dd className="text-right font-medium">{expCategory(p, k)}</dd></div>
        </dl>
        <Link href={`/hq/${k}`} className="btn hq-link mt-6">Open {KIND_LABEL[k]}<span className="hq-arrow ml-2" aria-hidden>→</span></Link>
      </div>
    </section>
  );
  return (
    <div className="space-y-16">
      <PageHead eyebrow="Corner HQ" title={`Welcome, ${first}.`}
        lede={kinds.length > 1 ? "You have both a Portfolio and a Business. Use the switch to move between them." : `Your ${p.account_type === "business" ? "business page" : "portfolio"} tools are below.`} />
      {kinds.map(site)}
      {kinds.length === 1 && (
        <EmptyState kind={otherKind(kinds[0])} eyebrow={`Add your ${KIND_LABEL[otherKind(kinds[0])]}`} title={`A ${otherKind(kinds[0])} too?`} address={`${host}/your-${otherKind(kinds[0])}`}
          body={`Use the same account for a ${otherKind(kinds[0])}, with its own address and its own plan. Your ${KIND_LABEL[kinds[0]]} stays exactly as it is.`}
          action={<Link href={`/hq/activate?kind=${otherKind(kinds[0])}`} className="btn hq-link">Add {KIND_LABEL[otherKind(kinds[0])]}<span className="hq-arrow ml-2" aria-hidden>→</span></Link>} />
      )}
      <section className="hq-rise grid gap-10 border-t border-ink/10 pt-10 lg:grid-cols-2 lg:gap-16" style={rise(kinds.length + 2)}>
        <div>
          <h2 className="display text-2xl sm:text-3xl">Enjoying My Corner?</h2>
          <p className="mt-3 max-w-sm text-mist">Rate your experience and leave a short testimonial. Reviews are checked before they appear on the website.</p>
          <Link href="/hq/review" className="btn-ghost mt-5">Review My Corner</Link>
        </div>
        <div>
          <h2 className="display text-2xl sm:text-3xl">Your account</h2>
          <dl className="mt-4 divide-y divide-ink/10 border-y border-ink/10 text-sm">
            <div className="flex justify-between gap-4 py-3"><dt className="text-mist">Name</dt><dd className="text-right font-medium">{p.full_name}</dd></div>
            <div className="flex justify-between gap-4 py-3"><dt className="text-mist">Email</dt><dd className="break-all text-right font-medium">{user!.email}</dd></div>
          </dl>
        </div>
      </section>
    </div>
  );
}
