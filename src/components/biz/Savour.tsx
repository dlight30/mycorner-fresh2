import { Brandmark, Buy, ContactLinks, Empty, Footer, Options, Price, Status, TryBar, brandImg, groupItems, imgOf, primaryContact, type BizTplProps } from "./shared";

/** Free · restaurants, cafes, bakeries. A menu book: full-bleed hero, sticky category bar, dotted price leaders. */
export default function Savour({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "Also on the menu"); const cover = brandImg(biz.cover_path); const pc = primaryContact(biz);
  return (
    <div id="top">
      <TryBar name={trying} sample={sample} />
      <header className="relative isolate flex min-h-[78svh] items-end overflow-hidden">
        <div className="bz-accent absolute inset-0 -z-20" style={{ background: "linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 45%, #000))" }}>{cover && <img src={cover} alt="" className="h-full w-full object-cover" />}</div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/35 to-black/25" />
        <div className="mx-auto w-full max-w-5xl px-5 pb-12 pt-32 text-white sm:px-8 sm:pb-16">
          <div className="tpl-rise flex items-center gap-4"><Brandmark b={biz} className="h-16 w-16 rounded-full border-2 border-white/80 text-2xl" /><p className="text-xs uppercase tracking-[.28em] text-white/80">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p></div>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(2.6rem,9vw,6rem)] font-semibold leading-[.95] tracking-[-.02em]" style={{ "--d": ".1s" } as React.CSSProperties}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise mt-5 line-clamp-4 max-w-xl whitespace-pre-line text-lg leading-relaxed text-white/90" style={{ "--d": ".2s" } as React.CSSProperties}>{biz.description}</p>}
          <div className="tpl-rise mt-8 flex flex-wrap gap-3" style={{ "--d": ".3s" } as React.CSSProperties}>
            {items.length > 0 && <a href="#menu" className="bz-btn">View the menu</a>}
            {pc && <a href={pc.href} {...(pc.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="bz-btn-line !border-white/60 !text-white hover:!bg-white/15">{pc.label}</a>}
          </div>
        </div>
      </header>

      <nav aria-label="Menu sections" className="bz-surface sticky top-0 z-30 border-b backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-5 py-3 sm:px-8">
          <a href="#top" className="mr-2 hidden shrink-0 text-sm font-semibold sm:block">{biz.name}</a>
          <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">{groups.filter((g) => g.name).map((g) => <a key={g.id} href={`#c-${g.id}`} className="bz-chip shrink-0 !px-3.5 !py-1.5 text-sm font-medium transition hover:bg-[var(--accent)] hover:text-[var(--on-accent)]">{g.name}</a>)}<a href="#visit" className="bz-chip shrink-0 !px-3.5 !py-1.5 text-sm font-medium">Visit</a></div>
          {pc && <a href={pc.href} {...(pc.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="bz-btn hidden !py-2 sm:inline-flex">{pc.label}</a>}
        </div>
      </nav>

      <main id="menu" className="mx-auto max-w-5xl scroll-mt-16 px-5 py-14 sm:px-8 sm:py-20">
        {items.length === 0 && <Empty text="The menu is coming soon." />}
        <div className="space-y-16">
          {groups.map((g) => (
            <section key={g.id} id={`c-${g.id}`} aria-label={g.name || "Menu"} className="scroll-mt-20">
              {g.name && <div className="mb-8 flex items-center gap-4"><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{g.name}</h2><span className="h-px flex-1 bg-[var(--line)]" /><span className="bz-eyebrow">{g.list.length} {g.list.length === 1 ? "dish" : "dishes"}</span></div>}
              <ul className="grid gap-x-14 gap-y-9 md:grid-cols-2">
                {g.list.map((i) => { const im = imgOf(i)[0]; return (
                  <li key={i.id} className="flex gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><h3 className="min-w-0 text-lg font-semibold leading-snug">{i.name}</h3>{i.featured && <span aria-label="Featured" className="bz-accent-text text-sm">★</span>}<Status i={i} /><span aria-hidden className="mb-1 min-w-6 flex-1 basis-6 self-end border-b border-dotted border-current opacity-30" /><Price i={i} cur={biz.currency} className="shrink-0" /></div>
                      {i.description && <p className="bz-muted mt-1.5 text-sm leading-relaxed">{i.description}</p>}
                      <Options i={i} cur={biz.currency} />
                      <div className="mt-3"><Buy i={i} biz={biz} ordering={ordering} className="bz-btn-line !px-4 !py-2" /></div>
                    </div>
                    {im && <img src={im} alt={i.name} loading="lazy" className="h-24 w-24 shrink-0 rounded-[var(--r-sm)] object-cover sm:h-28 sm:w-28" />}
                  </li>); })}
              </ul>
            </section>))}
        </div>
      </main>

      <section id="visit" className="bz-soft scroll-mt-16 border-t">
        <div className="mx-auto grid max-w-5xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-3 md:py-20">
          <div><p className="bz-eyebrow">Opening hours</p><p className="mt-3 whitespace-pre-line text-lg leading-relaxed">{biz.opening_hours || "Message us for opening times."}</p></div>
          <div><p className="bz-eyebrow">Find us</p><p className="mt-3 text-lg leading-relaxed">{biz.location || "Message us for our location."}</p></div>
          <div><p className="bz-eyebrow">Order or reserve</p><div className="mt-3 flex flex-wrap gap-2"><ContactLinks b={biz} /></div></div>
        </div>
      </section>
      <Footer branding={branding} />
    </div>
  );
}
