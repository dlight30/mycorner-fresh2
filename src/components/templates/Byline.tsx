import EnquiryForm from "../EnquiryForm";
import Lightbox from "./Lightbox";
import Motion from "./Motion";
import { Progress } from "./BylineFx";
import { Embeds, TryingBar, avatar, d, imgs, socials, src, year, type TplProps } from "./shared";

/** Premium · writers & authors. A literary layout: a contents page with dotted leaders, marginal notes beside each work, drop-cap descriptions and book covers that tilt off the shelf. Light and dark follow the site setting. */
const serif = { fontFamily: 'Charter, "Bitstream Charter", "Sitka Text", Cambria, Georgia, serif' };
const LN = "border-[#121316]/15 dark:border-[#ecebe7]/15";
const LINK = "text-[#1f3fd8] underline decoration-[#1f3fd8]/35 underline-offset-4 transition hover:decoration-current dark:text-[#8ea2ff] dark:decoration-[#8ea2ff]/35";
const DROP = "first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-[4.6rem] first-letter:font-semibold first-letter:leading-[.8]";

export default function Byline({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf);
  return (
    <div id="top" data-tpl className={`min-h-screen overflow-x-clip bg-[#fbfbfa] text-[#121316] dark:bg-[#0f1012] dark:text-[#ecebe7] ${trying ? "pt-8" : ""}`} style={{ ...serif, ["--curtain" as string]: "#fbfbfa" }}>
      <Motion /><Lightbox /><Progress low={!!trying} /><TryingBar name={trying} sample={sample} />
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-6 text-base sm:px-8"><a href="#top" className="min-w-0 truncate font-semibold">{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 gap-6">{projects.length > 0 && <a href="#contents" className="hover:underline">Works</a>}<a href="#contact" className="hover:underline">Correspondence</a></nav></header>

      <section className="mx-auto max-w-7xl px-5 pb-16 pt-10 sm:px-8 md:pb-24 md:pt-16">
        <h1 className="tpl-rise break-words text-[clamp(3.5rem,13.5vw,12rem)] font-semibold leading-[.86] tracking-[-.05em]" style={d(".05s")}>{pf.display_name}</h1>
        <div className="mt-12 grid gap-10 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-5"><p className="tpl-rise text-[clamp(1.4rem,2.6vw,2.1rem)] italic leading-snug" style={d(".14s")}>{pf.title}</p>{pf.location && <p className="tpl-rise mt-3 text-base opacity-60" style={d(".18s")}>{pf.location}</p>}</div>
          {pf.bio && <p className={`tpl-rise whitespace-pre-wrap text-xl leading-[1.65] opacity-90 md:col-span-5 ${DROP}`} style={d(".22s")}>{pf.bio}</p>}
          {pic && <div className="tpl-rise md:col-span-2" style={d(".26s")}><img src={pic} alt={pf.display_name} className="aspect-[4/5] w-40 object-cover md:w-full" /></div>}
        </div>
      </section>

      {projects.length > 0 && <section id="contents" className={`scroll-mt-6 border-y ${LN} py-14 md:py-20`}><div className="mx-auto max-w-4xl px-5 sm:px-8">
        <h2 data-reveal className="text-3xl font-semibold tracking-[-.02em] sm:text-4xl">Contents</h2>
        <ul className="mt-8">{projects.map((p, i) => <li key={p.id}><a href={`#w${i}`} className="group flex items-baseline gap-3 py-3 text-xl transition hover:text-[#1f3fd8] dark:hover:text-[#8ea2ff] sm:text-2xl"><span className="min-w-0 break-words">{p.title}</span><span aria-hidden className="min-w-4 flex-1 -translate-y-1 border-b border-dotted border-current opacity-35" />{year(p) && <span className="shrink-0 text-base tabular-nums opacity-70">{year(p)}</span>}</a></li>)}</ul>
      </div></section>}

      {projects.length === 0 && <p className="px-5 py-24 text-center opacity-60">No projects have been added yet.</p>}
      {projects.map((p, i) => { const m = imgs(p); const notes: [string, string][] = ([["Form", p.category], ["Role", p.role], ["Year", year(p)]] as [string, string | null][]).filter((c): c is [string, string] => !!c[1]); return (
        <article key={p.id} id={`w${i}`} className={`scroll-mt-6 ${i > 0 || projects.length === 0 ? `border-t ${LN}` : ""} py-16 md:py-28`}>
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 md:grid-cols-12 md:gap-12">
            <div className="order-1 md:order-2 md:col-span-6">
              <h2 data-reveal className="break-words text-[clamp(2.25rem,5.5vw,4.5rem)] font-semibold leading-[.98] tracking-[-.035em]">{p.title}</h2>
              {p.description && <p data-reveal className={`mt-8 max-w-[34rem] whitespace-pre-wrap text-xl leading-[1.65] opacity-90 ${DROP}`}>{p.description}</p>}
              <div className="mt-8 grid gap-6"><Embeds p={p} embeds={embeds} />{p.portfolio_external_links.length > 0 && <p className="flex flex-wrap gap-x-7 gap-y-2 text-lg">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className={LINK}>{l.label}</a>)}</p>}</div>
            </div>
            {m.length > 0 && <div className="order-2 grid grid-cols-2 gap-6 md:order-3 md:col-span-3 md:grid-cols-1 md:content-start">{m.map((x, k) => <figure key={x.id} data-reveal className={k === 0 ? "col-span-1 md:col-span-1" : ""}><img data-lb={`w${i}`} tabIndex={0} src={src(x)} alt={`${p.title}, ${k === 0 ? "front cover" : `image ${k + 1}`}`} loading="lazy" className="aspect-[2/3] w-full max-w-[17rem] cursor-zoom-in object-cover shadow-[0_22px_40px_-18px_rgba(18,19,22,.55)] transition-transform duration-500 [transform-origin:left_center] hover:[transform:perspective(900px)_rotateY(-12deg)_translateX(-4px)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1f3fd8] motion-reduce:transition-none motion-reduce:hover:[transform:none]" /></figure>)}</div>}
            <aside className="order-3 text-base leading-relaxed opacity-80 md:order-1 md:col-span-3 md:sticky md:top-10 md:self-start">
              {notes.length > 0 && <dl className="space-y-3">{notes.map(([k, v]) => <div key={k}><dt className="text-sm italic opacity-70">{k}</dt><dd>{v}</dd></div>)}</dl>}
              {p.tags.length > 0 && <ul className={`mt-6 space-y-1 border-t ${LN} pt-4 italic`}>{p.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
            </aside>
          </div>
        </article>); })}

      <section id="contact" className={`scroll-mt-6 border-t ${LN} px-5 py-24 sm:px-8 md:py-36`}><div className="mx-auto grid max-w-5xl gap-14 md:grid-cols-12">
        <div className="md:col-span-6"><h2 data-reveal className="text-[clamp(2.25rem,5.5vw,4.25rem)] font-semibold leading-[.98] tracking-[-.035em]">For rights, readings and commissions</h2>
          <div data-reveal className="mt-8 flex flex-col gap-2 text-xl">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className={`w-fit ${LINK}`}>{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="w-fit opacity-75">{pf.phone}</a>}</div>
          {links.length > 0 && <p data-reveal className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-lg capitalize">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className={LINK}>{k}</a>)}</p>}</div>
        <div data-reveal className="md:col-span-6"><div className={`border ${LN} bg-white p-6 dark:bg-[#15171a] sm:p-8`}>{preview ? <p className="text-base opacity-65">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div></div>
      </div></section>
      {branding ? <footer className="px-5 pb-10 text-center text-sm opacity-50">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
    </div>
  );
}
