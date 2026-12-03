import PublicBusiness from "@/components/PublicBusiness";
import PublicPortfolio from "@/components/PublicPortfolio";
import type { BizTemplate, BP } from "@/lib/business";
import type { PP, Template } from "@/lib/portfolio";
import { sampleBusiness, sampleProjects, samplePF } from "@/lib/samples";

/**
 * The real portfolio and business page components, fed with the product's own sample content (the same content owners see when they try a template).
 * Names are plain placeholders ("Your Name", "Your Kitchen"), kept short so big template headings fit a phone width: nothing here is a real or invented customer. Ordering, forms and contact buttons are off.
 * Content is trimmed (3 projects x 2 images, 6 items) because only the top of each page is visible, which keeps the homepage light.
 */
const PORTFOLIO_ROLE: Partial<Record<Template, string>> = { folio: "Graphic designer", aperture: "Photographer", index: "Web developer", stage: "Musician", lookbook: "Fashion designer", byline: "Writer", blueprint: "Architect" };
export function PortfolioShot({ id }: { id: Template }) {
  const role = PORTFOLIO_ROLE[id] ?? "Designer";
  const pf: PP = { user_id: "preview", display_name: "Your Name", title: role, bio: "", category: role, location: null, avatar_path: null, contact_email: null, phone: null, website: null, socials: {}, template: id };
  const projects = sampleProjects(id).slice(0, 3).map((p) => ({ ...p, portfolio_media: p.portfolio_media.slice(0, 2) }));
  return <PublicPortfolio pf={samplePF(pf)} projects={projects} preview={false} sample embeds={false} branding={false} />;
}

const BIZ: Partial<Record<BizTemplate, [string, string]>> = {
  glow: ["Your Salon", "Beauty and cosmetics"], atelier: ["Your Label", "Fashion and clothing"], savour: ["Your Kitchen", "Food and restaurants"],
  carte: ["Your Café", "Food and restaurants"], ritual: ["Your Spa", "Beauty and cosmetics"], fade: ["Your Fade", "Barbershops and salons"],
};
export function BusinessShot({ id }: { id: BizTemplate }) {
  const [name, category] = BIZ[id] ?? ["Your Business", "Other"];
  const biz: BP = { user_id: "preview", username: "preview", name, category, description: "", logo_path: null, cover_path: null, location: null, contact_email: null, phone: null, whatsapp: null, socials: {}, opening_hours: null, currency: "NGN", template: id };
  const sb = sampleBusiness(id);
  return <PublicBusiness biz={biz} items={sb.items.slice(0, 6)} cats={sb.cats} settings={null} preview={false} sample branding={false} />;
}
