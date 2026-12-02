import EnquiryForm from "../EnquiryForm";
import Motion from "./Motion";
import { Screening, Timecode } from "./ReelFx";
import { Embeds, TryingBar, avatar, d, imgs, meta, socials, src, year, type TplProps } from "./shared";

/** Premium · videographers & filmmakers. A screening room: the page opens like a letterboxed screen, titles preview in a 2.39:1 frame, and every film ends with a credits block. Always dark. */
const CSS = `@keyframes reel-open{from{height:46svh}to{height:var(--bar)}}.reel-bar{height:var(--bar);animation:reel-open 1.6s cubic-bezier(.7,0,.2,1) both}@keyframes reel-push{from{transform:scale(1.12)}to{transform:scale(1)}}.reel-push{animation:reel-push 2.4s cubic-bezier(.2,.7,.2,1) both}@media (prefers-reduced-motion:reduce){.reel-bar,.reel-push{animation:none}}`;
const FRAME = "aspect-video sm:aspect-[239/100]";

export default function Reel({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const first = projects.flatMap(imgs)[0]; const hero = first ? src(first) : avatar(pf);
  const films = projects.map((p) => { const m = imgs(p)[0]; return { id: p.id, title: p.title, meta: meta(p), cover: m ? src(m) : null, year: year(p) }; });
  return (
    <div id="top" data-tpl className={`dark relative min-h-screen overflow-x-clip bg-[#050506] text-[#ece8df] ${trying ? "pt-8" : ""}`} style={{ fontFamily: '"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", "Helvetica Neue", ui-sans-serif, system-ui, sans-serif', ["--curtain" as string]: "#050506" }}>
      <style>{CSS}</style><Motion /><TryingBar name={trying} sample={sample} />

      <section className="relative isolate flex h-[100svh] min-h-[560px] flex-col justify-between overflow-hidden" style={{ ["--bar" as string]: "clamp(56px,13svh,140px)" }}>
        <div className="reel-push absolute inset-0 -z-20 overflow-hidden bg-[radial-gradient(70%_60%_at_60%_30%,#26262b,#050506)]">{hero && <img data-parallax="1" src={hero} alt="" className="h-full w-full object-cover" />}</div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/20 to-black/40" />
        <div className="reel-bar flex items-center justify-between gap-4 bg-black px-5 text-sm sm:px-10"><a href="#top" className="min-w-0 truncate font-medium">{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 gap-6 text-white/70">{films.length > 0 && <a href="#films" className="hover:text-white">Films</a>}<a href="#contact" className="hover:text-white">Contact</a></nav></div>
        <div data-drift="0.2" className="px-5 sm:px-10"><div className="mx-auto max-w-[1500px] pb-8 md:pb-12">
          <p className="tpl-rise text-base font-light text-white/75 sm:text-lg" style={d(".9s")}>{pf.title}{pf.location ? `, ${pf.location}` : ""}</p>
          <h1 className="tpl-rise mt-3 break-words text-[clamp(3rem,13vw,11rem)] font-light leading-[.86] tracking-[-.03em]" style={d("1.05s")}>{pf.display_name}</h1>
        </div></div>
        <div className="reel-bar flex items-center justify-between gap-4 bg-black px-5 text-xs text-white/60 sm:px-10 sm:text-sm"><span className="flex items-center gap-2"><i aria-hidden className="h-2 w-2 rounded-full bg-[#d4413a]" />Showreel</span><Timecode /></div>
      </section>

      {pf.bio && <section className="px-5 py-24 sm:px-10 md:py-36"><div className="mx-auto grid max-w-[1500px] gap-8 md:grid-cols-12"><h2 data-reveal="fade" className="text-lg text-white/50 md:col-span-3">About</h2><p data-reveal className="whitespace-pre-wrap text-[clamp(1.4rem,3.2vw,2.8rem)] font-light leading-[1.2] tracking-[-.015em] md:col-span-9">{pf.bio}</p></div></section>}

      {films.length > 0 && <section id="films" className="scroll-mt-6 px-5 pb-24 sm:px-10 md:pb-36"><div className="mx-auto max-w-[1500px]">
        <h2 data-reveal className="mb-10 text-[clamp(2rem,6vw,4.5rem)] font-light leading-none tracking-[-.03em]">Now showing</h2>
        <div data-reveal="fade"><Screening films={films} /></div>
      </div></section>}

      {projects.length === 0 && <p className="px-5 py-24 text-center text-white/60">No projects have been added yet.</p>}
      {projects.map((p, i) => { const m = imgs(p); const rest = m.slice(1); const credits: [string, string][] = ([["Role", p.role], ["Type", p.category], ["Year", year(p)]] as [string, string | null][]).filter((c): c is [string, string] => !!c[1]); return (
        <article key={p.id} id={`f${i}`} className="scroll-mt-6 pb-24 md:pb-40">
          {m[0] && <div data-reveal="mask" className={`relative ${FRAME} overflow-hidden bg-white/5`}><img data-parallax="1" src={src(m[0])} alt={p.title} loading="lazy" className="h-full w-full object-cover" /></div>}
          <div className="mx-auto mt-10 max-w-3xl px-5 text-center md:mt-16">
            <h2 data-reveal className="break-words text-[clamp(2rem,6vw,4.75rem)] font-light leading-[.95] tracking-[-.03em]">{p.title}</h2>
            {p.description && <p data-reveal className="mx-auto mt-6 max-w-xl whitespace-pre-wrap text-lg leading-relaxed text-white/70">{p.description}</p>}
            {credits.length > 0 && <dl data-reveal className="mt-10 grid gap-5 border-y border-white/15 py-6 sm:grid-flow-col sm:auto-cols-fr">{credits.map(([k, v]) => <div key={k}><dt className="text-sm text-white/45">{k}</dt><dd className="mt-1 text-base">{v}</dd></div>)}</dl>}
            {p.tags.length > 0 && <p data-reveal="fade" className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-white/55">{p.tags.map((t) => <span key={t}>{t}</span>)}</p>}
          </div>
          {rest.length > 0 && <div className="mt-12 grid gap-1 sm:grid-cols-2 md:mt-16">{rest.map((x, k) => <div key={x.id} data-reveal="mask" className={`${FRAME} overflow-hidden bg-white/5 ${rest.length % 2 === 1 && k === rest.length - 1 ? "sm:col-span-2" : ""}`}><img src={src(x)} alt="" loading="lazy" className="h-full w-full object-cover" /></div>)}</div>}
          <div className="mx-auto mt-10 grid max-w-5xl gap-6 px-5"><Embeds p={p} embeds={embeds} />{p.portfolio_external_links.length > 0 && <p className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-base">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="border-b border-white/30 pb-0.5 text-white/85 transition hover:border-white hover:text-white">{l.label} ↗</a>)}</p>}</div>
        </article>); })}

      <section id="contact" className="scroll-mt-6 border-t border-white/15 px-5 py-24 md:py-40"><div className="mx-auto max-w-3xl text-center">
        <h2 data-reveal className="text-[clamp(2.25rem,7vw,5.5rem)] font-light leading-[.95] tracking-[-.03em]">Have a story that needs a film?</h2>
        <div data-reveal className="mt-10 flex flex-col items-center gap-2 text-lg">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="border-b border-white/30 hover:border-white">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="text-white/70 hover:text-white">{pf.phone}</a>}</div>
        {links.length > 0 && <p data-reveal className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-base capitalize text-white/60">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="hover:text-white">{k}</a>)}</p>}
        <div data-reveal className="mx-auto mt-14 max-w-xl text-left">{preview ? <p className="text-center text-sm text-white/60">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div>
      </div></section>
      {branding ? <footer className="px-5 pb-10 text-center text-xs text-white/40">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
    </div>
  );
}
