import EnquiryForm from "../EnquiryForm";
import Motion from "./Motion";
import { Embeds, TryingBar, avatar, d, imgs, meta, socials, src, type TplProps } from "./shared";

/** Free · consultants & professionals. Warm paper, serif-led, credibility first. Follows the site's light/dark setting. */
const serif = { fontFamily: 'ui-serif, "Iowan Old Style", Georgia, "Times New Roman", serif' };
const pad = (n: number) => String(n).padStart(2, "0");

export default function Brief({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf);
  return (
    <div data-tpl className={`min-h-screen overflow-x-clip bg-[#f5f2ea] text-[#1c1b18] dark:bg-[#121110] dark:text-[#ece7da] ${trying ? "pt-8" : ""}`} style={serif}>
      <Motion /><TryingBar name={trying} sample={sample} />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-6 text-sm sm:px-8"><span className="min-w-0 truncate text-xs uppercase tracking-[.25em] opacity-70">{pf.display_name}</span><a href="#contact" className="shrink-0 border-b border-current pb-0.5 opacity-80 transition hover:opacity-100">Get in touch</a></header>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-8 sm:px-8 md:grid-cols-12 md:pb-24 md:pt-14">
        <div className="md:col-span-8">
          <p className="tpl-rise text-xs uppercase tracking-[.3em] opacity-60">{pf.category || "Professional"}</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(2.75rem,8.5vw,6.5rem)] font-normal leading-[.95] tracking-[-.035em]" style={d(".1s")}>{pf.display_name}</h1>
          <p className="tpl-rise mt-5 text-[clamp(1.35rem,3vw,2.25rem)] italic leading-tight opacity-80" style={d(".2s")}>{pf.title}</p>
          <div className="tpl-rise mt-10 flex flex-wrap gap-3 font-sans text-sm" style={d(".32s")}><a href="#contact" className="rounded-full bg-[#1c1b18] px-6 py-3 font-medium text-[#f5f2ea] transition hover:opacity-85 dark:bg-[#ece7da] dark:text-[#121110]">Work with me</a>{projects.length > 0 && <a href="#work" className="rounded-full border border-black/30 dark:border-white/30 px-6 py-3 transition hover:bg-black/5 dark:hover:bg-white/10">See selected work</a>}</div>
        </div>
        {pic && <div className="tpl-rise md:col-span-4" style={d(".3s")}><div className="relative mx-auto max-w-xs md:mr-0"><span className="absolute -bottom-3 -right-3 h-full w-full border border-current opacity-30" aria-hidden /><img src={pic} alt={pf.display_name} className="relative aspect-[4/5] w-full object-cover" /></div></div>}
      </section>

      <section className="border-y border-black/15 dark:border-white/15"><dl className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-black/15 dark:divide-white/15 px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">
        {[["Selected work", projects.length ? `${projects.length} ${projects.length === 1 ? "engagement" : "engagements"}` : "Coming soon"], ["Based in", pf.location || "Available remotely"], ["Focus", pf.category || pf.title]].map(([k, v]) => <div key={k} data-reveal="fade" className="py-6 sm:px-6 sm:first:pl-0"><dt className="font-sans text-[11px] uppercase tracking-[.25em] opacity-55">{k}</dt><dd className="mt-1.5 text-xl">{v}</dd></div>)}</dl></section>

      {pf.bio && <section className="mx-auto grid max-w-6xl gap-6 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24"><h2 data-reveal className="font-sans text-xs uppercase tracking-[.3em] opacity-60 md:col-span-3">Introduction</h2><p data-reveal className={`whitespace-pre-wrap text-[clamp(1.2rem,2.2vw,1.7rem)] leading-[1.55] md:col-span-9 ${pf.bio.length > 360 ? "md:columns-2 md:gap-10" : ""}`}>{pf.bio}</p></section>}

      <section id="work" className="mx-auto max-w-6xl scroll-mt-6 px-5 pb-8 sm:px-8"><h2 data-reveal className="mb-10 font-sans text-xs uppercase tracking-[.3em] opacity-60">Selected work</h2>
        {projects.length === 0 && <p className="opacity-60">No projects have been added yet.</p>}
        {projects.map((p, i) => { const m = imgs(p); return (
          <article key={p.id} className="grid items-center gap-8 border-t border-black/15 dark:border-white/15 py-12 md:grid-cols-12 md:gap-12 md:py-20">
            <div className={`md:col-span-5 ${i % 2 ? "md:order-2" : ""}`}>
              <p data-reveal="fade" className="font-sans text-xs tracking-[.25em] opacity-50">{pad(i + 1)}</p>
              <h3 data-reveal className="mt-3 break-words text-[clamp(1.8rem,3.6vw,2.9rem)] leading-[1.05] tracking-[-.025em]">{p.title}</h3>
              <p data-reveal className="mt-2 font-sans text-sm opacity-60">{meta(p)}</p>
              {p.description && <p data-reveal className="mt-5 whitespace-pre-wrap text-lg leading-relaxed opacity-85">{p.description}</p>}
              {p.tags?.length > 0 && <p data-reveal className="mt-4 font-sans text-xs uppercase tracking-[.18em] opacity-55">{p.tags.join(" · ")}</p>}
              {p.portfolio_external_links.length > 0 && <div data-reveal className="mt-5 flex flex-wrap gap-x-5 gap-y-1 font-sans text-sm">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="border-b border-black/40 dark:border-white/40 pb-0.5 transition hover:border-current">{l.label} ↗</a>)}</div>}
            </div>
            <div className={`space-y-3 md:col-span-7 ${i % 2 ? "md:order-1" : ""}`}>
              {m[0] && <div data-reveal className="overflow-hidden"><img src={src(m[0])} alt={p.title} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-1000 hover:scale-[1.03]" /></div>}
              {m.length > 1 && <div className="grid grid-cols-3 gap-3">{m.slice(1, 4).map((x) => <img key={x.id} data-reveal src={src(x)} alt="" loading="lazy" className="aspect-square w-full object-cover" />)}</div>}
              <Embeds p={p} embeds={embeds} />
            </div>
          </article>); })}
      </section>

      <section id="contact" className="scroll-mt-6 border-t border-black/15 dark:border-white/15 bg-[#ebe6d9] dark:bg-[#1a1816]"><div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24">
        <div className="md:col-span-6"><h2 data-reveal className="text-[clamp(2rem,5vw,3.75rem)] leading-[1] tracking-[-.03em]">Let’s talk about what you need.</h2>
          <div data-reveal className="mt-8 space-y-1 text-lg">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="block w-fit border-b border-black/40 dark:border-white/40">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="block w-fit opacity-75">{pf.phone}</a>}</div>
          {links.length > 0 && <div data-reveal className="mt-6 flex flex-wrap gap-x-5 gap-y-1 font-sans text-sm capitalize opacity-75">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="hover:opacity-100">{k}</a>)}</div>}</div>
        <div data-reveal className="font-sans md:col-span-6">{preview ? <p className="text-sm opacity-60">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div>
      </div></section>
      {branding ? <footer className="py-8 text-center font-sans text-xs opacity-50">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
    </div>
  );
}
