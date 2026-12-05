"use client";
import Link from "next/link";
import { useState } from "react";
import { naira, planBullets, planSaving, promoSaved, type Plan, type Promo } from "@/lib/plans";
import { trackThen } from "@/lib/analytics";
type Current = { planId: string | null; interval: string | null; status: string };
export default function PlanGrid({ plans, mode, loggedIn, current, ready, promos = [] }: { plans: Plan[]; mode: "public" | "billing"; loggedIn?: boolean; current?: Current; ready?: boolean; promos?: Promo[] }) {
  const [interval, setInterval] = useState<"monthly" | "annual">("monthly"); const [busy, setBusy] = useState(""); const [err, setErr] = useState("");
  const entitled = !!current && ["active", "past_due", "cancelled"].includes(current.status);
  async function choose(p: Plan) {
    setBusy(p.id); setErr("");
    const j = await fetch("/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan_id: p.id, interval }) }).then((r) => r.json()).catch(() => ({}));
    if (j.url) {
      /* The server has recorded the expected payment and Flutterwave has given us a checkout link: the person is beginning checkout. This is NOT a purchase. */
      const regular = interval === "monthly" ? p.price_monthly_kobo : p.price_annual_kobo; const promo = promos.find((x) => x.plan_id === p.id && x.billing_interval === interval); const kobo = promo ? promo.promo_price_kobo : regular;
      const url: string = j.url;
      trackThen("begin_checkout", { account_type: p.kind, plan_id: p.id, plan_name: p.name, billing_interval: interval, ecommerce: { currency: "NGN", value: (kobo ?? 0) / 100, items: [{ item_id: p.id, item_name: p.name, item_category: p.kind, item_variant: interval, price: (kobo ?? 0) / 100, quantity: 1 }] } }, () => { window.location.href = url; });
    } else { setErr(j.error ?? "Could not start the payment."); setBusy(""); }
  }
  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-full border border-white/80 bg-white/60 p-1" role="group" aria-label="Billing period">
        {(["monthly", "annual"] as const).map((i) => <button key={i} onClick={() => setInterval(i)} aria-pressed={interval === i} className={`rounded-full px-5 py-2.5 text-sm font-medium ${interval === i ? "bg-ink text-white" : "text-mist"}`}>{i === "monthly" ? "Monthly" : "Annual"}</button>)}
      </div>
      {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
      <div className={`grid gap-5 ${plans.length > 2 ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
        {plans.map((p) => {
          const price = interval === "monthly" ? p.price_monthly_kobo : p.price_annual_kobo; const free = !p.price_monthly_kobo;
          const promo = free ? undefined : promos.find((x) => x.plan_id === p.id && x.billing_interval === interval); const here = entitled && current!.planId === p.id; const same = here && current!.interval === interval;
          const label = same ? "Current plan" : here ? `Switch to ${interval}` : "Upgrade";
          return (
            <div key={p.id} className={`glass-solid flex flex-col p-6 ${here ? "ring-2 ring-steel" : ""}`}>
              <h3 className="text-xl font-semibold">{p.name}</h3>{p.description && <p className="mt-1 text-sm text-mist">{p.description}</p>}
              {promo && <p className="mt-4 text-sm text-mist">Regular price <s>{naira(promo.regular_price_kobo)}</s></p>}<p className={`${promo ? "mt-1" : "mt-4"} text-3xl font-semibold tracking-tight`}>{free ? "Free" : promo ? naira(promo.promo_price_kobo) : price ? naira(price) : "—"}{!free && <span className="text-base font-normal text-mist"> / {interval === "monthly" ? "month" : "year"}</span>}</p>
              {promo && <p className="mt-1 text-sm text-steel">Limited-time price: save {naira(promoSaved(promo))} on your first payment</p>}{!promo && !free && interval === "annual" && planSaving(p) > 0 && <p className="mt-1 text-sm text-steel">Save {naira(planSaving(p))} a year versus monthly</p>}
              <ul className="mt-5 flex-1 space-y-2 text-sm">{planBullets(p).map((b) => <li key={b.text} className="flex gap-2"><span aria-hidden className="text-steel">✓</span><span>{b.text}{!b.live && <span className="ml-1.5 rounded-full bg-steel/10 px-2 py-0.5 text-xs text-steel">coming soon</span>}</span></li>)}</ul>
              <div className="mt-6">
                {mode === "public" ? <Link href={loggedIn ? "/hq/billing" : "/signup"} className={free ? "btn-ghost w-full" : "btn w-full"}>{free ? "Start free" : loggedIn ? "Choose plan" : "Get started"}</Link>
                  : free ? <p className="text-center text-sm text-mist">{entitled ? "Applies when a paid plan ends" : "Your current plan"}</p>
                  : <button className="btn w-full" disabled={same || !ready || busy === p.id} onClick={() => choose(p)}>{busy === p.id ? "Opening secure checkout…" : label}</button>}
              </div>
            </div>);
        })}
      </div>
      {mode === "billing" && <p className="text-sm text-mist">Changing plan starts a new billing period today. Unused time on your current plan is not credited. {!ready && "Payments are not configured on this deployment yet."}</p>}
    </div>
  );
}
