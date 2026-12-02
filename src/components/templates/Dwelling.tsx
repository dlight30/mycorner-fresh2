import EnquiryForm from "../EnquiryForm";
import Lightbox from "./Lightbox";
import Motion from "./Motion";
import { Dusk } from "./DwellingFx";
import { Embeds, TryingBar, d, imgs, meta, socials, src, type TplProps } from "./shared";
import type { Media } from "@/lib/portfolio";

/** Premium · interior designers & residential architects. A quiet, stone-toned layout: a sticky text panel with a materials palette beside full-bleed photography, and an evening-light toggle. Light and dark follow the site setting. */
const font = { fontFamily: 'Futura, "Century Gothic", "Avenir Next", "Trebuchet MS", ui-sans-serif, system-ui, sans-serif' };
const CSS = `[data-dwelling] .dw-img{transition:filter 1.2s ease}[data-dwelling][data-dusk="1"] .dw-img{filter:brightness(.62) saturate(1.15) sepia(.35) hue-rotate(-12deg)}@media (prefers-reduced-motion:reduce){[data-dwelling] .dw-img{transition:none}}`;
const TONES = ["#b9a58a", "#7d8a7a", "#4a4036", "#c4b6a2", "#8a6a3d", "#9aa3a8", "#6b4f3a", "#d8cfc0"];
const tone = (t: string) => { let h = 7; for (const c of t.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TONES[h % TONES.length]; };
const rows = (m: Media[]) => { const o: Media[][] = []; let i = 0; while (i < m.length) { o.push([m[i]]); i++; if (i < m.length) { o.push(m.slice(i, i + 2)); i += 2; } } return o; };
const LN = "border-[#1b1a18]/20 dark:border-[#e6e2da]/20";

export default function Dwelling({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const lead = projects.map(imgs).find((m) => m.length > 0)?.[0];
  return (
    <div id="top" data-tpl data-dwelling data-dusk="0" className={`min-h-screen overflow-x-clip bg-[#dedbd4] text-[#1b1a18] dark:bg-[#161513] dark:text-[#e6e2da] ${trying ? "pt-8" : ""}`} style={{ ...font, ["--curtain" as string]: "#dedbd4" }}>
      <style>{CSS}</style><Motion /><Lightbox /><TryingBar name={trying} sample={sample} />
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-6 text-sm sm:px-8"><a href="#top" className="min-w-0 truncate text-base">{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 items-center gap-5">{projects.length > 0 && <a href="#residences" className="hidden hover:underline sm:inline">Residences</a>}<a href="#contact" className="hover:underline">Enquire</a><Dusk /></nav></header>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-6 sm:px-8 md:grid-cols-12 md:pb-32 md:pt-10">
        <div className="md:col-span-5">
          <p className="tpl-rise text-base opacity-70" style={d(".05s")}>{pf.title}{pf.location ? `, ${pf.location}` : ""}</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(3rem,8.5vw,7.25rem)] font-light leading-[.95] tracking-[-.045em]" style={d(".12s")}>{pf.display_name}</h1>
          {pf.bio && <p className="tpl-rise mt-9 max-w-md whitespace-pre-wrap text-lg font-light leading-[1.7] opacity-85" style={d(".2s")}>{pf.bio}</p>}
          <div className="tpl-rise mt-9 flex flex-wrap gap-3 text-sm" style={d(".28s")}><a href="#contact" className="bg-[#1b1a18] px-7 py-3.5 text-[#dedbd4] transition hover:bg-[#3a3732] dark:bg-[#e6e2da] dark:text-[#161513] dark:hover:bg-white">Discuss a project</a>{projects.length > 0 && <a href="#residences" className={`border ${LN} px-7 py-3.5 transition hover:bg-black/5 dark:hover:bg-white/10`}>See the residences</a>}</div>
        </div>
        <div className="tpl-rise relative md:col-span-7" style={d(".16s")}>
          <span aria-hidden className="absolute -bottom-4 -left-4 h-full w-full bg-[#c9c4b8] dark:bg-[#26241f]" />
          {lead ? <img src={src(lead)} alt={projects[0]?.title ?? pf.display_name} className="dw-img relative aspect-[4/5] w-full object-cover md:aspect-[5/6]" /> : <div aria-hidden className={`relative aspect-[4/5] w-full border ${LN} md:aspect-[5/6]`} />}
        </div>
      </section>

      <section id="residences" className="scroll-mt-6 pb-10">
        {projects.length === 0 && <p className="px-5 py-20 text-center opacity-60">No projects have been added yet.</p>}
        {projects.map((p, i) => { const m = imgs(p); const meta_ = meta({ ...p, tags: [] }); return (
          <article key={p.id} id={`r${i}`} className={`scroll-mt-6 border-t ${LN} px-5 py-16 sm:px-8 md:py-28`}>
            <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-12 md:gap-16">
              <div className="md:col-span-4 md:sticky md:top-8 md:self-start">
                <h2 data-reveal className="break-words text-[clamp(2rem,3.8vw,3.25rem)] font-light leading-[1] tracking-[-.04em]">{p.title}</h2>
                {meta_ && <p data-reveal="fade" className="mt-3 text-base opacity-65">{meta_}</p>}
                {p.description && <p data-reveal className="mt-7 whitespace-pre-wrap text-lg font-light leading-[1.7] opacity-85">{p.description}</p>}
                {p.tags.length > 0 && <div data-reveal className={`mt-8 border-t ${LN} pt-5`}><h3 className="text-sm opacity-60">Materials</h3><ul className="mt-3 grid gap-2">{p.tags.map((t) => <li key={t} className="flex items-center gap-3 text-base"><span aria-hidden className="h-5 w-5 shrink-0 rounded-full border border-black/15 dark:border-white/20" style={{ background: tone(t) }} />{t}</li>)}</ul></div>}
                {p.portfolio_external_links.length > 0 && <p className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-base">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="border-b border-current pb-0.5">{l.label} ↗</a>)}</p>}
                <div className="mt-6 grid gap-4"><Embeds p={p} embeds={embeds} /></div>
              </div>
              <div className="space-y-4 md:col-span-8 md:space-y-6">
                {m.length === 0 && <div aria-hidden className={`aspect-[3/2] w-full border ${LN}`} />}
                {rows(m).map((r) => r.length === 1
                  ? <div key={r[0].id} data-reveal="mask"><img data-lb={`r${i}`} tabIndex={0} src={src(r[0])} alt={p.title} loading="lazy" className="dw-img aspect-[3/2] w-full cursor-zoom-in object-cover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8a6a3d]" /></div>
                  : <div key={r[0].id} className="grid grid-cols-2 gap-4 md:gap-6">{r.map((x) => <div key={x.id} data-reveal="mask"><img data-lb={`r${i}`} tabIndex={0} src={src(x)} alt={p.title} loading="lazy" className="dw-img aspect-[4/5] w-full cursor-zoom-in object-cover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8a6a3d]" /></div>)}</div>)}
              </div>
            </div>
          </article>); })}
      </section>

      <section id="contact" className={`scroll-mt-6 border-t ${LN} px-5 py-24 sm:px-8 md:py-36`}><div className="mx-auto grid max-w-7xl gap-14 md:grid-cols-12">
        <div className="md:col-span-6"><h2 data-reveal className="text-[clamp(2.25rem,5.5vw,4.5rem)] font-light leading-[1] tracking-[-.04em]">Let’s talk about the place you want to live in.</h2>
          <div data-reveal className="mt-9 flex flex-col gap-2 text-lg">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="w-fit border-b border-current">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="w-fit opacity-75">{pf.phone}</a>}</div>
          {links.length > 0 && <p data-reveal className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-base capitalize opacity-75">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="hover:underline">{k}</a>)}</p>}</div>
        <div data-reveal className="md:col-span-6"><div className={`border ${LN} bg-[#e9e6e0] p-6 dark:bg-[#1d1b18] sm:p-8`}>{preview ? <p className="text-sm opacity-65">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div></div>
      </div></section>
      {branding ? <footer className="px-5 pb-10 text-center text-xs opacity-55">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
    </div>
  );
}
