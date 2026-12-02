import Link from "next/link";
import PromoCountdown from "./PromoCountdown";
import { naira, promoEnd, promoPercent, promoSaved, type Promo } from "@/lib/plans";
/** Limited-time offers. Rendered only for promotions that are really running; every figure comes from the database. */
export default function PromoSection({ promos, loggedIn }: { promos: Promo[]; loggedIn: boolean }) {
  if (!promos.length) return null;
  return (
    <section aria-labelledby="promo-h" className="space-y-4">
      <div><p className="text-xs font-medium uppercase tracking-[.2em] text-steel">Limited-time offer</p><h2 id="promo-h" className="mt-1 text-2xl font-semibold tracking-tight">Save on your first payment</h2></div>
      <div className="grid gap-5 md:grid-cols-2">
        {promos.map((p) => (
          <article key={p.id} className="glass-solid flex flex-col gap-5 p-6 ring-1 ring-steel/25">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-semibold">{p.plan_name} <span className="text-sm font-normal text-mist">· {p.billing_interval === "monthly" ? "monthly" : "yearly"}</span></h3>{p.description && <p className="mt-1 text-sm text-mist">{p.description}</p>}</div>
              <span className="rounded-full bg-steel/10 px-3 py-1 text-sm font-semibold text-steel">{promoPercent(p)}% off</span></div>
            <div><p className="text-sm text-mist">Regular price <s>{naira(p.regular_price_kobo)}</s></p><p className="text-4xl font-semibold tracking-tight">{naira(p.promo_price_kobo)}<span className="text-base font-normal text-mist"> / {p.billing_interval === "monthly" ? "month" : "year"}</span></p><p className="mt-1 text-sm text-steel">You save {naira(promoSaved(p))} on your first payment</p></div>
            <div className="space-y-2"><PromoCountdown endsAt={p.ends_at} serverNow={p.server_now} /><p className="text-sm text-mist">Offer ends {promoEnd(p.ends_at)}.</p></div>
            <div className="mt-auto"><Link href={loggedIn ? `/hq/billing?kind=${p.kind}` : "/signup"} className="btn w-full">{loggedIn ? "Choose this plan" : "Get started"}</Link>
              <p className="mt-2 text-xs text-mist">For new and returning subscribers. After the first period the regular price applies if you renew.</p></div>
          </article>))}
      </div>
    </section>
  );
}
