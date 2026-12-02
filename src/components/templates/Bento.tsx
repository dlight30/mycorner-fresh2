import EnquiryForm from "../EnquiryForm";
import BentoFx from "./BentoFx";
import Motion from "./Motion";
import { Embeds, TryingBar, avatar, d, imgs, meta, socials, src, type TplProps } from "./shared";

/** Premium · agencies, personal brands, creators, marketers, developers. A bento grid on a dark aurora: spotlight tiles, a stats tile and a skills cloud built from the real projects. */
const SPAN = ["md:col-span-7", "md:col-span-5", "md:col-span-4", "md:col-span-4", "md:col-span-4", "md:col-span-5", "md:col-span-7"];
const TILE = "relative overflow-hidden rounded-[28px] border border-white/10 bg-white/[.04] backdrop-blur-sm";
export default function Bento({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf);
  const years = projects.map((p) => (p.project_date ? new Date(p.project_date).getFullYear() : null)).filter((y): y is number => !!y);
  const tags = Array.from(new Set(projects.flatMap((p) => p.tags ?? []))).slice(0, 16); const cats = new Set(projects.map((p) => p.category).filter(Boolean));
  const stats: [string, string][] = [[String(projects.length), projects.length === 1 ? "project" : "projects"], [String(projects.reduce((n, p) => n + p.portfolio_media.length, 0)), "images"], [years.length ? (Math.min(...years) === Math.max(...years) ? String(years[0]) : `${Math.min(...years)}–${String(Math.max(...years)).slice(2)}`) : "—", "active"], [String(cats.size || "—"), cats.size === 1 ? "discipline" : "disciplines"]];
  return (
    <div id="top" data-tpl className={`dark relative min-h-screen overflow-x-clip bg-[#07080b] text-white ${trying ? "pt-8" : ""}`} style={{ fontFamily: '"Inter", ui-sans-serif, system-ui, "Segoe UI", sans-serif' }}>
      <Motion /><BentoFx /><TryingBar name={trying} sample={sample} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[70vh] bg-[radial-gradient(45%_55%_at_15%_10%,rgba(124,92,255,.35),transparent),radial-gradient(40%_50%_at_85%_5%,rgba(0,214,170,.22),transparent),radial-gradient(40%_40%_at_60%_40%,rgba(255,92,138,.14),transparent)]" />
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-6 text-sm sm:px-8"><a href="#top" className="min-w-0 truncate font-semibold tracking-tight">{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 items-center gap-4 text-white/70 sm:gap-5"><a href="#work" className="hover:text-white">Work</a><a href="#contact" className="rounded-full bg-[#ffffff] px-4 py-1.5 font-medium text-black transition hover:bg-[#ffffff]/85">Contact</a></nav></header>

      <main className="relative z-10 mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <div className="grid gap-4 md:grid-cols-12">
          <section data-spot className={`${TILE} tpl-rise p-7 sm:p-10 md:col-span-8 md:row-span-2`} style={d(".05s")}>
            <div className="flex items-start gap-5">{pic && <img src={pic} alt={pf.display_name} className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-1 ring-white/20 sm:h-24 sm:w-24" />}<div><p className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-xs text-white/70"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#00d6aa]" />{pf.category || "Portfolio"}{pf.location ? ` · ${pf.location}` : ""}</p></div></div>
            <h1 className="mt-8 break-words text-[clamp(2.4rem,7vw,5.5rem)] font-semibold leading-[.95] tracking-[-.045em]">{pf.display_name}</h1>
            <p className="mt-3 bg-gradient-to-r from-[#b6a2ff] via-[#7cf0d4] to-[#ff9bbd] bg-clip-text text-[clamp(1.2rem,2.6vw,2rem)] font-medium tracking-tight text-transparent">{pf.title}</p>
            {pf.bio && <p className="mt-6 max-w-2xl whitespace-pre-wrap text-lg leading-relaxed text-white/75">{pf.bio}</p>}
            <div className="mt-8 flex flex-wrap gap-3"><a href="#contact" className="rounded-full bg-[#ffffff] px-6 py-3 text-sm font-semibold text-black transition hover:scale-[1.03]">Start a project</a>{projects.length > 0 && <a href="#work" className="rounded-full border border-white/25 px-6 py-3 text-sm font-medium transition hover:bg-white/10">View work</a>}</div>
          </section>
          <section data-spot aria-label="At a glance" className={`${TILE} tpl-rise grid grid-cols-2 gap-px bg-white/10 md:col-span-4`} style={d(".12s")}>{stats.map(([v, l]) => <div key={l} className="bg-[#0b0c11] p-5 sm:p-6"><p className="text-3xl font-semibold tracking-tight sm:text-4xl">{v}</p><p className="mt-1 text-xs uppercase tracking-[.18em] text-white/50">{l}</p></div>)}</section>
          <section data-spot className={`${TILE} tpl-rise p-6 md:col-span-4`} style={d(".18s")}><p className="text-xs uppercase tracking-[.2em] text-white/50">Skills and tools</p>{tags.length ? <p className="mt-4 flex flex-wrap gap-2">{tags.map((t) => <span key={t} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm">{t}</span>)}</p> : <p className="mt-4 text-sm text-white/50">Add tags to your projects and they appear here.</p>}</section>
        </div>

        {tags.length > 3 && <div aria-hidden className="my-10 overflow-hidden border-y border-white/10 py-4 text-white/40"><div className="bz-marquee text-2xl font-semibold tracking-tight">{[0, 1].map((k) => <div key={k} className="flex shrink-0">{[...tags, ...tags].map((t, n) => <span key={`${k}-${n}`} className="px-6">{t} <span className="text-[#7cf0d4]">/</span></span>)}</div>)}</div></div>}

        <section id="work" aria-label="Work" className="scroll-mt-6 pt-10"><h2 data-reveal className="mb-6 text-sm uppercase tracking-[.22em] text-white/50">Selected work</h2>
          {projects.length === 0 && <p className={`${TILE} p-8 text-white/60`}>No projects have been added yet.</p>}
          <div className="grid gap-4 md:grid-cols-12">
            {projects.map((p, i) => { const m = imgs(p); return (
              <article key={p.id} data-spot data-reveal className={`${TILE} group flex flex-col ${SPAN[i % SPAN.length]}`}>
                {m[0] ? <div className="overflow-hidden"><img src={src(m[0])} alt={p.title} loading="lazy" className={`w-full object-cover transition duration-700 group-hover:scale-[1.05] ${i % SPAN.length < 2 || i % SPAN.length > 4 ? "aspect-[16/10]" : "aspect-[4/3]"}`} /></div> : <div className="aspect-[16/10] bg-gradient-to-br from-white/10 to-transparent" />}
                {m.length > 1 && <div className="flex gap-2 px-4 pt-4">{m.slice(1, 5).map((x) => <img key={x.id} src={src(x)} alt="" loading="lazy" className="h-12 w-12 rounded-lg object-cover ring-1 ring-white/15" />)}</div>}
                <div className="flex flex-1 flex-col p-5 sm:p-6"><div className="flex items-start justify-between gap-3"><h3 className="text-xl font-semibold tracking-tight">{p.title}</h3>{p.featured && <span className="shrink-0 rounded-full bg-[#7cf0d4]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#7cf0d4]">Featured</span>}</div>
                  <p className="mt-1 text-sm text-white/50">{meta(p)}</p>{p.description && <p className="mt-3 whitespace-pre-wrap leading-relaxed text-white/75">{p.description}</p>}
                  {p.tags?.length > 0 && <p className="mt-4 flex flex-wrap gap-1.5">{p.tags.map((t) => <span key={t} className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/70">{t}</span>)}</p>}
                  {p.portfolio_external_links.length > 0 && <p className="mt-auto flex flex-wrap gap-2 pt-5">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-3 py-1 text-sm transition hover:bg-[#ffffff] hover:text-black">{l.label} ↗</a>)}</p>}
                  <Embeds p={p} embeds={embeds} cls="mt-4 rounded-2xl" /></div>
              </article>); })}
          </div>
        </section>

        <section id="contact" data-spot className={`${TILE} mt-4 scroll-mt-6 grid gap-10 p-7 sm:p-10 md:grid-cols-12`}>
          <div className="md:col-span-6"><h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-[1] tracking-[-.035em]">Have something in mind?</h2><div data-reveal className="mt-6 space-y-1 text-lg">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="block w-fit underline decoration-white/30 underline-offset-4 hover:decoration-white">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="block w-fit text-white/70">{pf.phone}</a>}</div>
            {links.length > 0 && <div data-reveal className="mt-6 flex flex-wrap gap-2">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-4 py-1.5 text-sm capitalize transition hover:bg-[#ffffff] hover:text-black">{k}</a>)}</div>}</div>
          <div data-reveal className="md:col-span-6">{preview ? <p className="text-sm text-white/60">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div>
        </section>
      </main>
      {branding ? <footer className="relative z-10 pb-10 text-center text-xs text-white/40">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
    </div>
  );
}
