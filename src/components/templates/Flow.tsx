import EnquiryForm from "../EnquiryForm";
import Lightbox from "./Lightbox";
import Motion from "./Motion";
import { Compare, Rail } from "./FlowFx";
import { Embeds, TryingBar, d, imgs, meta, socials, src, type TplProps } from "./shared";

/** Premium · UI/UX & product designers. A case-study layout: a sticky project rail that follows your scroll, browser and phone frames for the screens, and a slider to compare two versions. Light and dark follow the site setting. */
const font = { fontFamily: '"SF Pro Display", "Segoe UI Variable Display", "Inter", ui-sans-serif, system-ui, sans-serif' };
const ACC = "text-[#e11d74] dark:text-[#ff5fa2]";
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function Browser({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_28px_60px_-32px_rgba(20,21,26,.5)] dark:border-white/10 dark:bg-[#171923]"><div className="flex items-center gap-3 border-b border-black/10 px-4 py-3 dark:border-white/10"><span aria-hidden className="flex gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><i className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><i className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /></span><span className="min-w-0 flex-1 truncate rounded-full bg-black/5 px-3 py-1 text-xs opacity-70 dark:bg-white/10">{slug(title) || "prototype"}.app</span></div>{children}</div>;
}

export default function Flow({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const lead = projects.map(imgs).find((m) => m.length > 0) ?? []; const rail = projects.map((p, i) => ({ id: `f${i}`, title: p.title }));
  return (
    <div id="top" data-tpl className={`min-h-screen overflow-x-clip bg-[#f3f4f6] text-[#14151a] dark:bg-[#0c0d12] dark:text-[#eceef4] ${trying ? "pt-8" : ""}`} style={{ ...font, ["--curtain" as string]: "#f3f4f6" }}>
      <Motion /><Lightbox /><TryingBar name={trying} sample={sample} />
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-6 text-sm font-medium sm:px-8"><a href="#top" className="min-w-0 truncate">{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 gap-6">{projects.length > 0 && <a href="#cases" className="hover:underline">Case studies</a>}<a href="#contact" className="hover:underline">Contact</a></nav></header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-6 sm:px-8 md:grid-cols-12 md:pb-28 md:pt-12">
        <div className="md:col-span-6">
          <p className={`tpl-rise text-lg font-semibold ${ACC}`} style={d(".04s")}>{pf.title}{pf.location ? `, ${pf.location}` : ""}</p>
          <h1 className="tpl-rise mt-4 break-words text-[clamp(3rem,9vw,7.5rem)] font-bold leading-[.92] tracking-[-.05em]" style={d(".1s")}>{pf.display_name}</h1>
          {pf.bio && <p className="tpl-rise mt-8 max-w-lg whitespace-pre-wrap text-lg leading-relaxed opacity-80" style={d(".18s")}>{pf.bio}</p>}
          <div className="tpl-rise mt-9 flex flex-wrap gap-3 text-sm font-semibold" style={d(".26s")}><a href="#contact" className="rounded-full bg-[#14151a] px-7 py-3.5 text-white transition hover:bg-[#2d3040] dark:bg-white dark:text-[#14151a] dark:hover:bg-[#dfe2ee]">Work with me</a>{projects.length > 0 && <a href="#cases" className="rounded-full border border-current/30 px-7 py-3.5 transition hover:bg-black/5 dark:hover:bg-white/10">See the case studies</a>}</div>
        </div>
        <div className="tpl-rise relative md:col-span-6" style={d(".16s")}>
          {lead[0] ? <Browser title={projects[0]?.title ?? "prototype"}><img src={src(lead[0])} alt={projects[0]?.title ?? pf.display_name} className="aspect-[16/10] w-full object-cover" /></Browser> : <div aria-hidden className="aspect-[16/10] w-full rounded-2xl border border-current/20" />}
          {lead[2] && <img src={src(lead[2])} alt="" className="absolute -bottom-6 -right-2 hidden aspect-[9/19] w-1/4 rounded-[1.6rem] border-[6px] border-[#14151a] object-cover shadow-2xl dark:border-[#2b2e3a] sm:block" />}
        </div>
      </section>

      <div id="cases" className="mx-auto max-w-7xl scroll-mt-6 px-5 pb-10 sm:px-8 md:grid md:grid-cols-[13rem_minmax(0,1fr)] md:gap-12">
        {projects.length > 1 && <div className="sticky top-0 z-30 -mx-5 mb-6 bg-[#f3f4f6]/90 px-5 py-3 backdrop-blur dark:bg-[#0c0d12]/90 md:top-6 md:z-auto md:mx-0 md:mb-0 md:self-start md:bg-transparent md:p-0 md:backdrop-blur-none"><Rail items={rail} /></div>}
        <div className={`min-w-0 space-y-20 md:space-y-32 ${projects.length > 1 ? "" : "md:col-span-2"}`}>
          {projects.length === 0 && <p className="py-20 text-center opacity-60 md:col-span-2">No projects have been added yet.</p>}
          {projects.map((p, i) => { const m = imgs(p); const phones = m.slice(2); const chips = [p.role, p.category].filter(Boolean) as string[]; return (
            <section key={p.id} id={`f${i}`} className="scroll-mt-20 md:scroll-mt-6">
              <h2 data-reveal className="break-words text-[clamp(2rem,4.5vw,3.75rem)] font-bold leading-[.98] tracking-[-.04em]">{p.title}</h2>
              <p data-reveal="fade" className="mt-3 flex flex-wrap gap-2 text-sm">{chips.map((c) => <span key={c} className="rounded-full bg-white px-3.5 py-1.5 font-medium dark:bg-white/10">{c}</span>)}{p.project_date && <span className="rounded-full px-1 py-1.5 opacity-60">{meta({ ...p, category: null, role: null })}</span>}</p>
              {p.description && <p data-reveal className="mt-6 max-w-2xl whitespace-pre-wrap text-lg leading-relaxed opacity-85">{p.description}</p>}
              {p.tags.length > 0 && <p data-reveal="fade" className={`mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold ${ACC}`}>{p.tags.map((t) => <span key={t}>{t}</span>)}</p>}
              {m[0] && <div data-reveal className="mt-8"><Browser title={p.title}>{m[1] ? <Compare a={src(m[0])} b={src(m[1])} title={p.title} /> : <img data-lb={`f${i}`} tabIndex={0} src={src(m[0])} alt={p.title} loading="lazy" className="aspect-[16/10] w-full cursor-zoom-in object-cover" />}</Browser>{m[1] && <p className="mt-3 text-sm opacity-60">Drag the handle, or use the arrow keys, to compare the first two screens.</p>}</div>}
              {phones.length > 0 && <div data-reveal className="-mx-5 mt-8 flex snap-x gap-4 overflow-x-auto px-5 pb-3 sm:mx-0 sm:px-0">{phones.map((x, k) => <img key={x.id} data-lb={`f${i}`} tabIndex={0} src={src(x)} alt={`${p.title}, screen ${k + 3}`} loading="lazy" className="aspect-[9/19] w-40 shrink-0 cursor-zoom-in snap-center rounded-[1.7rem] border-[6px] border-[#14151a] object-cover shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d74] dark:border-[#2b2e3a] sm:w-48" />)}</div>}
              <div className="mt-6 grid gap-4"><Embeds p={p} embeds={embeds} cls="rounded-2xl" />{p.portfolio_external_links.length > 0 && <p className="flex flex-wrap gap-3 text-sm font-semibold">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-white px-5 py-2.5 transition hover:bg-white/70 dark:bg-white/10 dark:hover:bg-white/15">{l.label} ↗</a>)}</p>}</div>
            </section>); })}
        </div>
      </div>

      <section id="contact" className="scroll-mt-6 px-4 pb-16 pt-10 sm:px-8 md:pb-28"><div className="mx-auto max-w-7xl rounded-[2rem] bg-[#14151a] p-6 text-white dark:bg-[#171923] sm:p-12"><div className="grid gap-12 md:grid-cols-12">
        <div className="md:col-span-6"><h2 data-reveal className="text-[clamp(2.25rem,5.5vw,4.5rem)] font-bold leading-[.96] tracking-[-.04em]">Have a product that needs to feel simple?</h2>
          <div data-reveal className="mt-8 flex flex-col gap-2 text-lg font-medium">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="w-fit border-b border-white/50">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="w-fit opacity-80">{pf.phone}</a>}</div>
          {links.length > 0 && <p data-reveal className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-base font-medium capitalize opacity-80">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="hover:underline">{k}</a>)}</p>}</div>
        <div data-reveal className="md:col-span-6"><div className="rounded-3xl bg-white p-6 text-[#14151a] dark:bg-[#0c0d12] dark:text-[#eceef4]">{preview ? <p className="text-sm opacity-70">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div></div>
      </div></div></section>
      {branding ? <footer className="px-5 pb-10 text-center text-xs opacity-55">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
    </div>
  );
}
