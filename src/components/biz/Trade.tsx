import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, primaryContact, type BizTplProps } from "./shared";

/** Free · consultants, agents, contractors, small businesses. Hairline-ruled grid, numbered offerings, prices and actions on one line. */
const num = (n: number) => String(n).padStart(2, "0");
export default function Trade({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "Other services"); const cover = brandImg(biz.cover_path); const pc = primaryContact(biz); let n = 0;
  const facts: [string, string][] = [["Offerings", items.length ? String(items.length) : "Coming soon"], ["Based in", biz.location || "Available remotely"], ["Hours", biz.opening_hours?.split("\n")[0] || "By appointment"]];
  return (
    <div id="top">
      <TryBar name={trying} sample={sample} />
      <header className="bz-surface sticky top-0 z-30 border-b backdrop-blur"><div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3 sm:px-8">
        <a href="#top" className="flex min-w-0 items-center gap-3"><Brandmark b={biz} className="h-9 w-9 shrink-0 rounded-[var(--r-sm)] text-sm" /><span className="truncate font-semibold">{biz.name}</span></a>
        <nav aria-label="Sections" className="ml-auto hidden gap-6 text-sm sm:flex"><a href="#services" className="hover:underline">Services</a><a href="#contact" className="hover:underline">Contact</a></nav>
        {pc && <a href={pc.href} {...(pc.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="bz-btn ml-auto !py-2 sm:ml-0">{pc.label}</a>}
      </div></header>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-14 pt-12 sm:px-8 md:grid-cols-12 md:pb-20 md:pt-20">
        <div className="md:col-span-7">
          <p className="tpl-rise bz-eyebrow">{biz.category}</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(2.5rem,7vw,5.25rem)] font-semibold leading-[.98] tracking-[-.035em]" style={{ "--d": ".08s" } as React.CSSProperties}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise bz-muted mt-6 max-w-xl whitespace-pre-line text-lg leading-relaxed" style={{ "--d": ".16s" } as React.CSSProperties}>{biz.description}</p>}
          <div className="tpl-rise mt-9 flex flex-wrap gap-3" style={{ "--d": ".24s" } as React.CSSProperties}>{items.length > 0 && <a href="#services" className="bz-btn">See services</a>}<a href="#contact" className="bz-btn-line">Get in touch</a></div>
        </div>
        <div className="tpl-rise md:col-span-5" style={{ "--d": ".2s" } as React.CSSProperties}>
          <div className="relative mx-auto max-w-sm md:mr-0"><span aria-hidden className="absolute -bottom-3 -right-3 h-full w-full border-2 border-[var(--accent)] [border-radius:var(--r)]" />
            <div className="bz-accent relative aspect-[4/5] overflow-hidden [border-radius:var(--r)]">{cover ? <img src={cover} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center p-8 text-center"><Brandmark b={biz} className="h-28 w-28 rounded-full text-5xl" /></div>}</div></div>
        </div>
      </section>

      <dl className="border-y"><div className="mx-auto grid max-w-6xl divide-y px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">{facts.map(([k, v]) => <div key={k} className="py-6 sm:px-6 sm:first:pl-0"><dt className="bz-eyebrow">{k}</dt><dd className="mt-1.5 line-clamp-2 text-xl font-medium">{v}</dd></div>)}</div></dl>

      <main id="services" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 sm:px-8 md:py-24">
        <h2 className="text-[clamp(1.8rem,4vw,3rem)] font-semibold tracking-tight">What we offer</h2>
        {items.length === 0 && <div className="mt-8"><Empty text="Services are coming soon." /></div>}
        <div className="mt-10 space-y-14">
          {groups.map((g) => (
            <section key={g.id} aria-label={g.name || "Services"}>
              {g.name && <p className="bz-eyebrow mb-3">{g.name}</p>}
              <ul className="border-t">{g.list.map((i) => { n += 1; return (
                <li key={i.id} className="grid items-start gap-4 border-b py-7 md:grid-cols-12 md:gap-8">
                  <span className="bz-accent-text font-mono text-sm md:col-span-1" aria-hidden>{num(n)}</span>
                  <div className="md:col-span-6"><div className="flex flex-wrap items-center gap-2"><h3 className="text-xl font-semibold tracking-tight">{i.name}</h3>{i.featured && <span className="bz-tag bz-tag-warm">Popular</span>}<Status i={i} /></div>{i.description && <p className="bz-muted mt-2 leading-relaxed">{i.description}</p>}<Options i={i} cur={biz.currency} /></div>
                  <div className="md:col-span-2 md:text-right"><Price i={i} cur={biz.currency} className="text-lg" /></div>
                  <div className="md:col-span-3 md:text-right"><Buy i={i} biz={biz} ordering={ordering} label={i.kind === "service" ? "Enquire" : undefined} className="bz-btn-line !px-4 !py-2" /></div>
                </li>); })}</ul>
            </section>))}
        </div>
      </main>

      <section id="contact" className="bz-accent scroll-mt-16"><div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24">
        <div className="md:col-span-7"><h2 className="text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-[1.02] tracking-[-.03em]">Let’s talk about what you need.</h2><div className="mt-8 flex flex-wrap gap-2 [&_a]:!border-current [&_a]:!text-[inherit]"><ContactLinks b={biz} /></div></div>
        <div className="md:col-span-5"><p className="text-xs uppercase tracking-[.26em] opacity-70">Hours</p><p className="mt-3 whitespace-pre-line text-lg leading-relaxed">{biz.opening_hours || "By appointment. Message to arrange a time."}</p>{biz.location && <><p className="mt-6 text-xs uppercase tracking-[.26em] opacity-70">Location</p><p className="mt-3 text-lg">{biz.location}</p></>}</div>
      </div></section>
      <Footer branding={branding} />
    </div>
  );
}
