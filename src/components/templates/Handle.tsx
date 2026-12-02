import EnquiryForm from "../EnquiryForm";
import Lightbox from "./Lightbox";
import Motion from "./Motion";
import { Carousel, Filter } from "./HandleFx";
import { Embeds, TryingBar, avatar, d, imgs, meta, socials, src, type TplProps } from "./shared";

/** Premium · content creators, social media managers & digital marketers. A profile page: story-ring highlights, a sticky profile card with live numbers, and every project as a post with a swipeable carousel. Light and dark follow the site setting. */
const RING = "bg-gradient-to-tr from-[#00a389] via-[#4a6bff] to-[#ff4f64] p-[3px]";
const CARD = "rounded-[1.75rem] bg-white p-4 shadow-[0_1px_0_rgba(12,26,43,.04),0_18px_40px_-24px_rgba(12,26,43,.35)] dark:bg-[#0f1c2a] sm:p-5";

export default function Handle({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf); const covers = projects.map((p) => imgs(p)[0]);
  const faceSrc = pic ?? (covers.find(Boolean) ? src(covers.find(Boolean)!) : null);
  const cats = Array.from(new Set(projects.map((p) => p.category).filter((c): c is string => !!c)));
  const stats: [string, number][] = [["Projects", projects.length], ["Images", projects.reduce((n, p) => n + p.portfolio_media.length, 0)], ["Topics", new Set(projects.flatMap((p) => p.tags)).size]];
  return (
    <div id="top" data-tpl className={`min-h-screen overflow-x-clip bg-[#eaf1f4] text-[#0c1a2b] dark:bg-[#08121c] dark:text-[#e6eef4] ${trying ? "pt-8" : ""}`} style={{ fontFamily: '"SF Pro Display", "Segoe UI Variable Display", "Avenir Next", ui-sans-serif, system-ui, sans-serif', ["--curtain" as string]: "#eaf1f4" }}>
      <Motion /><Lightbox /><TryingBar name={trying} sample={sample} />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 sm:px-6 md:grid-cols-[340px_minmax(0,1fr)] md:gap-12 md:py-12">
        <aside className="md:sticky md:top-6 md:self-start">
          <div className="tpl-rise" style={d(".05s")}>
            <div className={`w-fit rounded-full ${RING}`}>{faceSrc ? <img src={faceSrc} alt={pf.display_name} className="h-28 w-28 rounded-full border-4 border-[#eaf1f4] object-cover dark:border-[#08121c]" /> : <span aria-hidden className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#eaf1f4] bg-white text-4xl font-bold dark:border-[#08121c] dark:bg-[#0f1c2a]">{pf.display_name.slice(0, 1)}</span>}</div>
            <h1 className="mt-5 break-words text-4xl font-bold leading-[1.02] tracking-[-.035em] sm:text-5xl">{pf.display_name}</h1>
            <p className="mt-2 text-lg font-medium opacity-80">{pf.title}</p>
            {pf.location && <p className="mt-1 text-sm opacity-60">{pf.location}</p>}
            {pf.bio && <p className="mt-5 whitespace-pre-wrap leading-relaxed opacity-85">{pf.bio}</p>}
            <dl className="mt-6 grid grid-cols-3 gap-2 text-center">{stats.map(([k, v]) => <div key={k} className="rounded-2xl bg-white px-2 py-3 dark:bg-[#0f1c2a]"><dd className="text-2xl font-bold tabular-nums">{v}</dd><dt className="text-xs opacity-60">{k}</dt></div>)}</dl>
            <a href="#contact" className="mt-5 block rounded-full bg-[#0c1a2b] px-6 py-3.5 text-center text-sm font-semibold text-white transition hover:bg-[#1b3550] dark:bg-[#e6eef4] dark:text-[#08121c] dark:hover:bg-white">Work with {pf.display_name.split(" ")[0]}</a>
            {links.length > 0 && <p className="mt-4 flex flex-wrap gap-2 text-sm font-medium capitalize">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="rounded-full bg-white px-4 py-2 transition hover:bg-white/60 dark:bg-white/10 dark:hover:bg-white/15">{k}</a>)}</p>}
          </div>
        </aside>

        <main className="min-w-0">
          {projects.length > 0 && <nav aria-label="Highlights" className="tpl-rise -mx-4 mb-6 sm:mx-0" style={d(".12s")}><ul className="flex gap-4 overflow-x-auto px-4 pb-2 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{projects.map((p, i) => { const c = covers[i]; return (
            <li key={p.id} className="w-[4.75rem] shrink-0 text-center"><a href={`#post${i}`} className="group block"><span className={`mx-auto block h-[4.5rem] w-[4.5rem] rounded-full ${RING} transition group-hover:scale-105`}>{c ? <img src={src(c)} alt="" className="h-full w-full rounded-full border-[3px] border-[#eaf1f4] object-cover dark:border-[#08121c]" /> : <span className="block h-full w-full rounded-full border-[3px] border-[#eaf1f4] bg-white dark:border-[#08121c] dark:bg-[#0f1c2a]" />}</span><span className="mt-1.5 block truncate text-xs opacity-75">{p.title}</span></a></li>); })}</ul></nav>}

          {projects.length === 0 && <p className={`${CARD} text-center opacity-70`}>No projects have been added yet.</p>}
          {projects.length > 0 && <Filter cats={cats}>{projects.map((p, i) => { const slides = imgs(p).map((m) => ({ id: m.id, src: src(m) })); const c = covers[i]; return (
            <article key={p.id} id={`post${i}`} data-cat={p.category ?? ""} className={`scroll-mt-6 ${CARD}`}>
              <header className="flex items-center gap-3">{c ? <img src={src(c)} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" /> : <span aria-hidden className="h-10 w-10 shrink-0 rounded-full bg-[#0c1a2b]/10" />}<div className="min-w-0"><h2 className="truncate font-semibold">{p.title}</h2><p className="truncate text-sm opacity-60">{meta(p)}</p></div></header>
              {slides.length > 0 && <div className="mt-4"><Carousel slides={slides} title={p.title} g={`post${i}`} /></div>}
              {p.description && <p className="mt-4 whitespace-pre-wrap leading-relaxed">{p.description}</p>}
              {p.tags.length > 0 && <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm font-medium text-[#007a68] dark:text-[#3ddbc0]">{p.tags.map((t) => <span key={t}>#{t.replace(/\s+/g, "").toLowerCase()}</span>)}</p>}
              <div className="grid gap-3 empty:hidden"><Embeds p={p} embeds={embeds} cls="mt-4 rounded-2xl" />{p.portfolio_external_links.length > 0 && <p className="mt-4 flex flex-wrap gap-2 text-sm font-medium">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#eaf1f4] px-4 py-2 transition hover:bg-[#dbe7ec] dark:bg-white/10 dark:hover:bg-white/15">{l.label} ↗</a>)}</p>}</div>
            </article>); })}</Filter>}

          <section id="contact" className={`mt-6 scroll-mt-6 ${CARD}`}>
            <h2 className="text-2xl font-bold tracking-[-.02em]">Let’s make something people share</h2>
            <p className="mb-5 mt-1 text-sm opacity-65">Send {pf.display_name.split(" ")[0]} a message about a campaign, a series or a collaboration.</p>
            {preview ? <p className="text-sm opacity-65">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}
            {(pf.contact_email || pf.phone) && <p className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-sm opacity-75">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="underline">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="underline">{pf.phone}</a>}</p>}
          </section>
          {branding ? <footer className="py-8 text-center text-xs opacity-50">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-8" />}
        </main>
      </div>
    </div>
  );
}
