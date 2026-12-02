import EnquiryForm from "../EnquiryForm";
import Motion from "./Motion";
import { Embeds, TryingBar, avatar, d, imgs, meta, socials, src, type TplProps } from "./shared";

/** Premium · developers & designers. Sticky identity rail with a live scroll tracker, numbered project index, browser-framed case studies. */
const ACC = "#c6ff3d";
const pad = (n: number) => String(n).padStart(2, "0");
const host = (u?: string) => { try { return u ? new URL(u).hostname.replace(/^www\./, "") : "preview"; } catch { return "preview"; } };

export default function Index({ pf, projects, preview, branding, embeds, trying, sample }: TplProps) {
  const links = socials(pf); const pic = avatar(pf);
  return (
    <div data-tpl className="dark min-h-screen overflow-x-clip bg-[#0b0c0e] text-[#e9ecef]" style={{ fontFamily: 'ui-sans-serif, system-ui, "Segoe UI", sans-serif' }}>
      <Motion /><TryingBar name={trying} sample={sample} />
      <div className={`mx-auto grid max-w-[1400px] lg:grid-cols-[360px_1fr] ${trying ? "pt-8" : ""}`}>
        <aside className="flex flex-col justify-between gap-10 px-5 py-10 sm:px-10 lg:sticky lg:top-0 lg:h-screen lg:py-12 lg:pr-8">
          <div className="space-y-8">
            <div className="tpl-rise flex items-center gap-4">{pic && <img src={pic} alt={pf.display_name} className="h-14 w-14 rounded-full border border-white/15 object-cover" />}<p className="font-mono text-[11px] uppercase tracking-[.2em] text-white/50">{pf.category || "Portfolio"}{pf.location ? ` / ${pf.location}` : ""}</p></div>
            <div className="tpl-rise" style={d(".12s")}><h1 className="break-words text-4xl font-semibold leading-[1] tracking-[-.04em] sm:text-5xl lg:text-[2.75rem]">{pf.display_name}</h1><p className="mt-3 text-lg" style={{ color: ACC }}>{pf.title}</p></div>
            {pf.bio && <p className="tpl-rise max-w-md whitespace-pre-wrap text-[15px] leading-relaxed text-white/65" style={d(".24s")}>{pf.bio}</p>}
            {projects.length > 0 && <nav aria-label="Projects" className="relative hidden pl-5 lg:block"><span className="absolute inset-y-0 left-0 w-px bg-white/10" /><span className="absolute inset-y-0 left-0 w-px origin-top" style={{ background: ACC, transform: "scaleY(var(--p, 0))" }} />
              <ul className="space-y-2.5 font-mono text-xs">{projects.slice(0, 8).map((p, i) => <li key={p.id}><a href={`#p${i}`} className="flex gap-3 text-white/45 transition hover:text-white"><span style={{ color: ACC }}>{pad(i + 1)}</span><span className="truncate">{p.title}</span></a></li>)}</ul></nav>}
          </div>
          <div className="space-y-4"><div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-white/55">{links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="transition hover:text-white">{k} ↗</a>)}</div>
            <a href="#contact" className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-black transition hover:brightness-110" style={{ background: ACC }}>Start a conversation <span aria-hidden>→</span></a></div>
        </aside>

        <main className="px-5 pb-24 sm:px-10 lg:py-12 lg:pl-8">
          {projects.length === 0 && <p className="py-20 text-white/55">No projects have been added yet.</p>}
          {projects.map((p, i) => { const m = imgs(p); const first = p.portfolio_external_links[0]?.url; return (
            <article key={p.id} id={`p${i}`} className="scroll-mt-8 border-t border-white/10 py-12 first:border-t-0 first:pt-0 lg:py-16">
              <div data-reveal className="flex items-baseline gap-4"><span className="font-mono text-sm" style={{ color: ACC }}>{pad(i + 1)}</span><span className="font-mono text-xs uppercase tracking-[.18em] text-white/45">{meta(p)}</span></div>
              <h2 data-reveal className="group mt-3 break-words text-[clamp(2rem,5.2vw,4.25rem)] font-semibold leading-[1] tracking-[-.04em]">{p.title}</h2>
              {p.tags?.length > 0 && <ul data-reveal className="mt-5 flex flex-wrap gap-2">{p.tags.map((t) => <li key={t} className="rounded-full border border-white/15 px-3 py-1 font-mono text-[11px] text-white/70">{t}</li>)}</ul>}
              {p.description && <p data-reveal className="mt-6 max-w-2xl whitespace-pre-wrap leading-relaxed text-white/65">{p.description}</p>}
              {m[0] && <div data-reveal className="mt-8 overflow-hidden rounded-xl border border-white/10 bg-[#12141a] shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)]">
                <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">{["#ff5f57", "#febc2e", "#28c840"].map((c) => <i key={c} className="h-2.5 w-2.5 rounded-full" style={{ background: c, opacity: .8 }} />)}<span className="ml-3 truncate rounded-md bg-white/5 px-3 py-1 font-mono text-[11px] text-white/40">{host(first)}</span></div>
                <img src={src(m[0])} alt={p.title} loading="lazy" className="h-auto w-full" /></div>}
              {m.length > 1 && <div className="mt-4 grid grid-cols-2 items-start gap-4">{m.slice(1).map((x) => <div key={x.id} data-reveal className="overflow-hidden rounded-lg border border-white/10"><img src={src(x)} alt="" loading="lazy" className="h-auto w-full transition duration-700 hover:scale-[1.03]" /></div>)}</div>}
              <div className="mt-6 grid gap-4"><Embeds p={p} embeds={embeds} cls="rounded-xl border border-white/10" />
                {p.portfolio_external_links.length > 0 && <ul data-reveal>{p.portfolio_external_links.map((l) => <li key={l.id}><a href={l.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between border-t border-white/10 py-3 font-mono text-sm text-white/75 transition hover:pl-2 hover:text-[#c6ff3d]"><span>{l.label}</span><span className="text-white/40">{l.kind} ↗</span></a></li>)}</ul>}</div>
            </article>); })}

          <section id="contact" className="scroll-mt-8 border-t border-white/10 pt-16"><div className="grid gap-10 xl:grid-cols-2">
            <div><p data-reveal className="font-mono text-xs uppercase tracking-[.2em] text-white/45">Contact</p><h2 data-reveal className="mt-4 text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-[1] tracking-[-.04em]">Have something in mind?</h2>
              <div data-reveal className="mt-6 flex flex-col gap-1 font-mono text-sm">{pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="w-fit hover:text-[#c6ff3d]">{pf.contact_email}</a>}{pf.phone && <a href={`tel:${pf.phone}`} className="w-fit text-white/60 hover:text-white">{pf.phone}</a>}</div></div>
            <div data-reveal>{preview ? <p className="text-sm text-white/55">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</div>
          </div></section>
          {branding ? <footer className="pt-16 font-mono text-xs text-white/35">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="underline">My Corner</a></footer> : <div className="h-6" />}
        </main>
      </div>
    </div>
  );
}
