import Motion from "../templates/Motion";
import { Consult } from "./PremiumFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, primaryContact, type BizTplProps } from "./shared";

/** Premium · law firms, consultants, advisers, clinics and other professional practices. An authoritative, type-led page: a statement hero with an at-a-glance card, expandable practice areas (native details, so no script), and a consultation request. Works with no photos at all. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
const STEPS: [string, string][] = [["Tell us what you need", "Share the situation in a few lines. We reply with the right next step."], ["We scope and quote", "A clear plan, a fixed fee where we can, and no surprises later."], ["We deliver", "Regular updates and a named contact from first call to final delivery."]];
export default function Counsel({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "Services"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path); const ext = pc?.ext ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const hours = (biz.opening_hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean); const glance: [string, string][] = ([["Based in", biz.location], ["Open", hours[0]], ["Services", items.length ? String(items.length) : ""]] as [string, string | null | undefined][]).filter((r): r is [string, string] => !!r[1]);
  return (
    <div id="top" className="overflow-x-clip">
      <Motion /><TryBar name={trying} sample={sample} />
      <header className="bz-surface sticky top-0 z-30 border-b backdrop-blur"><div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3 sm:px-8"><a href="#top" className="flex min-w-0 items-center gap-3"><Brandmark b={biz} className="h-10 w-10 shrink-0 rounded-[var(--r-sm)] text-base" /><span className="truncate font-semibold tracking-tight">{biz.name}</span></a>
        <nav aria-label="Sections" className="ml-auto flex items-center gap-5 text-sm font-medium">{items.length > 0 && <a href="#services" className="hidden hover:underline sm:block">Services</a>}<a href="#process" className="hidden hover:underline sm:block">Process</a><a href="#consultation" className="bz-btn !py-2">Book a consultation</a></nav></div></header>

      <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-16 pt-14 sm:px-8 md:grid-cols-12 md:pb-24 md:pt-24">
        <div className="md:col-span-8">
          <p className="tpl-rise bz-eyebrow">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-6 break-words text-[clamp(2.75rem,7.5vw,6rem)] font-semibold leading-[.96] tracking-[-.045em]" style={d(".08s")}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise mt-8 max-w-2xl whitespace-pre-line text-xl leading-relaxed" style={d(".16s")}>{biz.description}</p>}
          <div className="tpl-rise mt-10 flex flex-wrap gap-3" style={d(".24s")}><a href="#consultation" className="bz-btn !px-8 !py-3.5">Book a consultation</a>{pc && <a href={pc.href} {...ext} className="bz-btn-line !px-8 !py-3.5">{pc.label === "Call" ? "Call us" : `Message on ${pc.label}`}</a>}</div>
        </div>
        <aside className="tpl-rise md:col-span-4 md:self-end" style={d(".2s")}>{cover ? <img src={cover} alt="" className="mb-5 aspect-[4/3] w-full object-cover [border-radius:var(--r)]" /> : null}
          {glance.length > 0 && <dl className="bz-surface bz-border divide-y px-6">{glance.map(([k, v]) => <div key={k} className="py-4"><dt className="bz-eyebrow">{k}</dt><dd className="mt-1 text-lg font-medium">{v}</dd></div>)}</dl>}</aside>
      </section>

      <section id="services" className="bz-soft scroll-mt-16 border-y"><div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-12 md:gap-14 md:py-24">
        <div className="md:col-span-4"><div className="md:sticky md:top-24"><h2 data-reveal className="text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-[1] tracking-[-.04em]">How we can help</h2><p className="bz-muted mt-4 max-w-xs text-lg leading-relaxed">Open a service to see what it covers and what it costs.</p></div></div>
        <div className="md:col-span-8">
          {items.length === 0 && <Empty text="Our services are coming soon." />}
          <div className="space-y-12">{groups.map((g) => (
            <section key={g.id} aria-label={g.name || "Services"}>
              {g.name && <h3 className="bz-eyebrow mb-3">{g.name}</h3>}
              <div className="border-t">{g.list.map((i) => (
                <details key={i.id} className="group border-b [&[open]_.plus]:rotate-45">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] [&::-webkit-details-marker]:hidden"><span className="min-w-0"><span className="block text-xl font-semibold tracking-tight sm:text-2xl">{i.name}</span>{i.unit_note && <span className="bz-muted mt-1 block text-sm">{i.unit_note}</span>}</span><span className="flex shrink-0 items-center gap-4"><Price i={i} cur={biz.currency} className="hidden text-lg sm:block" /><span aria-hidden className="plus bz-surface grid h-9 w-9 place-items-center rounded-full border text-xl leading-none transition-transform">+</span></span></summary>
                  <div className="pb-8 pr-2 sm:pr-14"><div className="mb-3 flex flex-wrap items-center gap-3 sm:hidden"><Price i={i} cur={biz.currency} className="text-lg" /></div><div className="flex flex-wrap items-center gap-2">{i.featured && <span className="bz-tag bz-tag-warm">Most requested</span>}<Status i={i} /></div>{i.description && <p className="bz-muted mt-3 max-w-xl text-lg leading-relaxed">{i.description}</p>}<Options i={i} cur={biz.currency} /><div className="mt-6"><Buy i={i} biz={biz} ordering={ordering} label="Enquire about this" className="bz-btn !px-7 !py-3" /></div></div>
                </details>))}</div>
            </section>))}</div>
        </div>
      </div></section>

      <section id="process" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 sm:px-8 md:py-28">
        <h2 data-reveal className="text-[clamp(2rem,4.5vw,3.5rem)] font-semibold tracking-[-.04em]">How we work</h2>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">{STEPS.map(([t, x], n) => <li key={t} data-reveal className="border-t-2 border-[var(--accent)] pt-5"><span className="bz-accent-text text-4xl font-semibold tabular-nums">{n + 1}</span><h3 className="mt-3 text-xl font-semibold">{t}</h3><p className="bz-muted mt-2 leading-relaxed">{x}</p></li>)}</ol>
      </section>

      <section id="consultation" className="bz-soft scroll-mt-16 border-t"><div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-28">
        <div className="md:col-span-5"><h2 data-reveal className="text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-[1] tracking-[-.04em]">Book a consultation</h2><p className="bz-muted mt-5 max-w-sm text-lg leading-relaxed">Pick a service, a day and how you would like to meet. We will confirm quickly.</p>
          {hours.length > 0 && <p className="mt-8 whitespace-pre-line text-base"><span className="bz-eyebrow mb-2 block">Hours</span>{hours.join("\n")}</p>}<div className="mt-8 flex flex-wrap gap-2"><ContactLinks b={biz} /></div></div>
        <div data-reveal className="bz-surface bz-border p-6 sm:p-9 md:col-span-7"><Consult name={biz.name} options={items.map((i) => i.name)} c={{ wa: biz.whatsapp || null, email: biz.contact_email, phone: biz.phone, subject: "Consultation request" }} /></div>
      </div></section>
      <Footer branding={branding} />
    </div>
  );
}
