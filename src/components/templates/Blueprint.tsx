import EnquiryForm from "../EnquiryForm";
import Motion from "./Motion";
import { Embeds, TryingBar, avatar, d, imgs, meta, socials, src, type TplProps } from "./shared";

/** Free · architects & interior designers. Drafting-sheet look: a measured grid, a title block, numbered sheets with spec tables and framed drawings. Light and dark follow the site setting. */
const pad = (n: number) => String(n).padStart(2, "0");
const GRID = "[--bp:rgba(31,95,153,.09)] dark:[--bp:rgba(95,176,255,.09)]";
const GRID_STYLE = { backgroundImage: "linear-gradient(var(--bp) 1px, transparent 1px), linear-gradient(90deg, var(--bp) 1px, transparent 1px)", backgroundSize: "32px 32px" };
const LINE = "border-[#1f5f99]/40 dark:border-[#5fb0ff]/35";
const ACC = "text-[#1f5f99] dark:text-[#5fb0ff]";
const Mark = () => <>{["left-0 top-0", "right-0 top-0", "bottom-0 left-0", "bottom-0 right-0"].map((c) => <i key={c} aria-hidden className={`pointer-events-none absolute ${c} z-10 h-4 w-4 border-[#1f5f99] dark:border-[#5fb0ff] ${c.includes("left") ? "border-l-2" : "border-r-2"} ${c.includes("top") ? "border-t-2" : "border-b-2"}`} />)}</>;

export default function Blueprint({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf);
  const rows: [string, string][] = [["Practice", pf.display_name], ["Discipline", pf.category || pf.title], ["Location", pf.location || "Available remotely"], ["Sheets", projects.length ? `${pad(projects.length)} issued` : "In preparation"]];
  return (
    <div id="top" data-tpl className={`min-h-screen overflow-x-clip bg-[#eaf0f5] text-[#12324f] dark:bg-[#0a1624] dark:text-[#cfe3f5] ${GRID} ${trying ? "pt-8" : ""}`} style={{ ...GRID_STYLE, fontFamily: '"Helvetica Neue", "Segoe UI", ui-sans-serif, system-ui, sans-serif' }}>
      <Motion /><TryingBar name={trying} sample={sample} />
      <header className={`mx-auto flex max-w-7xl items-center justify-between gap-4 border-b ${LINE} px-5 py-4 font-mono text-[11px] uppercase tracking-[.2em] sm:px-8`}><a href="#top" className="min-w-0 truncate">Sheet A-00 · {pf.display_name}</a><nav aria-label="Sections" className="flex shrink-0 gap-5"><a href="#work" className="hover:underline">Sheets</a><a href="#contact" className="hover:underline">Contact</a></nav></header>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-14 pt-12 sm:px-8 md:grid-cols-12 md:pb-20 md:pt-20">
        <div className="md:col-span-7">
          <p className={`tpl-rise font-mono text-xs uppercase tracking-[.3em] ${ACC}`}>{pf.category || "Architecture"} / General arrangement</p>
          <h1 className="tpl-rise mt-5 break-words text-[clamp(2.6rem,8vw,6.25rem)] font-light uppercase leading-[.95] tracking-[-.03em]" style={d(".08s")}>{pf.display_name}</h1>
          <p className="tpl-rise mt-4 text-[clamp(1.1rem,2.4vw,1.7rem)] font-light opacity-80" style={d(".16s")}>{pf.title}</p>
          {pf.bio && <p className="tpl-rise mt-8 max-w-xl whitespace-pre-wrap leading-relaxed opacity-80" style={d(".24s")}>{pf.bio}</p>}
          <div className="tpl-rise mt-9 flex flex-wrap gap-3 text-sm" style={d(".3s")}><a href="#contact" className="border border-[#12324f] bg-[#12324f] px-6 py-3 font-medium text-[#eaf0f5] transition hover:bg-[#1f5f99] dark:border-[#5fb0ff] dark:bg-[#5fb0ff] dark:text-[#0a1624]">Request a consultation</a>{projects.length > 0 && <a href="#work" className={`border ${LINE} px-6 py-3 transition hover:bg-[#1f5f99]/10`}>View drawing set</a>}</div>
        </div>
        <aside data-reveal className={`relative self-start border ${LINE} bg-[#eaf0f5]/80 dark:bg-[#0a1624]/80 md:col-span-5`} aria-label="Title block"><Mark />
          {pic && <img src={pic} alt={pf.display_name} className={`aspect-[16/10] w-full border-b ${LINE} object-cover`} />}
          <dl className="divide-y divide-[#1f5f99]/25 font-mono text-xs dark:divide-[#5fb0ff]/25">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[7rem_1fr] gap-3 px-4 py-3"><dt className="uppercase tracking-[.18em] opacity-55">{k}</dt><dd className="min-w-0">{v}</dd></div>)}</dl>
        </aside>
      </section>

      {projects.length > 0 && <section aria-label="Drawing index" className={`border-y ${LINE} bg-[#eaf0f5]/70 dark:bg-[#0a1624]/70`}><div className="mx-auto max-w-7xl px-5 py-5 sm:px-8"><p className="font-mono text-[11px] uppercase tracking-[.25em] opacity-60">Drawing index</p>
        <ul className="mt-3 grid gap-x-8 gap-y-1 font-mono text-sm sm:grid-cols-2 lg:grid-cols-3">{projects.slice(0, 12).map((p, i) => <li key={p.id}><a href={`#p${i}`} className="flex gap-3 py-1 transition hover:translate-x-1"><span className={ACC}>A-{pad(i + 1)}</span><span className="truncate">{p.title}</span></a></li>)}</ul></div></section>}

      <section id="work" className="mx-auto max-w-7xl scroll-mt-6 px-5 py-14 sm:px-8 md:py-24">
        {projects.length === 0 && <p className="opacity-60">No projects have been added yet.</p>}
        <div className="space-y-20 md:space-y-32">
          {projects.map((p, i) => { const m = imgs(p); return (
            <article key={p.id} id={`p${i}`} className="scroll-mt-6">
              <header data-reveal="fade" className={`flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#1f5f99] pb-3 dark:border-[#5fb0ff]`}><h2 className="min-w-0 break-words text-[clamp(1.75rem,4.4vw,3.5rem)] font-light uppercase leading-none tracking-[-.02em]">{p.title}</h2><p className={`font-mono text-sm ${ACC}`}>SHEET A-{pad(i + 1)}</p></header>
              <div className="mt-8 grid gap-8 md:grid-cols-12 md:gap-10">
                <div className="md:col-span-4">
                  <dl data-reveal className={`border ${LINE} font-mono text-xs`}>{([["Type", p.category], ["Role", p.role], ["Year", p.project_date ? String(new Date(p.project_date).getFullYear()) : null], ["Scope", p.tags?.length ? p.tags.join(", ") : null]] as [string, string | null][]).filter(([, v]) => v).map(([k, v]) => <div key={k} className={`grid grid-cols-[4.5rem_1fr] gap-3 border-b ${LINE} px-3 py-2.5 last:border-b-0`}><dt className="uppercase tracking-[.16em] opacity-55">{k}</dt><dd className="min-w-0">{v}</dd></div>)}</dl>
                  {p.description && <p data-reveal className="mt-6 whitespace-pre-wrap leading-relaxed opacity-85">{p.description}</p>}
                  {p.portfolio_external_links.length > 0 && <p data-reveal className="mt-5 flex flex-wrap gap-x-5 gap-y-1 font-mono text-sm">{p.portfolio_external_links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="border-b border-current pb-0.5">{l.label} ↗</a>)}</p>}
                </div>
                <div className="space-y-4 md:col-span-8">
                  {m[0] ? <figure data-reveal className="relative"><Mark /><div className={`overflow-hidden border ${LINE} p-2`}><img src={src(m[0])} alt={p.title} loading="lazy" className="aspect-[3/2] w-full object-cover" /></div><figcaption className="mt-2 font-mono text-[11px] uppercase tracking-[.18em] opacity-55">Fig. 01 — {p.title}</figcaption></figure> : <div className={`aspect-[3/2] border border-dashed ${LINE}`} />}
                  {m.length > 1 && <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">{m.slice(1, 4).map((x, k) => <figure key={x.id} data-reveal><div className={`overflow-hidden border ${LINE} p-1.5`}><img src={src(x)} alt="" loading="lazy" className="aspect-square w-full object-cover" /></div><figcaption className="mt-1.5 font-mono text-[10px] uppercase tracking-[.18em] opacity-50">Fig. {pad(k + 2)}</figcaption></figure>)}</div>}
                  <Embeds p={p} embeds={embeds} cls={`border ${LINE}`} />
                </div>
              </div>
            </article>); })}
        </div>
      </section>

      <section id="contact" className={`scroll-mt-6 border-t ${LINE}`}><div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24">
        <div className="md:col-span-6"><p data-reveal="fade" className={`font-mono text-xs uppercase tracking-[.3em] ${ACC}`}>Enquiries</p><h2 data-reveal className="mt-4 text-[clamp(2rem,5vw,3.75rem)] font-light uppercase leading-[1] tracking-[-.03em]">Let’s draw up your brief.</h2>
          <div data-reveal className="mt-8 space-y-1 font-mono text-sm">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="block w-fit border-b border-current">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="block w-fit opacity-75">{pf.phone}</a>}</div>
          {links.length > 0 && <div data-reveal className="mt-6 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs uppercase tracking-[.16em] opacity-75">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="hover:opacity-100">{k} ↗</a>)}</div>}</div>
        <div data-reveal className={`border ${LINE} bg-[#eaf0f5]/85 p-5 dark:bg-[#0a1624]/85 md:col-span-6`}>{preview ? <p className="text-sm opacity-60">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div>
      </div></section>
      {branding ? <footer className={`border-t ${LINE} py-6 text-center font-mono text-[11px] uppercase tracking-[.18em] opacity-60`}>Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-4" />}
    </div>
  );
}
