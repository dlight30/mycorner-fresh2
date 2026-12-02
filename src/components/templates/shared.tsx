import { SOCIALS, embedUrl, publicUrl, type Media, type PP, type Project } from "@/lib/portfolio";
/** CSS custom property for staggering the .tpl-rise entrance. */
export const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
export type TplProps = { pf: PP; projects: Project[]; preview: boolean; branding: boolean; embeds: boolean; trying?: string; sample?: boolean };
export const imgs = (p: Project): Media[] => [...p.portfolio_media].sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order);
export const src = (m: Media) => publicUrl("portfolio", m.path);
export const avatar = (pf: PP) => (pf.avatar_path ? publicUrl("portfolio-avatars", pf.avatar_path) : null);
export const socials = (pf: PP): [string, string][] => [...SOCIALS.filter((s) => pf.socials?.[s]).map((s) => [s, pf.socials[s]] as [string, string]), ...(pf.website ? [["website", pf.website] as [string, string]] : [])];
export const year = (p: Project) => (p.project_date ? String(new Date(p.project_date).getFullYear()) : null);
export const meta = (p: Project) => [p.category, p.role, year(p)].filter(Boolean).join(" · ");
/** Video embeds (a Pro feature, passed in as `embeds`) as 16:9 frames. */
export function Embeds({ p, embeds, cls = "" }: { p: Project; embeds: boolean; cls?: string }) {
  const us = embeds ? p.portfolio_external_links.map((l) => embedUrl(l.url)).filter(Boolean) as string[] : [];
  return <>{us.map((u) => <div key={u} data-reveal="up" className={`aspect-video overflow-hidden ${cls}`}><iframe src={u} title={`${p.title} video`} loading="lazy" allowFullScreen className="h-full w-full" /></div>)}</>;
}
export function TryingBar({ name, sample }: { name?: string; sample?: boolean }) {
  return name ? <p className="fixed inset-x-0 top-0 z-50 bg-[#c6ff3d] px-4 py-2 text-center text-xs font-medium text-black">Trying the {name} template {sample ? "with sample content so you can explore a full website. Your own work replaces it as you add it" : "with your real content"}. Nothing is saved until you choose it.</p> : null;
}
