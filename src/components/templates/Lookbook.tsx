import EnquiryForm from "../EnquiryForm";
import Motion from "./Motion";
import { Embeds, TryingBar, avatar, d, imgs, meta, socials, src, type TplProps } from "./shared";

/** Free · fashion designers, makeup artists & stylists. A soft blush lookbook: an arched portrait, centred italic serif type and every project as a "collection" with a swipeable row of looks. Light and dark follow the site setting. */
const serif = { fontFamily: 'ui-serif, "Iowan Old Style", "Palatino Linotype", Georgia, serif' };
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const num = (n: number) => ROMAN[n] ?? String(n + 1);
const LN = "border-[#b5533c]/30 dark:border-[#e0917c]/30";
const ACC = "text-[#b5533c] dark:text-[#e0917c]";
export default function Lookbook({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf); const first = projects.flatMap(imgs)[0]; const hero = pic || (first ? src(first) : null);
  return (
    <div id="top" data-tpl className={`min-h-screen overflow-x-clip bg-[#f8eee8] text-[#3b2a26] dark:bg-[#1a1311] dark:text-[#f2e4dc] ${trying ? "pt-8" : ""}`} style={serif}>
      <Motion /><TryingBar name={trying} sample={sample} />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-6 text-xs uppercase tracking-[.3em] sm:px-8"><a href="#top" className="min-w-0 truncate">{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 gap-5"><a href="#collections" className="hover:underline">Collections</a><a href="#contact" className="hover:underline">Enquire</a></nav></header>

      <section className="mx-auto max-w-4xl px-5 pb-16 pt-8 text-center sm:px-8 md:pb-24 md:pt-12">
        <p className={`tpl-rise text-xs uppercase tracking-[.45em] ${ACC}`}>{pf.category || "Lookbook"}{pf.location ? ` · ${pf.location}` : ""}</p>
        <h1 className="tpl-rise mt-6 break-words text-[clamp(3rem,11vw,8rem)] font-normal italic leading-[.9] tracking-[-.04em]" style={d(".08s")}>{pf.display_name}</h1>
        {hero && <div className="tpl-rise relative mx-auto mt-10 w-[min(70vw,300px)]" style={d(".16s")}><span aria-hidden className={`absolute -inset-3 rounded-t-full border ${LN}`} /><img src={hero} alt={pf.display_name} className="relative aspect-[3/4] w-full rounded-t-full object-cover" /></div>}
        <p className="tpl-rise mt-9 text-[clamp(1.25rem,2.8vw,2rem)] italic leading-snug opacity-85" style={d(".24s")}>{pf.title}</p>
        {pf.bio && <p className="tpl-rise mx-auto mt-6 max-w-xl whitespace-pre-wrap text-lg leading-relaxed opacity-80" style={d(".3s")}>{pf.bio}</p>}
        <div className="tpl-rise mt-9 flex flex-wrap justify-center gap-3 font-sans text-sm" style={d(".36s")}><a href="#contact" className="rounded-full bg-[#b5533c] px-7 py-3.5 font-medium text-[#fff7f2] transition hover:bg-[#8f3d2a] dark:bg-[#e0917c] dark:text-[#1a1311]">Commission a piece</a>{projects.length > 0 && <a href="#collections" className={`rounded-full border ${LN} px-7 py-3.5 transition hover:bg-[#b5533c]/10`}>Browse collections</a>}</div>
      </section>

      <div aria-hidden className={`border-y ${LN} py-4 text-center text-sm italic tracking-[.2em] opacity-70`}>✦ &nbsp; {projects.length ? `${projects.length} ${projects.length === 1 ? "collection" : "collections"}` : "New work coming soon"} &nbsp; ✦</div>

      <section id="collections" className="scroll-mt-6 py-16 md:py-28">
        {projects.length === 0 && <p className="px-5 text-center opacity-60">No projects have been added yet.</p>}
        {projects.map((p, i) => { const m = imgs(p); return (
          <article key={p.id} id={`p${i}`} className="mb-20 scroll-mt-6 last:mb-0 md:mb-32">
            <header className="mx-auto max-w-3xl px-5 text-center sm:px-8"><p data-reveal="fade" className={`text-xs uppercase tracking-[.45em] ${ACC}`}>Collection {num(i)}</p><h2 data-reveal className="mt-4 break-words text-[clamp(2rem,6vw,4.25rem)] font-normal italic leading-[1] tracking-[-.03em]">{p.title}</h2><p data-reveal="fade" className="mt-3 font-sans text-xs uppercase tracking-[.22em] opacity-60">{meta(p)}</p>
              {p.description && <p data-reveal className="mx-auto mt-6 max-w-xl whitespace-pre-wrap text-lg leading-relaxed opacity-80">{p.description}</p>}</header>
            {m.length > 0 && <div className="mt-10"><ul tabIndex={0} aria-label={`${p.title} looks`} className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:thin] sm:gap-6 sm:px-8 [&>li:first-child]:ml-auto [&>li:last-child]:mr-auto">{m.map((x, k) => <li key={x.id} className="w-[72vw] max-w-[340px] shrink-0 snap-center sm:w-[300px]"><figure><div className={`overflow-hidden ${k % 2 ? "rounded-b-full" : "rounded-t-full"}`}><img src={src(x)} alt={k === 0 ? p.title : ""} loading="lazy" className="aspect-[3/4] w-full object-cover transition duration-1000 hover:scale-[1.05]" /></div><figcaption className="mt-3 text-center font-sans text-[11px] uppercase tracking-[.3em] opacity-55">Look {String(k + 1).padStart(2, "0")}</figcaption></figure></li>)}</ul>{m.length > 2 && <p aria-hidden className="mt-1 text-center font-sans text-[11px] uppercase tracking-[.3em] opacity-40 md:hidden">Swipe →</p>}</div>}
            <div className="mx-auto mt-6 max-w-3xl px-5 text-center sm:px-8">
              {p.tags?.length > 0 && <p className="flex flex-wrap justify-center gap-2 font-sans">{p.tags.map((t) => <span key={t} className={`rounded-full border ${LN} px-3 py-1 text-xs`}>{t}</span>)}</p>}
              {p.portfolio_external_links.length > 0 && <p className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-1 font-sans text-sm">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="border-b border-current pb-0.5">{l.label} ↗</a>)}</p>}
              <div className="mt-6 grid gap-4"><Embeds p={p} embeds={embeds} cls="rounded-3xl" /></div>
            </div>
          </article>); })}
      </section>

      <section id="contact" className={`scroll-mt-6 border-t ${LN} bg-[#efdcd2] dark:bg-[#231a17]`}><div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24">
        <div className="text-center md:col-span-6 md:text-left"><p data-reveal="fade" className={`text-xs uppercase tracking-[.45em] ${ACC}`}>Bespoke &amp; bookings</p><h2 data-reveal className="mt-4 text-[clamp(2.25rem,5.5vw,4.5rem)] font-normal italic leading-[1] tracking-[-.03em]">Let’s create something made for you.</h2>
          <div data-reveal className="mt-8 space-y-1 text-lg">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="block w-fit border-b border-current max-md:mx-auto">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="block w-fit opacity-75 max-md:mx-auto">{pf.phone}</a>}</div>
          {links.length > 0 && <div data-reveal className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1 font-sans text-sm capitalize opacity-80 md:justify-start">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="hover:opacity-100">{k}</a>)}</div>}</div>
        <div data-reveal className="font-sans md:col-span-6"><div className={`rounded-t-[2.5rem] border ${LN} bg-[#f8eee8] p-6 text-[#3b2a26] dark:bg-[#1a1311] dark:text-[#f2e4dc]`}>{preview ? <p className="text-sm opacity-60">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div></div>
      </div></section>
      {branding ? <footer className="py-8 text-center font-sans text-xs opacity-50">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
    </div>
  );
}
