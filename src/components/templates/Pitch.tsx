import EnquiryForm from "../EnquiryForm";
import Lightbox from "./Lightbox";
import Motion from "./Motion";
import { Embeds, TryingBar, d, imgs, meta, socials, src, type TplProps } from "./shared";

/** Premium · creative agencies & studios. Case studies that stack: each project fills the screen in its own colour and the next slides over it. Capabilities are counted from the real work. Stacking applies from tablet up; phones get plain colour bands. */
const font = { fontFamily: '"Neue Haas Grotesk Display Pro", "Helvetica Neue", Helvetica, Arial, ui-sans-serif, system-ui, sans-serif' };
const HUES: [string, string][] = [["#1b1bff", "#ffffff"], ["#ffd9e6", "#2a0a14"], ["#0d0d0d", "#ffffff"], ["#c8e6dc", "#0a2a22"], ["#ffb36b", "#2a1200"], ["#e5e5e5", "#111111"]];

export default function Pitch({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const counts = new Map<string, number>();
  projects.forEach((p) => new Set(p.tags.map((t) => t.trim()).filter(Boolean)).forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
  const skills = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8);
  return (
    <div id="top" data-tpl className={`min-h-screen overflow-x-clip bg-white text-[#0a0a0a] dark:bg-[#0a0a0a] dark:text-white ${trying ? "pt-8" : ""}`} style={{ ...font, ["--curtain" as string]: "#ffffff" }}>
      <Motion /><Lightbox /><TryingBar name={trying} sample={sample} />
      <header className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-6 text-base font-medium sm:px-8"><a href="#top" className="min-w-0 truncate">{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 gap-6">{projects.length > 0 && <a href="#work" className="hover:underline">Work</a>}<a href="#contact" className="hover:underline">Contact</a></nav></header>

      <section className="mx-auto max-w-[1500px] px-5 pb-20 pt-10 sm:px-8 md:pb-32 md:pt-20">
        <h1 className="tpl-rise break-words text-[clamp(3.5rem,14vw,13rem)] font-bold leading-[.85] tracking-[-.06em]" style={d(".05s")}>{pf.display_name}</h1>
        <div className="mt-12 grid gap-8 md:grid-cols-12 md:gap-12">
          <p className="tpl-rise text-[clamp(1.5rem,3vw,2.6rem)] font-medium leading-[1.1] tracking-[-.03em] md:col-span-7" style={d(".14s")}>{pf.title}{pf.location ? `, ${pf.location}` : ""}</p>
          {pf.bio && <p className="tpl-rise whitespace-pre-wrap text-lg leading-relaxed opacity-75 md:col-span-5" style={d(".2s")}>{pf.bio}</p>}
        </div>
      </section>

      {skills.length > 0 && <section aria-label="Capabilities" className="border-t border-current/20"><div className="mx-auto max-w-[1500px] px-5 py-14 sm:px-8 md:py-24">
        <h2 data-reveal="fade" className="mb-8 text-lg font-medium opacity-60">What we do</h2>
        <ul>{skills.map(([t, n]) => <li key={t} data-reveal className="flex items-baseline justify-between gap-6 border-t border-current/20 py-2 md:py-3"><span className="min-w-0 break-words text-[clamp(2.25rem,7.5vw,6.5rem)] font-bold leading-[1] tracking-[-.05em]">{t}</span><span className="shrink-0 text-lg tabular-nums opacity-60">{n} {n === 1 ? "project" : "projects"}</span></li>)}</ul>
      </div></section>}

      <section id="work" className="scroll-mt-6">
        {projects.length === 0 && <p className="px-5 py-24 text-center opacity-60">No projects have been added yet.</p>}
        {projects.map((p, i) => { const m = imgs(p); const [bg, ink] = HUES[i % HUES.length]; return (
          <article key={p.id} id={`c${i}`} className="relative md:sticky md:top-0 md:h-[100svh] md:overflow-hidden" style={{ background: bg, color: ink, zIndex: Math.min(i + 1, 40) }}>
            <div className="mx-auto grid h-full max-w-[1500px] gap-8 px-5 py-14 sm:px-8 md:grid-cols-12 md:items-center md:gap-14 md:py-10">
              <div className="md:col-span-5 md:max-h-full md:overflow-y-auto md:py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <p className="text-base font-medium opacity-70">{meta(p)}</p>
                <h2 className="mt-4 break-words text-[clamp(2.5rem,6vw,5.5rem)] font-bold leading-[.92] tracking-[-.05em]">{p.title}</h2>
                {p.description && <p className="mt-6 max-w-lg whitespace-pre-wrap text-lg leading-relaxed opacity-85">{p.description}</p>}
                {p.tags.length > 0 && <p className="mt-6 flex flex-wrap gap-2 text-sm font-medium">{p.tags.map((t) => <span key={t} className="rounded-full border border-current px-3.5 py-1.5">{t}</span>)}</p>}
                <div className="mt-6 grid gap-4"><Embeds p={p} embeds={embeds} />{p.portfolio_external_links.length > 0 && <p className="flex flex-wrap gap-3 text-base font-medium">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="border-b-2 border-current pb-0.5">{l.label} ↗</a>)}</p>}</div>
              </div>
              <div className="md:col-span-7">
                {m[0] ? <img data-lb={`c${i}`} tabIndex={0} src={src(m[0])} alt={p.title} loading="lazy" className="aspect-[4/3] w-full cursor-zoom-in object-cover md:aspect-auto md:h-[min(58svh,44vw)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-current" /> : <div aria-hidden className="aspect-[4/3] w-full border-2 border-current/40 md:aspect-auto md:h-[min(58svh,44vw)]" />}
                {m.length > 1 && <div className="mt-3 grid grid-cols-3 gap-3">{m.slice(1, 4).map((x, k) => <img key={x.id} data-lb={`c${i}`} tabIndex={0} src={src(x)} alt={`${p.title}, image ${k + 2}`} loading="lazy" className="aspect-[4/3] w-full cursor-zoom-in object-cover md:aspect-[16/9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current" />)}</div>}
                {m.length > 4 && <div className="hidden" aria-hidden>{m.slice(4).map((x) => <img key={x.id} data-lb={`c${i}`} src={src(x)} alt="" loading="lazy" />)}</div>}
              </div>
            </div>
          </article>); })}
      </section>

      <section id="contact" className="relative scroll-mt-0 bg-[#1b1bff] px-5 py-24 text-white sm:px-8 md:py-40" style={{ zIndex: Math.min(projects.length + 2, 45) }}><div className="mx-auto grid max-w-[1500px] gap-14 md:grid-cols-12">
        <div className="md:col-span-7"><h2 data-reveal className="text-[clamp(3rem,9.5vw,9rem)] font-bold leading-[.88] tracking-[-.055em]">Start a project</h2>
          <div data-reveal className="mt-10 flex flex-col gap-2 text-xl font-medium">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="w-fit border-b-2 border-white">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="w-fit">{pf.phone}</a>}</div>
          {links.length > 0 && <p data-reveal className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-lg font-medium capitalize">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="hover:underline">{k}</a>)}</p>}</div>
        <div data-reveal className="md:col-span-5"><div className="bg-white p-6 text-[#0a0a0a] dark:bg-[#0a0a0a] dark:text-white sm:p-8">{preview ? <p className="text-sm opacity-70">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div></div>
      </div></section>
      {branding ? <footer className="relative bg-[#1b1bff] px-5 pb-10 text-center text-xs text-white/70" style={{ zIndex: Math.min(projects.length + 2, 45) }}>Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="relative h-6 bg-[#1b1bff]" />}
    </div>
  );
}
