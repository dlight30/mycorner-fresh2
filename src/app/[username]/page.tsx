import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import PublicBusiness from "@/components/PublicBusiness";
import PublicPortfolio from "@/components/PublicPortfolio";
import { BIZ_TEMPLATES, bizUrl } from "@/lib/business";
import { cleanBrand } from "@/lib/brand";
import { sampleBusiness, sampleProjects, samplePF } from "@/lib/samples";
import { getBusiness, renderableBizTemplate } from "@/lib/business-server";
import { TEMPLATES, publicUrl } from "@/lib/portfolio";
import { getPortfolio, renderableTemplate } from "@/lib/portfolio-server";
import { createClient } from "@/lib/supabase/server";
import { pageCanonical } from "@/lib/site-url";
import { jsonLd } from "@/lib/seo";
import ProductLinks from "@/components/ProductLinks";
const feat = async (uid: string, k: string, p_kind: "portfolio" | "business") => !!(await createClient().rpc("public_feature", { uid, k, p_kind })).data;
export const dynamic = "force-dynamic";
type SP = { preview_template?: string; preview_style?: string; preview_accent?: string; preview_font?: string; preview_radius?: string; sample?: string };
type P = { params: { username: string }; searchParams?: SP };
const isOwner = async (uid: string) => (await createClient().auth.getUser()).data.user?.id === uid;
/** Lets an owner see their own real page in any template (including ones their plan locks) without saving. Anyone else gets the normal page. */
async function tryTemplate(uid: string, id?: string) {
  const t = TEMPLATES.find((x) => x.id === id); if (!t) return null;
  const { data: { user } } = await createClient().auth.getUser();
  return user?.id === uid ? t : null;
}
export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const canonical = pageCanonical(params.username, headers().get("host")); // https://mycorner.sbs/username; none on a customer's own domain
  const d = await getPortfolio(params.username);
  if (d) {
    const { pf, projects, preview } = d; const m = projects.flatMap((p) => p.portfolio_media)[0];
    const image = m ? publicUrl("portfolio", m.path) : pf.avatar_path ? publicUrl("portfolio-avatars", pf.avatar_path) : undefined;
    const title = `${pf.display_name} · ${pf.title}`; const description = (pf.bio || `${pf.title} on My Corner`).slice(0, 160);
    return { title, description, ...(canonical ? { alternates: { canonical } } : {}), robots: preview || searchParams?.preview_template ? { index: false } : undefined, openGraph: { ...(canonical ? { url: canonical } : {}), title, description, type: "profile", images: image ? [image] : [] }, twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : [] } };
  }
  const b = await getBusiness(params.username);
  if (!b) return { title: "Page not found" };
  const { biz, items, preview } = b; const first = items.flatMap((i) => i.business_item_images)[0];
  const image = biz.cover_path ? bizUrl("business-brand", biz.cover_path) : biz.logo_path ? bizUrl("business-brand", biz.logo_path) : first ? bizUrl("business", first.path) : undefined;
  const title = `${biz.name} · ${biz.category}`; const description = (biz.description || `${biz.name} on My Corner`).slice(0, 160);
  return { title, description, ...(canonical ? { alternates: { canonical } } : {}), robots: preview || searchParams?.preview_template ? { index: false } : undefined, openGraph: { ...(canonical ? { url: canonical } : {}), title, description, type: "website", images: image ? [image] : [] }, twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : [] } };
}
/** The page's own address: https://mycorner.sbs/username on the platform, or the customer's own host on a connected domain or subdomain. */
const selfUrl = async (username: string) => { const host = headers().get("host"); return pageCanonical(username, host) ?? `https://${host ?? ""}/`; };
type PF = NonNullable<Awaited<ReturnType<typeof getPortfolio>>>["pf"]; type BZ = NonNullable<Awaited<ReturnType<typeof getBusiness>>>["biz"];
async function personLd(pf: PF, username: string) {
  const url = await selfUrl(username);
  return { "@context": "https://schema.org", "@type": "ProfilePage", url, name: `${pf.display_name} · ${pf.title}`, mainEntity: { "@type": "Person", name: pf.display_name, jobTitle: pf.title, url, ...(pf.bio ? { description: pf.bio.slice(0, 300) } : {}), ...(pf.avatar_path ? { image: publicUrl("portfolio-avatars", pf.avatar_path) } : {}) } };
}
async function orgLd(biz: BZ, username: string) {
  const url = await selfUrl(username);
  return { "@context": "https://schema.org", "@type": "Organization", name: biz.name, url, ...(biz.description ? { description: biz.description.slice(0, 300) } : {}), ...(biz.logo_path ? { logo: bizUrl("business-brand", biz.logo_path) } : {}) };
}
export default async function Page({ params, searchParams }: P) {
  /* Look up both kinds of site at once. A business site used to wait for a failed portfolio lookup first. Both are request-cached, so metadata reuses them. */
  const [d, b] = await Promise.all([getPortfolio(params.username), getBusiness(params.username)]);
  if (d) {
    const t = await tryTemplate(d.pf.user_id, searchParams?.preview_template);
    /* Sample content: owner-only, only alongside a template try-out, never saved and never public. */
    const sample = !!t && searchParams?.sample === "1";
    /* Plan checks are independent, so run them together (still fresh on every request, nothing cached). */
    const [tpl, noBrand, embeds] = await Promise.all([t || sample ? Promise.resolve(null) : renderableTemplate(d.pf.user_id, d.pf.template), feat(d.pf.user_id, "remove_branding", "portfolio"), feat(d.pf.user_id, "video_embeds", "portfolio")]);
    /* Structured data only for the real, public, published page: never for an owner's template try-out, sample content or draft preview. Facts come from the published profile; nothing is invented. */
    const ld = !t && !sample && !d.preview ? await personLd(d.pf, params.username) : null;
    return <>{ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />}<PublicPortfolio {...d} pf={sample ? samplePF({ ...d.pf, template: t!.id }) : { ...d.pf, template: t ? t.id : (tpl as typeof d.pf.template) }} projects={sample ? sampleProjects() : d.projects} trying={t?.name} sample={sample} branding={!noBrand} embeds={embeds} /></>;
  }
  if (b) {
    const sp = searchParams ?? {}; const owner = !!sp.preview_template && (await isOwner(b.biz.user_id));
    const t = owner ? BIZ_TEMPLATES.find((x) => x.id === sp.preview_template) : undefined;
    if (t) {
      /* Owner-only try-out: any template, any brand settings, optionally sample content. Nothing here is saved. */
      const brand = cleanBrand({ style: sp.preview_style, accent: sp.preview_accent, font: sp.preview_font, radius: sp.preview_radius }); const sample = sp.sample === "1";
      const sb = sample ? sampleBusiness(t.id) : null;
      return <PublicBusiness biz={{ ...b.biz, template: t.id, brand }} items={sb ? sb.items : b.items} cats={sb ? sb.cats : b.cats} settings={b.settings} preview={b.preview} trying={t.name} sample={sample} branding={!(await feat(b.biz.user_id, "remove_branding", "business"))} />;
    }
    const [tpl, noBrand] = await Promise.all([renderableBizTemplate(b.biz.user_id, b.biz.template), feat(b.biz.user_id, "remove_branding", "business")]);
    const ld = !b.preview ? await orgLd(b.biz, params.username) : null;
    return <>{ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />}<PublicBusiness {...b} biz={{ ...b.biz, template: tpl, brand: cleanBrand(b.biz.brand) }} branding={!noBrand} />{!b.preview && <ProductLinks username={params.username.toLowerCase()} name={b.biz.name} items={b.items} />}</>;
  }
  notFound();
}
