import EnquiryForm from "../EnquiryForm";
import Motion from "./Motion";
import { Embeds, TryingBar, d, avatar, imgs, meta, socials, src, type TplProps } from "./shared";

/** Premium · photography & videography. Full-screen cinematic hero, chaptered projects, images at their natural ratio in an editorial rhythm. */
const RHYTHM = ["md:col-span-12", "md:col-span-7", "md:col-span-5 md:mt-24", "md:col-span-5", "md:col-span-7 md:mt-14", "md:col-span-8 md:col-start-3"];
const pad = (n: number) => String(n).padStart(2, "0");

export default function Aperture({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const first = projects.flatMap(imgs)[0]; const hero = first ? src(first) : avatar(pf); const links = socials(pf);
  return (
    <div id="top" data-tpl className="dark min-h-screen overflow-x-clip bg-[#0a0a0b] text-white" style={{ fontFamily: '"Helvetica Neue", ui-sans-serif, system-ui, sans-serif' }}>
      <Motion /><TryingBar name={trying} sample={sample} />
      <nav className={`fixed inset-x-0 z-40 flex items-center justify-between gap-4 px-5 py-5 text-[11px] uppercase tracking-[.28em] text-white mix-blend-difference sm:px-10 ${trying ? "top-8" : "top-0"}`}>
        <a href="#top" className="min-w-0 truncate">{pf.display_name}</a><a href="#contact" className="shrink-0">Contact</a>
      </nav>

      <section className="relative isolate flex min-h-[100svh] items-end overflow-hidden">
        <div className="absolute inset-0 -z-20 overflow-hidden bg-[radial-gradient(80%_60%_at_70%_20%,#2a2a2f,#0a0a0b)]">{hero && <img data-parallax="1" src={hero} alt="" className="h-full w-full object-cover" />}</div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0a0a0b] via-black/25 to-black/45" />
        <div data-drift="0.25" className="w-full px-5 pb-12 sm:px-10 md:pb-20"><div className="mx-auto max-w-[1400px]">
          <p className="tpl-rise text-[11px] uppercase tracking-[.35em] text-white/75" style={d(".1s")}>{pf.title}{pf.location ? ` — ${pf.location}` : ""}</p>
          <h1 className="tpl-rise mt-4 break-words text-[clamp(2.75rem,12.5vw,10.5rem)] font-extralight uppercase leading-[.9] tracking-[-.04em]" style={d(".25s")}>{pf.display_name}</h1>
          <div className="tpl-rise mt-10 flex items-center gap-4 text-[11px] uppercase tracking-[.3em] text-white/60" style={d(".5s")}><span className="h-px w-16 bg-white/40" />Scroll</div>
        </div></div>
      </section>

      {pf.bio && <section className="px-5 py-24 sm:px-10 md:py-40"><div className="mx-auto grid max-w-[1400px] gap-8 md:grid-cols-12">
        <p data-reveal="fade" className="text-[11px] uppercase tracking-[.3em] text-white/50 md:col-span-3">About</p>
        <p data-reveal className="whitespace-pre-wrap text-[clamp(1.4rem,3.4vw,3rem)] font-light leading-[1.22] tracking-[-.02em] md:col-span-9">{pf.bio}</p>
      </div></section>}

      {projects.length === 0 && <p className="px-5 py-24 text-center text-white/60">No projects have been added yet.</p>}
      {projects.map((p, i) => { const m = imgs(p); return (
        <section key={p.id} id={`p${i}`} className="px-5 pb-24 sm:px-10 md:pb-40"><div className="mx-auto max-w-[1400px]">
          <header className="grid items-end gap-3 border-t border-white/15 pt-6 md:grid-cols-12">
            <p data-reveal="fade" className="font-mono text-xs tracking-[.3em] text-white/50 md:col-span-2">{pad(i + 1)} / {pad(projects.length)}</p>
            <h2 data-reveal className="break-words text-[clamp(2rem,6.5vw,5.5rem)] font-light leading-[.98] tracking-[-.035em] md:col-span-7">{p.title}</h2>
            <p data-reveal="fade" className="text-sm text-white/60 md:col-span-3 md:text-right">{meta(p)}</p>
          </header>
          {p.description && <p data-reveal className="mt-8 max-w-xl whitespace-pre-wrap leading-relaxed text-white/70 md:ml-[16.66%]">{p.description}</p>}
          {m[0] && <div data-reveal="mask" className="relative mt-10 aspect-[4/5] overflow-hidden bg-white/5 sm:aspect-[16/9]"><img data-parallax="1" src={src(m[0])} alt={p.title} loading="lazy" className="h-full w-full object-cover" /></div>}
          {m.length > 1 && <div className="mt-3 grid grid-cols-12 items-start gap-3 md:mt-6 md:gap-6">{m.slice(1).map((x, k) => (
            <figure key={x.id} className={`col-span-12 ${RHYTHM[(k + 1) % RHYTHM.length]}`}><div data-reveal="mask" className="overflow-hidden bg-white/5"><img src={src(x)} alt="" loading="lazy" className="h-auto w-full transition duration-[1200ms] ease-out hover:scale-[1.03]" /></div></figure>))}</div>}
          <div className="mt-6 grid gap-4 md:mt-10"><Embeds p={p} embeds={embeds} />
            {p.portfolio_external_links.length > 0 && <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="border-b border-white/30 pb-0.5 text-white/80 transition hover:border-white hover:text-white">{l.label} ↗</a>)}</div>}</div>
        </div></section>); })}

      <section id="contact" className="border-t border-white/15 px-5 py-24 sm:px-10 md:py-40"><div className="mx-auto grid max-w-[1400px] gap-14 md:grid-cols-12">
        <div className="md:col-span-7"><p data-reveal="fade" className="text-[11px] uppercase tracking-[.3em] text-white/50">Contact</p>
          <h2 data-reveal className="mt-5 text-[clamp(2.25rem,7vw,6rem)] font-extralight leading-[.95] tracking-[-.04em]">Let’s make something worth looking at.</h2>
          <div data-reveal className="mt-10 flex flex-col gap-2 text-lg">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="w-fit border-b border-white/30 hover:border-white">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="w-fit text-white/70 hover:text-white">{pf.phone}</a>}</div>
          {links.length > 0 && <div data-reveal className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm uppercase tracking-[.2em] text-white/60">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="hover:text-white">{k}</a>)}</div>}</div>
        <div data-reveal className="md:col-span-5">{preview ? <p className="text-sm text-white/60">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div>
      </div></section>
      {branding ? <footer className="px-5 pb-10 text-center text-xs text-white/40">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
    </div>
  );
}
