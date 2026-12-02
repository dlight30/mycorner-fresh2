import EnquiryForm from "./EnquiryForm";
import Aperture from "./templates/Aperture";
import Brief from "./templates/Brief";
import Index from "./templates/Index";
import Folio from "./templates/Folio";
import Bento from "./templates/Bento";
import Blueprint from "./templates/Blueprint";
import Stage from "./templates/Stage";
import Casting from "./templates/Casting";
import Lookbook from "./templates/Lookbook";
import Reel from "./templates/Reel";
import Vows from "./templates/Vows";
import Gouache from "./templates/Gouache";
import Handle from "./templates/Handle";
import Byline from "./templates/Byline";
import Pitch from "./templates/Pitch";
import Flow from "./templates/Flow";
import Dwelling from "./templates/Dwelling";
import type { TplProps } from "./templates/shared";
import { SOCIALS, embedUrl, publicUrl, type Media, type PP, type Project } from "@/lib/portfolio";

const imgs = (p: Project): Media[] => [...p.portfolio_media].sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order);
const src = (m: Media) => publicUrl("portfolio", m.path);

function Links({ p, embeds }: { p: Project; embeds: boolean }) {
  const ls = p.portfolio_external_links; if (!ls.length) return null;
  return (
    <div className="mt-4 space-y-3">
      {(embeds ? ls : []).map((l) => embedUrl(l.url)).filter(Boolean).map((u) => <div key={u} className="aspect-video overflow-hidden rounded-2xl bg-ink/5"><iframe src={u!} title="Video" loading="lazy" allowFullScreen className="h-full w-full" /></div>)}
      <div className="flex flex-wrap gap-2">{ls.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white bg-white/80 px-3.5 py-1.5 text-sm font-medium text-steel hover:bg-white">{l.label} <span className="text-mist">· {l.kind}</span></a>)}</div>
    </div>
  );
}
function Head({ p }: { p: Project }) {
  const meta = [p.category, p.role, p.project_date && new Date(p.project_date).getFullYear()].filter(Boolean).join(" · ");
  return (<><h3 className="text-xl font-semibold tracking-tight">{p.title}{p.featured && <span className="ml-2 rounded-full bg-steel/10 px-2 py-0.5 align-middle text-xs font-medium text-steel">Featured</span>}</h3>{meta && <p className="mt-0.5 text-sm text-mist">{meta}</p>}{p.description && <p className="mt-3 max-w-2xl whitespace-pre-wrap leading-relaxed">{p.description}</p>}{p.tags.length > 0 && <p className="mt-3 flex flex-wrap gap-1.5">{p.tags.map((t) => <span key={t} className="rounded-full bg-steel/10 px-2.5 py-0.5 text-xs text-steel">{t}</span>)}</p>}</>);
}

/** Templates with their own full-page layout. gallery, showcase and editorial keep rendering below, exactly as before. */
const FULL: Partial<Record<string, (p: TplProps) => JSX.Element>> = { aperture: Aperture, brief: Brief, index: Index, folio: Folio, bento: Bento, blueprint: Blueprint, stage: Stage, casting: Casting, lookbook: Lookbook, reel: Reel, vows: Vows, gouache: Gouache, handle: Handle, byline: Byline, pitch: Pitch, flow: Flow, dwelling: Dwelling };

export default function PublicPortfolio({ pf, projects, preview, branding = true, embeds = true, trying, sample }: { pf: PP; projects: Project[]; preview: boolean; branding?: boolean; embeds?: boolean; trying?: string; sample?: boolean }) {
  const Full = FULL[pf.template]; if (Full) return <Full pf={pf} projects={projects} preview={preview} branding={branding} embeds={embeds} trying={trying} sample={sample} />;
  const links = [...SOCIALS.filter((s) => pf.socials?.[s]).map((s) => [s, pf.socials[s]]), ...(pf.website ? [["website", pf.website]] : [])];
  return (
    <div data-site className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      {trying && <p className="mb-4 rounded-2xl bg-steel/10 px-4 py-3 text-sm">Trying the {trying} template {sample ? "with sample content" : "with your real content"}. Nothing is saved until you choose it.</p>}
      {preview && <p className="mb-4 rounded-2xl bg-steel/10 px-4 py-3 text-sm">Preview. Only you can see this until you publish.</p>}
      <header className="glass p-6 sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          {pf.avatar_path && <img src={publicUrl("portfolio-avatars", pf.avatar_path)} alt={pf.display_name} className="h-28 w-28 rounded-full border-4 border-white object-cover shadow-glass" />}
          <div><h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{pf.display_name}</h1><p className="mt-1 text-lg text-mist">{pf.title}{pf.location ? ` · ${pf.location}` : ""}</p></div>
        </div>
        {pf.bio && <p className="mt-6 max-w-2xl whitespace-pre-wrap text-lg leading-relaxed">{pf.bio}</p>}
        <div className="mt-6 flex flex-wrap gap-2">
          {links.map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-4 !py-2 capitalize">{k}</a>)}
          {pf.contact_email && <a href={`mailto:${pf.contact_email}`} className="btn-ghost !px-4 !py-2">{pf.contact_email}</a>}
          {pf.phone && <a href={`tel:${pf.phone}`} className="btn-ghost !px-4 !py-2">{pf.phone}</a>}
          <a href="#contact" className="btn !px-4 !py-2">Send an enquiry</a>
        </div>
      </header>
      <main className="mt-8 space-y-8">
        {projects.length === 0 && <p className="glass-solid p-8 text-center text-mist">No projects have been added yet.</p>}
        {pf.template === "gallery" && projects.map((p) => (
          <article key={p.id} className="glass-solid p-5 sm:p-7"><Head p={p} />
            {imgs(p).length > 0 && <div className="mt-5 columns-2 gap-3 md:columns-3">{imgs(p).map((m) => <img key={m.id} src={src(m)} alt={p.title} loading="lazy" className="mb-3 w-full rounded-2xl" />)}</div>}<Links p={p} embeds={embeds} /></article>))}
        {pf.template === "showcase" && <div className="grid gap-6 md:grid-cols-2">{projects.map((p) => { const m = imgs(p); return (
          <article key={p.id} className="glass-solid flex flex-col p-5">{m[0] && <img src={src(m[0])} alt={p.title} loading="lazy" className="mb-4 aspect-[4/3] w-full rounded-2xl object-cover" />}
            {m.length > 1 && <div className="-mt-1 mb-4 grid grid-cols-4 gap-2">{m.slice(1, 5).map((x) => <img key={x.id} src={src(x)} alt="" loading="lazy" className="aspect-square rounded-xl object-cover" />)}</div>}<Head p={p} /><Links p={p} embeds={embeds} /></article>); })}</div>}
        {pf.template === "editorial" && projects.map((p) => { const m = imgs(p); return (
          <article key={p.id} className="glass-solid p-6 sm:p-10">{m[0] && <img src={src(m[0])} alt={p.title} loading="lazy" className="mb-6 max-h-[560px] w-full rounded-3xl object-cover" />}<Head p={p} />
            {m.length > 1 && <div className="mt-5 grid grid-cols-2 gap-3">{m.slice(1).map((x) => <img key={x.id} src={src(x)} alt="" loading="lazy" className="rounded-2xl" />)}</div>}<Links p={p} embeds={embeds} /></article>); })}
        <section id="contact" className="glass-solid p-6 sm:p-8"><h2 className="text-2xl font-semibold">Get in touch</h2><p className="mb-5 mt-1 text-sm text-mist">Send {pf.display_name} a message.</p>
          {preview ? <p className="text-sm text-mist">The enquiry form goes live when you publish.</p> : <EnquiryForm userId={pf.user_id} name={pf.display_name} />}</section>
      </main>
      {branding ? <footer className="py-10 text-center text-sm text-mist">Made with <a href={process.env.NEXT_PUBLIC_SITE_URL ?? "/"} className="font-medium text-steel underline">My Corner</a></footer> : <div className="h-10" />}
    </div>
  );
}
