import EnquiryForm from "../EnquiryForm";
import Motion from "./Motion";
import { Embeds, TryingBar, avatar, d, imgs, meta, socials, src, type TplProps } from "./shared";

/** Free · designers, illustrators, creatives, musicians, personal brands. Poster energy: oversized type, flat colour blocks, a numbered work index. Light and dark follow the site setting. */
const pad = (n: number) => String(n).padStart(2, "0");
const BLOCK = ["bg-[#ff4d2e] text-black", "bg-[#2b59ff] text-white", "bg-[#ffd23f] text-black", "bg-[#17c3a2] text-black", "bg-[#ff8ad8] text-black"];
export default function Folio({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf); const roles = Array.from(new Set([pf.category, pf.title, ...projects.map((p) => p.role)].filter(Boolean) as string[])).slice(0, 8);
  const tick = roles.length ? roles : [pf.display_name];
  return (
    <div id="top" data-tpl className={`min-h-screen overflow-x-clip bg-[#f4f1ea] text-[#101010] dark:bg-[#0f0f0f] dark:text-[#f4f1ea] ${trying ? "pt-8" : ""}`} style={{ fontFamily: '"Helvetica Neue", "Arial Nova", ui-sans-serif, system-ui, sans-serif' }}>
      <Motion /><TryingBar name={trying} sample={sample} />
      <header className="sticky top-0 z-40 border-b-2 border-current bg-[#f4f1ea]/90 backdrop-blur dark:bg-[#0f0f0f]/90" style={trying ? { top: "2rem" } : undefined}><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 text-sm font-bold uppercase tracking-wider sm:px-8"><a href="#top" className="min-w-0 truncate">{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 gap-4 sm:gap-5"><a href="#work" className="hover:underline">Work</a><a href="#contact" className="hover:underline">Contact</a></nav></div></header>

      <section className="mx-auto max-w-7xl px-5 pb-10 pt-10 sm:px-8 md:pt-16">
        <p className="tpl-rise inline-block bg-[#ff4d2e] px-3 py-1 text-xs font-bold uppercase tracking-[.2em] text-black">{pf.category || "Portfolio"}{pf.location ? ` · ${pf.location}` : ""}</p>
        <h1 className="tpl-rise mt-5 break-words text-[clamp(3.25rem,15vw,12rem)] font-black uppercase leading-[.82] tracking-[-.055em]" style={d(".08s")}>{pf.display_name}</h1>
        <div className="mt-10 grid gap-8 md:grid-cols-12">
          <p className="tpl-rise text-[clamp(1.4rem,3vw,2.4rem)] font-bold leading-[1.1] tracking-[-.02em] md:col-span-7" style={d(".16s")}>{pf.title}</p>
          <div className="tpl-rise md:col-span-5" style={d(".24s")}>{pf.bio && <p className="line-clamp-6 whitespace-pre-wrap text-lg leading-relaxed">{pf.bio}</p>}<div className="mt-6 flex flex-wrap gap-3"><a href="#contact" className="border-2 border-current bg-[#101010] px-6 py-3 text-sm font-bold uppercase tracking-wider text-[#f4f1ea] transition hover:-translate-y-0.5 hover:bg-[#ff4d2e] hover:text-black dark:bg-[#f4f1ea] dark:text-[#101010]">Hire me</a>{projects.length > 0 && <a href="#work" className="border-2 border-current px-6 py-3 text-sm font-bold uppercase tracking-wider transition hover:-translate-y-0.5 hover:bg-[#ffd23f] hover:text-black">See the work</a>}</div></div>
        </div>
        {pic && <img src={pic} alt={pf.display_name} className="tpl-rise mt-10 h-40 w-40 rounded-full border-2 border-current object-cover sm:h-52 sm:w-52" style={d(".3s")} />}
      </section>

      <div aria-hidden className="overflow-hidden border-y-2 border-current bg-[#ffd23f] py-3 text-black"><div className="bz-marquee text-sm font-black uppercase tracking-[.3em]">{[0, 1].map((k) => <div key={k} className="flex shrink-0">{[...tick, ...tick, ...tick].map((w, n) => <span key={`${k}-${n}`} className="px-6">{w} ✺</span>)}</div>)}</div></div>

      <section id="work" className="mx-auto max-w-7xl scroll-mt-14 px-5 py-16 sm:px-8 md:py-24">
        <div className="mb-10 flex items-end justify-between"><h2 data-reveal className="text-[clamp(2.25rem,7vw,5.5rem)] font-black uppercase leading-none tracking-[-.04em]">Selected work</h2><p data-reveal="fade" className="text-sm font-bold">({pad(projects.length)})</p></div>
        {projects.length === 0 && <p className="opacity-60">No projects have been added yet.</p>}
        <div className="space-y-16 md:space-y-24">
          {projects.map((p, i) => { const m = imgs(p); const c = BLOCK[i % BLOCK.length]; return (
            <article key={p.id} className="grid gap-5 md:grid-cols-12 md:gap-8">
              <div className={`md:col-span-5 ${i % 2 ? "md:order-2" : ""}`}>
                <div data-reveal className={`${c} border-2 border-current p-6 sm:p-8`}>
                  <p className="text-6xl font-black leading-none tracking-[-.05em] sm:text-8xl">{pad(i + 1)}</p>
                  <h3 className="mt-6 break-words text-[clamp(1.5rem,3vw,2.5rem)] font-black uppercase leading-[.95] tracking-[-.03em]">{p.title}</h3>
                  <p className="mt-3 text-xs font-bold uppercase tracking-[.16em]">{meta(p)}</p>
                  {p.description && <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed">{p.description}</p>}
                  {p.tags?.length > 0 && <p className="mt-5 flex flex-wrap gap-1.5">{p.tags.map((t) => <span key={t} className="border-2 border-current px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider">{t}</span>)}</p>}
                  {p.portfolio_external_links.length > 0 && <p className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="underline decoration-2 underline-offset-4">{l.label} ↗</a>)}</p>}
                </div>
              </div>
              <div className={`space-y-4 md:col-span-7 ${i % 2 ? "md:order-1" : ""}`}>
                {m[0] ? <div data-reveal className="overflow-hidden border-2 border-current"><img src={src(m[0])} alt={p.title} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-700 hover:scale-[1.04]" /></div> : <div data-reveal className="aspect-[4/3] border-2 border-dashed border-current opacity-30" />}
                {m.length > 1 && <div className="grid grid-cols-3 gap-4">{m.slice(1, 4).map((x) => <img key={x.id} data-reveal src={src(x)} alt="" loading="lazy" className="aspect-square w-full border-2 border-current object-cover" />)}</div>}
                <Embeds p={p} embeds={embeds} cls="border-2 border-current" />
              </div>
            </article>); })}
        </div>
      </section>

      <section id="contact" className="scroll-mt-14 border-t-2 border-current bg-[#2b59ff] text-white"><div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24">
        <div className="md:col-span-7"><h2 data-reveal className="text-[clamp(2.5rem,8vw,6.5rem)] font-black uppercase leading-[.88] tracking-[-.045em]">Let’s make something.</h2>
          <div data-reveal className="mt-8 space-y-1 text-lg font-bold">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="block w-fit underline decoration-2 underline-offset-4">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="block w-fit">{pf.phone}</a>}</div>
          {links.length > 0 && <div data-reveal className="mt-6 flex flex-wrap gap-2">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="border-2 border-white px-3 py-1 text-xs font-bold uppercase tracking-wider transition hover:bg-[#ffffff] hover:text-[#2b59ff]">{k}</a>)}</div>}</div>
        <div data-reveal className="md:col-span-5"><div className="border-2 border-white bg-[#f4f1ea] p-5 text-[#101010]">{preview ? <p className="text-sm opacity-70">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div></div>
      </div></section>
      {branding ? <footer className="border-t-2 border-current py-6 text-center text-xs font-bold uppercase tracking-wider">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-4" />}
    </div>
  );
}
