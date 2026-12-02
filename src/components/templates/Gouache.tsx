import EnquiryForm from "../EnquiryForm";
import Lightbox from "./Lightbox";
import Motion from "./Motion";
import { Pile, type Print } from "./GouacheFx";
import { Embeds, TryingBar, avatar, d, imgs, meta, socials, src, type TplProps } from "./shared";

/** Premium · illustrators & expressive graphic designers. Prints piled on a lilac studio table, a misregistered-ink headline, and every project as a plate that fans out. Light and dark follow the site setting. */
const font = { fontFamily: '"Avenir Next", "Trebuchet MS", ui-sans-serif, system-ui, "Segoe UI", sans-serif' };
const SHADOW = "[text-shadow:.045em_.045em_0_#ffb81c] dark:[text-shadow:.045em_.045em_0_#7c4dff]";
const CHIP = ["bg-[#ffb81c] text-[#24123e]", "bg-[#1f8a5b] text-white", "bg-[#ff6fa5] text-[#24123e]", "bg-[#5b6cff] text-white"];

export default function Gouache({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf);
  const covers: Print[] = projects.map((p) => imgs(p)[0]).filter(Boolean).slice(0, 4).map((m) => ({ id: m.id, src: src(m) }));
  const hero: Print[] = covers.length ? covers : pic ? [{ id: "avatar", src: pic }] : [];
  return (
    <div id="top" data-tpl className={`min-h-screen overflow-x-clip bg-[#dcd7f0] text-[#24123e] dark:bg-[#150d24] dark:text-[#ece6fb] ${trying ? "pt-8" : ""}`} style={{ ...font, ["--curtain" as string]: "#dcd7f0" }}>
      <Motion /><Lightbox /><TryingBar name={trying} sample={sample} />
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-6 text-sm font-semibold sm:px-8"><a href="#top" className="min-w-0 truncate">{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 gap-6">{projects.length > 0 && <a href="#plates" className="hover:underline">Work</a>}<a href="#contact" className="hover:underline">Commissions</a></nav></header>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-6 sm:px-8 md:grid-cols-12 md:pb-32">
        <div className="md:col-span-7">
          <p className="tpl-rise text-lg font-medium" style={d(".05s")}>{pf.title}{pf.location ? `, ${pf.location}` : ""}</p>
          <h1 className={`tpl-rise mt-4 break-words text-[clamp(3.25rem,11vw,9rem)] font-extrabold leading-[.9] tracking-[-.05em] ${SHADOW}`} style={d(".12s")}>{pf.display_name}</h1>
          {pf.bio && <p className="tpl-rise mt-9 max-w-xl whitespace-pre-wrap text-lg leading-relaxed opacity-85" style={d(".2s")}>{pf.bio}</p>}
          <div className="tpl-rise mt-9 flex flex-wrap gap-3 text-sm font-semibold" style={d(".28s")}><a href="#contact" className="rounded-full bg-[#24123e] px-7 py-3.5 text-[#f6f2ff] transition hover:bg-[#3b2263] dark:bg-[#ffb81c] dark:text-[#24123e] dark:hover:bg-[#ffd066]">Commission a piece</a>{projects.length > 0 && <a href="#plates" className="rounded-full border-2 border-current px-7 py-3 transition hover:bg-white/50 dark:hover:bg-white/10">Look through the work</a>}</div>
        </div>
        <div className="tpl-rise md:col-span-5" style={d(".16s")}>{hero.length > 0 ? <Pile prints={hero} title={pf.display_name} g="hero" /> : <div aria-hidden className="mx-auto aspect-[4/5] w-full max-w-md rotate-2 border-[10px] border-white bg-[#ffb81c]/60 dark:border-[#2a1d40]" />}</div>
      </section>

      <section id="plates" className="scroll-mt-6 pb-10">
        {projects.length === 0 && <p className="px-5 py-20 text-center opacity-60">No projects have been added yet.</p>}
        {projects.map((p, i) => { const prints: Print[] = imgs(p).map((m) => ({ id: m.id, src: src(m) })); const more = prints.slice(4); return (
          <article key={p.id} id={`p${i}`} className={`scroll-mt-6 border-t-2 border-[#24123e]/80 px-5 py-16 dark:border-[#ece6fb]/70 sm:px-8 md:py-28 ${i % 2 ? "bg-[#cfc9ea] dark:bg-[#1d1233]" : ""}`}>
            <div className={`mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-12 md:gap-16`}>
              <div data-reveal className={`md:col-span-6 ${i % 2 ? "md:order-2" : ""}`}>
                {prints.length > 0 ? <Pile prints={prints} title={p.title} g={`p${i}`} /> : <div aria-hidden className="mx-auto aspect-[4/5] w-full max-w-md border-[10px] border-white bg-[#ffb81c]/50 dark:border-[#2a1d40]" />}
                {more.length > 0 && <div className="mx-auto mt-6 flex max-w-md flex-wrap justify-center gap-3">{more.map((m, k) => <img key={m.id} data-lb={`p${i}`} tabIndex={0} src={m.src} alt={`${p.title}, print ${k + 5}`} loading="lazy" className="h-16 w-16 cursor-zoom-in border-4 border-white object-cover shadow-md dark:border-[#2a1d40]" />)}</div>}
              </div>
              <div className="md:col-span-6">
                <h2 data-reveal className="break-words text-[clamp(2.25rem,5.5vw,4.5rem)] font-extrabold leading-[.95] tracking-[-.04em]">{p.title}</h2>
                <p data-reveal="fade" className="mt-3 text-base font-medium opacity-70">{meta(p)}</p>
                {p.description && <p data-reveal className="mt-6 max-w-lg whitespace-pre-wrap text-lg leading-relaxed opacity-85">{p.description}</p>}
                {p.tags.length > 0 && <p data-reveal className="mt-6 flex flex-wrap gap-2 text-sm font-semibold">{p.tags.map((t, k) => <span key={t} className={`rounded-full px-3.5 py-1.5 ${CHIP[(i + k) % CHIP.length]}`}>{t}</span>)}</p>}
                <div className="mt-6 grid gap-4"><Embeds p={p} embeds={embeds} cls="border-4 border-white dark:border-[#2a1d40]" />{p.portfolio_external_links.length > 0 && <p className="flex flex-wrap gap-3 text-sm font-semibold">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full border-2 border-current px-4 py-2 transition hover:bg-[#ffb81c] hover:text-[#24123e]">{l.label} ↗</a>)}</p>}</div>
              </div>
            </div>
          </article>); })}
      </section>

      <section id="contact" className="scroll-mt-6 px-4 pb-16 pt-6 sm:px-8 md:pb-28"><div className="mx-auto max-w-7xl rounded-[2rem] bg-[#ffb81c] p-6 text-[#24123e] dark:bg-[#7c4dff] dark:text-white sm:p-12"><div className="grid gap-12 md:grid-cols-12">
        <div className="md:col-span-6">
          <h2 data-reveal className="text-[clamp(2.25rem,6vw,4.75rem)] font-extrabold leading-[.95] tracking-[-.04em]">Got a book, a poster or a wall?</h2>
          <div data-reveal className="mt-8 flex flex-col gap-2 text-lg font-medium">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="w-fit border-b-2 border-current">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="w-fit">{pf.phone}</a>}</div>
          {links.length > 0 && <p data-reveal className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-base font-semibold capitalize">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="hover:underline">{k}</a>)}</p>}
        </div>
        <div data-reveal className="md:col-span-6"><div className="rounded-3xl bg-white p-6 text-[#24123e] dark:bg-[#150d24] dark:text-[#ece6fb]">{preview ? <p className="text-sm opacity-70">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div></div>
      </div></div></section>
      {branding ? <footer className="px-5 pb-10 text-center text-xs opacity-60">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
    </div>
  );
}
