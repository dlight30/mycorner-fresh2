import Link from "next/link";
import { redirect } from "next/navigation";
import BillingActions from "@/components/BillingActions";
import PurchaseTracker from "@/components/PurchaseTracker";
import PlanGrid from "@/components/PlanGrid";
import { settleSubscriptionByReference } from "@/lib/billing";
import { getBizUsage } from "@/lib/business-server";
import { flwMode, flwReady } from "@/lib/flutterwave";
import { can, naira, STATUS_LABEL, type Plan } from "@/lib/plans";
import { getEntitlements, getPlans, getPromos } from "@/lib/plans-server";
import { getUsage } from "@/lib/portfolio-server";
import { requireAccount } from "@/lib/account-server";
import { hasExperience, KIND_LABEL, parseKind, type Kind } from "@/lib/profile";
export const dynamic = "force-dynamic";
const NOTE: Record<string, [boolean, string]> = { paid: [true, "Payment verified. Your plan is active."], already_paid: [true, "Payment verified. Your plan is active."], duplicate: [true, "Payment verified. Your plan is active."], failed: [false, "The payment failed, so nothing was activated. You have not been charged for a plan."], amount_mismatch: [false, "The payment amount did not match the plan price, so it was not activated. Contact support."], verify_failed: [false, "We could not verify the payment with Flutterwave yet. Refresh in a moment."], abandoned: [false, "The payment was not completed. Nothing was activated."], ongoing: [false, "Your payment is still being processed. Refresh in a moment."], pending: [false, "Your payment is still being processed. Refresh in a moment."], processing: [false, "Your payment is still being processed. Refresh in a moment."], queued: [false, "Your payment is still being processed. Refresh in a moment."] };
export default async function Page({ searchParams }: { searchParams: { result?: string; kind?: string } }) {
  const { sb, user, profile } = await requireAccount();
  // Portfolio and Business have separate plans. A payment return goes back to the experience that was paid for; otherwise the one being viewed.
  const paidKind = async (reference: string): Promise<Kind | null> => { const { data } = await sb.from("subscription_payments").select("subscription_plans(kind)").eq("reference", reference).maybeSingle(); const pl = (data as { subscription_plans: { kind: string } | null } | null)?.subscription_plans; return parseKind(pl?.kind); };
  const back = async (result: string, reference: string) => `/hq/billing?result=${result}${(k => (k ? `&kind=${k}` : ""))(await paidKind(reference))}`;
  // Flutterwave sends the customer through /api/flutterwave/return/subscription, which verifies the payment server-side and lands here with ?result=.
  // If that redirect was lost (login redirect, closed tab) and no webhook has arrived yet, re-check the newest recent pending payment with Flutterwave. Only a verified success changes anything.
  if (!searchParams.result && flwReady()) {
    const { data: p } = await sb.from("subscription_payments").select("reference").eq("user_id", user.id).eq("status", "pending").gt("created_at", new Date(Date.now() - 6 * 3600e3).toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (p?.reference) { const r = await settleSubscriptionByReference(p.reference, `verify:${p.reference}:${Date.now()}`); if (r === "paid" || r === "already_paid" || r === "duplicate") redirect(await back(r, p.reference)); }
  }
  await sb.rpc("expire_subscriptions");
  const asked = parseKind(searchParams.kind);
  const kind: Kind = asked && hasExperience(profile, asked) ? asked : hasExperience(profile, profile.active_experience) ? profile.active_experience : profile.account_type;
  const both = hasExperience(profile, "portfolio") && hasExperience(profile, "business");
  const [ent, allPlans, allPromos, { data: pays }] = await Promise.all([getEntitlements(sb, kind), getPlans(sb), getPromos(sb), sb.from("subscription_payments").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20)]);
  const usage = kind === "business" ? await getBizUsage(sb, user.id, ent).then((u) => ({ label: "Products and services", used: u.items, limit: u.limit })) : await getUsage(sb, user.id, ent).then((u) => ({ label: "Uploaded images", used: u.used, limit: u.limit }));
  const plans = allPlans.filter((p) => p.kind === kind);
  const subPlan = (plans as Plan[]).find((p) => p.id === ent?.sub_plan_id); const status = ent?.status ?? "free";
  const price = subPlan && ent?.billing_interval ? (ent.billing_interval === "monthly" ? subPlan.price_monthly_kobo : subPlan.price_annual_kobo) : null;
  /* Analytics: a subscription payment that our own verified settlement has already marked successful in the last 6 hours (never taken from the URL). Renewals (no MCSUB- reference) are not browser purchases. */
  const bought = (pays ?? []).find((x) => x.status === "success" && String(x.reference).startsWith("MCSUB-") && x.paid_at && Date.now() - new Date(x.paid_at).getTime() < 6 * 3600e3);
  const boughtPlan = bought ? (allPlans as Plan[]).find((x) => x.id === bought.plan_id) : undefined;
  const shown = searchParams.result; const note = shown ? NOTE[shown] ?? [false, "We could not confirm that payment."] : null;
  return (
    <div className="space-y-10"><header className="hq-rise"><p className="eyebrow">Settings</p><h1 className="display mt-3 text-[clamp(2.25rem,6vw,4rem)]">Billing</h1></header>
      {both ? <div className="inline-flex rounded-full border border-white/80 bg-white/60 p-1" role="group" aria-label="Plan for">{(["portfolio", "business"] as const).map((k) => <Link key={k} href={`/hq/billing?kind=${k}`} aria-current={k === kind ? "page" : undefined} className={`rounded-full px-5 py-2 text-sm font-medium ${k === kind ? "bg-ink text-white" : "text-mist"}`}>{KIND_LABEL[k]}</Link>)}</div> : <p className="text-sm text-mist">Your {KIND_LABEL[kind]} plan. Want both? Add the other side of your account from the dashboard switch.</p>}
      {bought && boughtPlan && <PurchaseTracker p={{ transactionId: String(bought.reference), value: Number(bought.amount_kobo) / 100, currency: bought.currency || "NGN", planId: bought.plan_id, planName: boughtPlan.name, kind: boughtPlan.kind, interval: bought.billing_interval }} />}
      {note && <p role={note[0] ? "status" : "alert"} className={`rounded-2xl px-4 py-3 text-sm ${note[0] ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{note[1]}</p>}
      {flwMode() === "test" && <p className="rounded-2xl bg-steel/10 px-4 py-3 text-sm">Flutterwave is in <b>test mode</b>. Payments here use test cards only and no real money moves.</p>}
      <section className="hq-rise grid gap-8 border-t border-ink/10 pt-8 xl:grid-cols-12 xl:gap-12" style={{ ["--d" as string]: "80ms" }}>
        <div className="xl:col-span-5">
          <p className="eyebrow">Current {KIND_LABEL[kind]} plan</p>
          <h2 className="display mt-3 text-5xl sm:text-6xl">{ent?.name ?? "Free"}</h2>
          <span className={`mt-4 inline-flex rounded-full px-3 py-1 text-sm font-medium ${status === "active" ? "bg-emerald-50 text-emerald-900" : status === "free" ? "bg-steel/10 text-steel" : "bg-amber-50 text-amber-900"}`}>{STATUS_LABEL[status]}</span>
        </div>
        <div className="xl:col-span-7">
          <dl className="divide-y divide-ink/10 border-y border-ink/10 text-sm">
            <div className="flex items-baseline justify-between gap-4 py-3.5"><dt className="text-mist">Price</dt><dd className="num text-right font-medium">{price ? `${naira(price)} / ${ent!.billing_interval === "monthly" ? "month" : "year"}` : "Free"}</dd></div>
            <div className="flex items-baseline justify-between gap-4 py-3.5"><dt className="text-mist">Billing</dt><dd className="text-right font-medium capitalize">{ent?.billing_interval ?? "None"}</dd></div>
            <div className="flex items-baseline justify-between gap-4 py-3.5"><dt className="text-mist">{status === "cancelled" ? "Access until" : status === "expired" ? "Ended" : "Next renewal"}</dt><dd className="text-right font-medium">{ent?.period_end ? new Date(ent.period_end).toLocaleDateString("en-NG", { dateStyle: "long" }) : "—"}</dd></div>
          </dl>
          {status === "cancelled" && <p className="mt-4 text-sm text-mist">Your subscription will not renew. Paid features stay on until the date above; your content is never deleted.</p>}
          {status === "past_due" && <p className="mt-4 text-sm text-amber-900">The last renewal payment failed. Paid features stay on until the date above. Subscribe again below to keep them.</p>}
          {status === "expired" && <p className="mt-4 text-sm text-mist">Your paid plan has ended and free-plan limits apply. Everything you created is still there.</p>}
          {status === "pending_payment" && <p className="mt-4 text-sm text-mist">A payment was started but not completed. Nothing is active until Flutterwave confirms it.</p>}
          <div className="mt-5"><BillingActions kind={kind} status={status} canReactivate={!ent?.recurring} /></div>
        </div>
      </section>
      <section className="hq-rise grid gap-10 border-t border-ink/10 pt-8 lg:grid-cols-2 lg:gap-12" style={{ ["--d" as string]: "160ms" }}>
        <div><p className="text-sm text-mist">{usage.label}</p><p className="display num mt-2 text-5xl">{usage.used}<span className="text-2xl text-mist"> / {usage.limit}</span></p><div className="mt-4 h-1 overflow-hidden rounded-full bg-ink/10" role="presentation"><div className="hq-grow h-full rounded-full bg-steel" style={{ width: `${usage.limit ? Math.min(100, (usage.used / usage.limit) * 100) : 100}%` }} /></div>{usage.used >= usage.limit && <p className="mt-3 text-sm">You are at your plan limit. Choose a plan below for more.</p>}{usage.used > usage.limit && <p className="mt-3 text-sm text-mist">You have more than your current plan allows. Nothing was deleted; you just cannot add more.</p>}</div>
        <div><p className="text-sm text-mist">Custom domain</p><p className="display mt-2 text-3xl">{can(ent, "custom_domain") ? "Included in your plan" : "Paid plans only"}</p><Link href="/hq/billing/domain" className="btn-ghost mt-5">{can(ent, "custom_domain") ? "Manage domain" : "See what is included"}</Link></div>
      </section>
      <section className="space-y-5 border-t border-ink/10 pt-8"><h2 className="display text-3xl">Plans</h2><PlanGrid promos={allPromos.filter((x) => x.kind === kind)} plans={plans as Plan[]} mode="billing" ready={flwReady()} current={{ planId: ent?.sub_plan_id ?? null, interval: ent?.billing_interval ?? null, status }} /></section>
      <section className="border-t border-ink/10 pt-8"><h2 className="display text-3xl">Payment history</h2>
        {!pays?.length ? <p className="mt-4 rounded-2xl border border-dashed border-ink/20 px-5 py-8 text-center text-sm text-mist">No payments yet. When you subscribe, your receipts will appear here.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs uppercase tracking-wider text-mist"><tr><th className="py-2 pr-4 font-medium">Date</th><th className="pr-4 font-medium">Plan</th><th className="pr-4 font-medium">Amount</th><th className="font-medium">Status</th></tr></thead>
          <tbody>{pays.map((p) => <tr key={p.id} className="border-t border-ink/10"><td className="num py-3 pr-4">{new Date(p.created_at).toLocaleDateString("en-NG")}</td><td className="pr-4">{(allPlans as Plan[]).find((x) => x.id === p.plan_id)?.name ?? p.plan_id} ({p.billing_interval})</td><td className="pr-4">{naira(Number(p.amount_kobo))}</td><td className="capitalize">{p.status}{p.failure_reason ? ` · ${p.failure_reason.replace(/_/g, " ")}` : ""}</td></tr>)}</tbody></table></div>}</section>
    </div>
  );
}
