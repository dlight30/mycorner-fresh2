import EnquiryForm from "../EnquiryForm";
import Lightbox from "./Lightbox";
import Motion from "./Motion";
import { Embeds, TryingBar, avatar, d, imgs, socials, src, type TplProps } from "./shared";
import type { Media, Project } from "@/lib/portfolio";

/** Premium · wedding photographers. Every wedding is laid out as album spreads: facing pages with a soft spine, a pearl mat around each photo, and click-to-enlarge. Light and dark follow the site setting. */
const serif = { fontFamily: '"Bodoni 72", "Bodoni MT", Didot, "Playfair Display", "Times New Roman", serif' };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const when = (p: Project) => { if (!p.project_date) return null; const t = new Date(p.project_date); return Number.isNaN(t.getTime()) ? null : `${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}`; };
const LN = "border-[#14202b]/15 dark:border-[#e9edf1]/15";
const PAGE = "bg-white dark:bg-[#17212b]";
const chunks = (m: Media[]) => { const o: Media[][] = []; for (let i = 0; i < m.length; i += 3) o.push(m.slice(i, i + 3)); return o; };
const Pic = ({ m, alt, g, cls }: { m: Media; alt: string; g: string; cls: string }) => <img data-lb={g} tabIndex={0} src={src(m)} alt={alt} loading="lazy" className={`cursor-zoom-in object-cover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a6f55] ${cls}`} />;

function Spread({ items, flip, g, title, at }: { items: Media[]; flip: boolean; g: string; title: string; at: number }) {
  const alt = (k: number) => `${title}, photo ${at + k + 1}`; const [a, b, c] = items;
  return (
    <div data-reveal className="relative mx-auto grid max-w-6xl shadow-[0_30px_60px_-34px_rgba(20,32,43,.4)] md:grid-cols-2">
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 z-10 hidden w-14 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/[.09] to-transparent md:block" />
      <div className={`${PAGE} p-3 sm:p-6 ${!b ? "md:col-span-2" : flip ? "md:order-2" : ""}`}><Pic m={a} alt={alt(0)} g={g} cls={`w-full ${b ? "aspect-[4/5]" : "aspect-[4/3]"}`} /></div>
      {b && <div className={`${PAGE} p-3 sm:p-6 ${c ? "aspect-[4/5] md:aspect-auto" : ""} ${flip ? "md:order-1" : ""}`}>
        {c ? <div className="grid h-full grid-rows-2 gap-3 sm:gap-6"><div className="min-h-0 overflow-hidden"><Pic m={b} alt={alt(1)} g={g} cls="h-full w-full" /></div><div className="min-h-0 overflow-hidden"><Pic m={c} alt={alt(2)} g={g} cls="h-full w-full" /></div></div> : <Pic m={b} alt={alt(1)} g={g} cls="aspect-[4/5] w-full" />}
      </div>}
    </div>
  );
}

export default function Vows({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf); const covers = projects.map((p) => imgs(p)[0]).filter(Boolean);
  const front = covers[0] ? src(covers[0]) : pic; const back = covers[1] ? src(covers[1]) : null;
  return (
    <div id="top" data-tpl className={`min-h-screen overflow-x-clip bg-[#eef0f3] text-[#14202b] dark:bg-[#0d141b] dark:text-[#e9edf1] ${trying ? "pt-8" : ""}`} style={{ fontFamily: 'ui-sans-serif, system-ui, "Segoe UI", "Helvetica Neue", sans-serif', ["--curtain" as string]: "#eef0f3" }}>
      <Motion /><Lightbox /><TryingBar name={trying} sample={sample} />
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-6 text-sm sm:px-8"><a href="#top" className="min-w-0 truncate text-lg" style={serif}>{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 gap-6">{projects.length > 0 && <a href="#stories" className="hover:underline">Weddings</a>}<a href="#contact" className="hover:underline">Enquire</a></nav></header>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-6 sm:px-8 md:grid-cols-12 md:pb-32 md:pt-10">
        <div className="md:col-span-6">
          <p className="tpl-rise text-base opacity-70" style={d(".05s")}>{pf.title}{pf.location ? `, ${pf.location}` : ""}</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(3.25rem,10.5vw,8.25rem)] font-normal leading-[.92] tracking-[-.035em]" style={{ ...serif, ...d(".12s") }}>{pf.display_name}</h1>
          <div className="tpl-rise mt-10 flex flex-wrap gap-3 text-sm" style={d(".22s")}><a href="#contact" className="bg-[#14202b] px-7 py-3.5 font-medium text-[#eef0f3] transition hover:bg-[#2a3a49] dark:bg-[#e9edf1] dark:text-[#0d141b] dark:hover:bg-white">Check my date</a>{projects.length > 0 && <a href="#stories" className={`border ${LN} px-7 py-3.5 transition hover:bg-black/5 dark:hover:bg-white/10`}>See the albums</a>}</div>
        </div>
        <div className="tpl-rise relative mx-auto w-full max-w-md md:col-span-6 md:ml-auto" style={d(".18s")}>
          {back && <img src={back} alt="" className={`absolute -right-4 top-6 hidden aspect-[4/5] w-3/4 rotate-[5deg] border-[10px] border-white object-cover shadow-xl dark:border-[#17212b] sm:block`} />}
          {front ? <img src={front} alt={covers[0] ? projects[0].title : pf.display_name} className="relative aspect-[4/5] w-full -rotate-[2deg] border-[10px] border-white object-cover shadow-2xl dark:border-[#17212b] sm:w-4/5" /> : <div className={`aspect-[4/5] w-full border ${LN}`} />}
        </div>
      </section>

      {projects.length > 1 && <nav aria-label="Weddings" className={`border-y ${LN}`}><ul className="mx-auto flex max-w-7xl gap-x-8 gap-y-2 overflow-x-auto px-5 py-5 text-lg sm:flex-wrap sm:px-8" style={serif}>{projects.map((p, i) => <li key={p.id} className="shrink-0"><a href={`#s${i}`} className="opacity-70 transition hover:opacity-100 hover:underline">{p.title}</a></li>)}</ul></nav>}

      {pf.bio && <section className="mx-auto grid max-w-7xl gap-10 px-5 py-24 sm:px-8 md:grid-cols-12 md:py-36">
        {pic && <div data-reveal className="md:col-span-4"><img src={pic} alt={pf.display_name} loading="lazy" className="aspect-[4/5] w-full object-cover" /></div>}
        <p data-reveal className={`whitespace-pre-wrap text-[clamp(1.5rem,3.4vw,2.9rem)] leading-[1.2] tracking-[-.015em] ${pic ? "md:col-span-8 md:self-center" : "md:col-span-10 md:col-start-2"}`} style={serif}>{pf.bio}</p>
      </section>}

      <section id="stories" className="scroll-mt-6 pb-10">
        {projects.length === 0 && <p className="px-5 py-20 text-center opacity-60">No projects have been added yet.</p>}
        {projects.map((p, i) => { const m = imgs(p); const when_ = when(p); return (
          <article key={p.id} id={`s${i}`} className="scroll-mt-6 px-3 pb-24 sm:px-6 md:pb-40">
            <header className="mx-auto max-w-3xl px-2 pb-12 text-center md:pb-16">
              {(when_ || p.category) && <p data-reveal="fade" className="text-sm opacity-65">{[when_, p.category].filter(Boolean).join(", ")}</p>}
              <h2 data-reveal className="mt-4 break-words text-[clamp(2.5rem,8vw,6.5rem)] font-normal leading-[.95] tracking-[-.035em]" style={serif}>{p.title}</h2>
              {p.description && <p data-reveal className="mx-auto mt-7 max-w-xl whitespace-pre-wrap text-lg leading-relaxed opacity-75">{p.description}</p>}
              {(p.role || p.tags.length > 0) && <p data-reveal="fade" className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm opacity-60">{p.role && <span>{p.role}</span>}{p.tags.map((t) => <span key={t}>{t}</span>)}</p>}
            </header>
            <div className="space-y-6 md:space-y-10">{chunks(m).map((c, k) => <Spread key={c[0].id} items={c} flip={k % 2 === 1} g={`w${i}`} title={p.title} at={k * 3} />)}</div>
            <div className="mx-auto mt-10 grid max-w-4xl gap-6"><Embeds p={p} embeds={embeds} />{p.portfolio_external_links.length > 0 && <p className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-base">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="border-b border-current pb-0.5">{l.label} ↗</a>)}</p>}</div>
          </article>); })}
      </section>

      <section id="contact" className={`scroll-mt-6 border-t ${LN} px-5 py-24 sm:px-8 md:py-36`}><div className="mx-auto grid max-w-6xl gap-14 md:grid-cols-12">
        <div className="md:col-span-6">
          <h2 data-reveal className="text-[clamp(2.25rem,6.5vw,5rem)] font-normal leading-[.98] tracking-[-.03em]" style={serif}>Tell me about your day.</h2>
          <div data-reveal className="mt-9 flex flex-col gap-2 text-lg">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="w-fit border-b border-current">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="w-fit opacity-75">{pf.phone}</a>}</div>
          {links.length > 0 && <p data-reveal className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-base capitalize opacity-70">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="hover:underline">{k}</a>)}</p>}
        </div>
        <div data-reveal className="md:col-span-6"><div className={`${PAGE} p-6 sm:p-8`}>{preview ? <p className="text-sm opacity-65">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div></div>
      </div></section>
      {branding ? <footer className="px-5 pb-10 text-center text-xs opacity-50">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
    </div>
  );
}
