import EnquiryForm from "../EnquiryForm";
import Motion from "./Motion";
import { Embeds, TryingBar, avatar, d, imgs, meta, socials, src, year, type TplProps } from "./shared";

/** Free · models & actors. A casting-director's view: a portrait-led comp card, a frame strip, campaigns as contact sheets and a credits table. Light and dark follow the site setting. */
const pad = (n: number) => String(n).padStart(2, "0");
const LN = "border-[#111]/20 dark:border-white/20";
export default function Casting({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf); const all = projects.flatMap(imgs); const lead = pic || (all[0] ? src(all[0]) : null);
  const strip = all.slice(0, 4); const stats: [string, string][] = [["Based in", pf.location || "Available to travel"], ["Represents", pf.category || pf.title], ["Credits", projects.length ? String(projects.length) : "—"], ["Contact", pf.contact_email || pf.phone || "Via enquiry"]];
  return (
    <div id="top" data-tpl className={`min-h-screen overflow-x-clip bg-[#f7f6f3] text-[#111] dark:bg-[#0d0d0d] dark:text-[#f1efe9] ${trying ? "pt-8" : ""}`} style={{ fontFamily: '"Helvetica Neue", "Arial Nova", ui-sans-serif, system-ui, sans-serif' }}>
      <Motion /><TryingBar name={trying} sample={sample} />
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-6 text-[11px] uppercase tracking-[.3em] sm:px-8"><a href="#top" className="min-w-0 truncate font-semibold">{pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 gap-5"><a href="#portfolio" className="hover:underline">Portfolio</a>{projects.length > 0 && <a href="#credits" className="hidden hover:underline sm:inline">Credits</a>}<a href="#contact" className="hover:underline">Book</a></nav></header>

      <section className="mx-auto grid max-w-7xl items-end gap-10 px-5 pb-12 pt-4 sm:px-8 md:grid-cols-12 md:gap-14 md:pb-20">
        <div className="tpl-rise md:col-span-5" style={d(".05s")}>{lead ? <div><img src={lead} alt={pf.display_name} className="aspect-[3/4] w-full object-cover" /></div> : <div className={`aspect-[3/4] border ${LN}`} />}</div>
        <div className="md:col-span-7">
          <p className="tpl-rise text-xs uppercase tracking-[.4em] opacity-60" style={d(".1s")}>{pf.category || "Talent"}</p>
          <h1 className="tpl-rise mt-4 break-words text-[clamp(3rem,10.5vw,8.5rem)] font-extralight uppercase leading-[.88] tracking-[-.045em]" style={d(".16s")}>{pf.display_name}</h1>
          <p className="tpl-rise mt-5 text-[clamp(1.1rem,2.3vw,1.6rem)] font-light opacity-80" style={d(".22s")}>{pf.title}</p>
          {pf.bio && <p className="tpl-rise mt-7 max-w-lg whitespace-pre-wrap leading-relaxed opacity-75" style={d(".28s")}>{pf.bio}</p>}
          <dl className={`tpl-rise mt-9 grid grid-cols-2 border-y ${LN} sm:grid-cols-4`} style={d(".34s")}>{stats.map(([k, v]) => <div key={k} className={`min-w-0 px-0 py-4 sm:px-4 sm:first:pl-0 ${"sm:border-l " + LN} first:sm:border-l-0`}><dt className="text-[10px] uppercase tracking-[.3em] opacity-50">{k}</dt><dd className="mt-1.5 truncate text-sm font-medium">{v}</dd></div>)}</dl>
          <div className="tpl-rise mt-8 flex flex-wrap gap-3 text-xs font-semibold uppercase tracking-[.2em]" style={d(".4s")}><a href="#contact" className="bg-[#111] px-7 py-3.5 text-[#f7f6f3] transition hover:opacity-80 dark:bg-[#f1efe9] dark:text-[#0d0d0d]">Book {pf.display_name.split(" ")[0]}</a>{projects.length > 0 && <a href="#portfolio" className={`border ${LN} px-7 py-3.5 transition hover:bg-black/5 dark:hover:bg-white/10`}>View portfolio</a>}</div>
        </div>
      </section>

      {strip.length > 1 && <section aria-label="Comp card" className={`border-y ${LN}`}><div className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-[#111]/15 dark:bg-white/15 sm:grid-cols-4">{strip.map((m, i) => <figure key={m.id} data-reveal className="relative bg-[#f7f6f3] dark:bg-[#0d0d0d]"><img src={src(m)} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover" /><figcaption className="absolute left-2 top-2 bg-[#f7f6f3] px-1.5 py-0.5 font-mono text-[10px] text-[#111]">{pad(i + 1)}A</figcaption></figure>)}</div></section>}

      <section id="portfolio" className="mx-auto max-w-7xl scroll-mt-6 px-5 py-16 sm:px-8 md:py-28">
        <div className="mb-12 flex items-end justify-between gap-4"><h2 data-reveal className="text-[clamp(2rem,6vw,4.5rem)] font-extralight uppercase leading-none tracking-[-.04em]">Portfolio</h2><p data-reveal="fade" className="text-xs uppercase tracking-[.3em] opacity-50">{pad(all.length)} frames</p></div>
        {projects.length === 0 && <p className="opacity-60">No projects have been added yet.</p>}
        <div className="space-y-20 md:space-y-28">
          {projects.map((p, i) => { const m = imgs(p); return (
            <article key={p.id} id={`p${i}`} className="scroll-mt-6">
              <header className={`grid gap-2 border-t ${LN} pt-5 md:grid-cols-12 md:items-baseline`}><p data-reveal="fade" className="font-mono text-xs opacity-50 md:col-span-1">{pad(i + 1)}</p><h3 data-reveal className="break-words text-[clamp(1.5rem,3.4vw,2.6rem)] font-light uppercase leading-tight tracking-[-.02em] md:col-span-6">{p.title}</h3><p data-reveal="fade" className="text-xs uppercase tracking-[.22em] opacity-60 md:col-span-5 md:text-right">{meta(p)}</p></header>
              {p.description && <p data-reveal className="mt-5 max-w-xl whitespace-pre-wrap leading-relaxed opacity-75 md:ml-[8.33%]">{p.description}</p>}
              {m.length > 0 && <div className={`mt-8 grid gap-3 sm:gap-4 ${m.length === 1 ? "grid-cols-1" : m.length === 2 ? "grid-cols-2" : m.length === 4 ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2 md:grid-cols-3"}`}>{m.map((x, k) => <figure key={x.id} data-reveal className="relative overflow-hidden"><img src={src(x)} alt={k === 0 ? p.title : ""} loading="lazy" className={`w-full object-cover transition duration-700 hover:scale-[1.04] ${m.length === 1 ? "aspect-[16/10]" : "aspect-[3/4]"}`} /><figcaption className="absolute bottom-2 left-2 bg-[#f7f6f3] px-1.5 py-0.5 font-mono text-[10px] text-[#111]">{pad(i + 1)}-{pad(k + 1)}</figcaption></figure>)}</div>}
              <div className="mt-6 grid gap-4 md:ml-[8.33%]"><Embeds p={p} embeds={embeds} />{p.portfolio_external_links.length > 0 && <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="border-b border-current pb-0.5">{l.label} ↗</a>)}</p>}</div>
            </article>); })}
        </div>
      </section>

      {projects.length > 0 && <section id="credits" className={`scroll-mt-6 border-t ${LN}`}><div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-24">
        <h2 data-reveal className="mb-8 text-[clamp(2rem,6vw,4.5rem)] font-extralight uppercase leading-none tracking-[-.04em]">Credits</h2>
        <ul>{projects.map((p, i) => <li key={p.id} data-reveal="fade"><a href={`#p${i}`} className={`grid grid-cols-[3.5rem_1fr] items-baseline gap-x-4 gap-y-0.5 border-t ${LN} py-4 transition hover:bg-black/[.03] dark:hover:bg-white/[.05] sm:grid-cols-[4.5rem_1.6fr_1fr_1fr] sm:px-2`}><span className="font-mono text-sm opacity-60">{year(p) ?? "—"}</span><span className="min-w-0 text-lg font-light uppercase tracking-tight">{p.title}</span><span className="col-start-2 text-sm opacity-65 sm:col-start-auto">{p.role || "—"}</span><span className="col-start-2 text-sm opacity-45 sm:col-start-auto sm:text-right">{p.category || ""}</span></a></li>)}</ul></div></section>}

      <section id="contact" className="scroll-mt-6 bg-[#111] text-[#f7f6f3] dark:bg-[#f1efe9] dark:text-[#0d0d0d]"><div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24">
        <div className="md:col-span-6"><p data-reveal="fade" className="text-[11px] uppercase tracking-[.4em] opacity-60">Bookings &amp; representation</p><h2 data-reveal className="mt-4 text-[clamp(2.25rem,6.5vw,5.5rem)] font-extralight uppercase leading-[.92] tracking-[-.04em]">Available for your next shoot.</h2>
          <div data-reveal className="mt-8 space-y-1 text-lg">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="block w-fit border-b border-current">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="block w-fit opacity-75">{pf.phone}</a>}</div>
          {links.length > 0 && <div data-reveal className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-xs uppercase tracking-[.2em] opacity-75">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="hover:opacity-100">{k} ↗</a>)}</div>}</div>
        <div data-reveal className="md:col-span-6"><div className="bg-[#f7f6f3] p-5 text-[#111]">{preview ? <p className="text-sm opacity-70">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div></div>
      </div></section>
      {branding ? <footer className="bg-[#111] pb-8 text-center text-[11px] uppercase tracking-[.2em] text-[#f7f6f3]/50 dark:bg-[#f1efe9] dark:text-[#0d0d0d]/50">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-4 bg-[#111] dark:bg-[#f1efe9]" />}
    </div>
  );
}
