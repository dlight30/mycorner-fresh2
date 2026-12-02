import EnquiryForm from "../EnquiryForm";
import Motion from "./Motion";
import { Embeds, TryingBar, avatar, d, imgs, meta, socials, src, type TplProps } from "./shared";

/** Free · musicians, DJs & performers. Always-dark gig-poster look: a neon-lit hero, a scrolling ticker, a featured release and a grid of cover-art cards, with a bookings section. */
const pad = (n: number) => String(n).padStart(2, "0");
const GRAD = "bg-gradient-to-r from-[#ff2e88] via-[#ff7a30] to-[#ffc43d] bg-clip-text text-transparent";
export default function Stage({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf); const first = projects.flatMap(imgs)[0]; const hero = pic || (first ? src(first) : null);
  const tick = Array.from(new Set([pf.category, pf.title, pf.location, ...projects.flatMap((p) => p.tags ?? [])].filter(Boolean) as string[])).slice(0, 10); const words = tick.length ? tick : [pf.display_name];
  const [feat, ...rest] = projects; const fm = feat ? imgs(feat) : [];
  const Card = ({ p, i }: { p: typeof projects[number]; i: number }) => { const m = imgs(p); return (
    <article id={`p${i}`} data-reveal className="group scroll-mt-6">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-white/5 ring-1 ring-white/10">{m[0] ? <img src={src(m[0])} alt={p.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.06]" /> : <div className="h-full w-full bg-gradient-to-br from-[#ff2e88]/40 to-[#6a3cff]/40" />}
        <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[11px] backdrop-blur">{pad(i + 1)}</span>
        <span aria-hidden className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-[#ff2e88] text-lg text-white opacity-0 shadow-lg transition group-hover:opacity-100 max-md:opacity-100">▶</span></div>
      <h3 className="mt-4 break-words text-xl font-bold uppercase tracking-tight">{p.title}</h3><p className="mt-1 text-sm text-white/55">{meta(p)}</p>
      {p.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-white/70">{p.description}</p>}
      {p.tags?.length > 0 && <p className="mt-3 flex flex-wrap gap-1.5">{p.tags.map((t) => <span key={t} className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] text-white/70">{t}</span>)}</p>}
      {p.portfolio_external_links.length > 0 && <p className="mt-4 flex flex-wrap gap-2">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-medium transition hover:bg-[#ff2e88]">▶ {l.label}</a>)}</p>}
      <Embeds p={p} embeds={embeds} cls="mt-4 rounded-xl" />
    </article>); };
  return (
    <div id="top" data-tpl className={`dark relative min-h-screen overflow-x-clip bg-[#09090c] text-white ${trying ? "pt-8" : ""}`} style={{ fontFamily: '"Arial Narrow", "Helvetica Neue", ui-sans-serif, system-ui, sans-serif' }}>
      <Motion /><TryingBar name={trying} sample={sample} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[90vh] bg-[radial-gradient(50%_55%_at_80%_10%,rgba(255,46,136,.38),transparent),radial-gradient(45%_50%_at_10%_20%,rgba(106,60,255,.32),transparent),radial-gradient(40%_40%_at_55%_60%,rgba(255,170,40,.16),transparent)]" />
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 text-sm font-bold uppercase tracking-[.18em] sm:px-8"><a href="#top" className="min-w-0 truncate">{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 items-center gap-4"><a href="#work" className="hidden hover:text-[#ff7a30] sm:inline">Music</a><a href="#contact" className="rounded-full bg-white px-4 py-1.5 text-black transition hover:bg-[#ffc43d]">Book now</a></nav></header>

      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-5 pb-14 pt-8 sm:px-8 md:grid-cols-12 md:pb-24 md:pt-14">
        <div className="md:col-span-7">
          <p className="tpl-rise inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1 text-xs font-bold uppercase tracking-[.22em] text-white/80"><span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-[#ff2e88]" />{pf.category || "Live"}{pf.location ? ` · ${pf.location}` : ""}</p>
          <h1 className={`tpl-rise mt-6 break-words text-[clamp(3.25rem,13vw,10rem)] font-black uppercase leading-[.84] tracking-[-.04em] ${GRAD}`} style={d(".08s")}>{pf.display_name}</h1>
          <p className="tpl-rise mt-6 text-[clamp(1.2rem,2.6vw,2rem)] font-bold uppercase tracking-wide text-white/90" style={d(".16s")}>{pf.title}</p>
          {pf.bio && <p className="tpl-rise mt-5 max-w-xl whitespace-pre-wrap text-lg leading-relaxed text-white/70" style={d(".24s")}>{pf.bio}</p>}
          <div className="tpl-rise mt-8 flex flex-wrap gap-3" style={d(".3s")}><a href="#contact" className="rounded-full bg-[#ff2e88] px-7 py-3.5 text-sm font-bold uppercase tracking-wider transition hover:scale-[1.04]">Book for your event</a>{projects.length > 0 && <a href="#work" className="rounded-full border border-white/30 px-7 py-3.5 text-sm font-bold uppercase tracking-wider transition hover:bg-white/10">Listen</a>}</div>
        </div>
        <div className="tpl-rise md:col-span-5" style={d(".2s")}>{hero ? <div className="relative mx-auto max-w-md"><div aria-hidden className="absolute -inset-3 rotate-3 rounded-[2rem] bg-gradient-to-br from-[#ff2e88] to-[#6a3cff] opacity-70 blur-sm" /><img src={hero} alt={pf.display_name} className="relative aspect-[4/5] w-full rounded-[1.75rem] object-cover ring-1 ring-white/25" /></div> : <div aria-hidden className="mx-auto aspect-square max-w-sm rounded-full bg-[conic-gradient(from_0deg,#ff2e88,#6a3cff,#ffc43d,#ff2e88)] opacity-80" />}</div>
      </section>

      <div aria-hidden className="relative z-10 overflow-hidden border-y border-white/15 bg-black/40 py-3 text-white/70"><div className="bz-marquee text-sm font-bold uppercase tracking-[.3em]">{[0, 1].map((k) => <div key={k} className="flex shrink-0">{[...words, ...words, ...words].map((w, n) => <span key={`${k}-${n}`} className="px-6">{w} <span className="text-[#ff2e88]">✦</span></span>)}</div>)}</div></div>

      <main id="work" className="relative z-10 mx-auto max-w-7xl scroll-mt-6 px-5 py-16 sm:px-8 md:py-24">
        <div className="mb-10 flex items-end justify-between gap-4"><h2 data-reveal className="text-[clamp(2.25rem,7vw,5rem)] font-black uppercase leading-none tracking-[-.04em]">Releases &amp; sets</h2><p data-reveal="fade" className="font-mono text-sm text-white/50">{pad(projects.length)} tracks</p></div>
        {projects.length === 0 && <p className="text-white/60">No projects have been added yet.</p>}
        {feat && <article id="p0" data-reveal className="mb-14 grid scroll-mt-6 gap-8 rounded-[2rem] border border-white/10 bg-white/[.04] p-5 sm:p-8 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-6"><div className="overflow-hidden rounded-2xl bg-white/5">{fm[0] ? <img src={src(fm[0])} alt={feat.title} className="aspect-square w-full object-cover" /> : <div className="aspect-square bg-gradient-to-br from-[#ff2e88]/40 to-[#6a3cff]/40" />}</div></div>
          <div className="flex flex-col justify-center md:col-span-6"><p className="font-mono text-xs uppercase tracking-[.25em] text-[#ffc43d]">Latest · {meta(feat)}</p><h3 className="mt-3 break-words text-[clamp(2rem,4.5vw,3.75rem)] font-black uppercase leading-[.95] tracking-[-.03em]">{feat.title}</h3>
            {feat.description && <p className="mt-5 whitespace-pre-wrap text-lg leading-relaxed text-white/70">{feat.description}</p>}
            {feat.tags?.length > 0 && <p className="mt-5 flex flex-wrap gap-2">{feat.tags.map((t) => <span key={t} className="rounded-full border border-white/20 px-3 py-1 text-xs">{t}</span>)}</p>}
            {feat.portfolio_external_links.length > 0 && <p className="mt-6 flex flex-wrap gap-2">{feat.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#ff2e88] px-5 py-2.5 text-sm font-bold transition hover:brightness-110">▶ {l.label}</a>)}</p>}
            <Embeds p={feat} embeds={embeds} cls="mt-6 rounded-xl" />
            {fm.length > 1 && <div className="mt-6 flex gap-2">{fm.slice(1, 5).map((x) => <img key={x.id} src={src(x)} alt="" loading="lazy" className="h-14 w-14 rounded-lg object-cover ring-1 ring-white/20" />)}</div>}</div>
        </article>}
        {rest.length > 0 && <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{rest.map((p, i) => <Card key={p.id} p={p} i={i + 1} />)}</div>}
      </main>

      <section id="contact" className="relative z-10 scroll-mt-6 border-t border-white/15 bg-gradient-to-b from-[#1a0b2a] to-[#09090c]"><div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24">
        <div className="md:col-span-7"><p data-reveal="fade" className="font-mono text-xs uppercase tracking-[.3em] text-[#ffc43d]">Bookings &amp; collaborations</p><h2 data-reveal className={`mt-4 text-[clamp(2.5rem,8vw,6.5rem)] font-black uppercase leading-[.88] tracking-[-.04em] ${GRAD}`}>Let’s make some noise.</h2>
          <div data-reveal className="mt-8 space-y-1 text-lg font-semibold">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="block w-fit underline decoration-[#ff2e88] decoration-2 underline-offset-4">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="block w-fit text-white/70">{pf.phone}</a>}</div>
          {links.length > 0 && <div data-reveal className="mt-6 flex flex-wrap gap-2">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/25 px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition hover:bg-white hover:text-black">{k}</a>)}</div>}</div>
        <div data-reveal className="md:col-span-5"><div className="rounded-3xl border border-white/15 bg-black/40 p-5 backdrop-blur">{preview ? <p className="text-sm text-white/60">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div></div>
      </div></section>
      {branding ? <footer className="relative z-10 pb-10 text-center text-xs text-white/40">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
    </div>
  );
}
