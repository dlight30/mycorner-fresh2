export type Template = "gallery" | "showcase" | "editorial" | "brief" | "aperture" | "index" | "folio" | "bento" | "blueprint" | "stage" | "casting" | "lookbook" | "reel" | "vows" | "gouache" | "handle" | "byline" | "pitch" | "flow" | "dwelling";
export type Tier = "free" | "premium";
export type PP = { user_id: string; display_name: string; title: string; bio: string; category: string; location: string | null; avatar_path: string | null; contact_email: string | null; phone: string | null; website: string | null; socials: Record<string, string>; template: Template; published?: boolean; show_contact?: boolean; plan?: string };
export type Media = { id: string; project_id: string; path: string; is_cover: boolean; sort_order: number };
export type ExtLink = { id: string; project_id: string; label: string; url: string; kind: string };
export type Project = { id: string; user_id: string; title: string; description: string; category: string | null; role: string | null; project_date: string | null; tags: string[]; featured: boolean; sort_order: number; portfolio_media: Media[]; portfolio_external_links: ExtLink[] };

export const CATEGORIES = ["Photographer", "Wedding photographer", "Videographer", "Filmmaker", "Graphic designer", "UI/UX designer", "Web developer", "Software programmer", "Fashion designer", "Makeup artist", "Architect", "Interior designer", "Illustrator", "Writer", "Musician", "DJ", "Model", "Actor", "Content creator", "Digital marketer", "Social media manager", "Creative agency", "Personal brand", "Consultant", "Other"];
export const SOCIALS = ["instagram", "x", "linkedin", "youtube", "tiktok", "facebook", "behance", "dribbble", "github"];
/** tier mirrors plan gating: free = included in Portfolio Free, premium = Portfolio Pro. The database trigger is what actually enforces it. */
export const TEMPLATES: { id: Template; name: string; text: string; best: string; tier: Tier }[] = [
  { id: "gallery", name: "Gallery", text: "Image-first masonry wall. Photos lead, text stays quiet.", best: "Photographers, models, makeup artists, wedding photographers", tier: "free" },
  { id: "editorial", name: "Editorial", text: "Single-column stories with generous type. Flexible for anyone.", best: "Writers, consultants, architects, everyone else", tier: "free" },
  { id: "brief", name: "Brief", text: "A calm, serif-led layout that puts credibility first: a confident introduction, then your work as short case studies.", best: "Consultants, advisors, writers, architects and other professionals", tier: "free" },
  { id: "folio", name: "Folio", text: "A bold poster-style layout: oversized type, colour blocks and a numbered work index with a sticky role ticker.", best: "Graphic designers, illustrators, creatives, musicians, personal brands", tier: "free" },
  { id: "blueprint", name: "Blueprint", text: "A drafting-sheet layout: a measured grid, a title block, numbered sheets with spec tables and framed drawings.", best: "Architects, interior designers, urban planners and other built-environment professionals", tier: "free" },
  { id: "stage", name: "Stage", text: "A neon-lit gig-poster layout: a bold hero, a scrolling ticker, a featured release and cover-art cards with listen links and a bookings section.", best: "Musicians, DJs, producers, bands and performers", tier: "free" },
  { id: "casting", name: "Casting", text: "A casting-director's view: a portrait-led comp card, a frame strip, campaigns as contact sheets and a credits table.", best: "Models, actors, presenters and on-screen talent", tier: "free" },
  { id: "lookbook", name: "Lookbook", text: "A soft blush lookbook: an arched portrait, italic serif type and every project as a collection with a swipeable row of looks.", best: "Fashion designers, makeup artists, stylists and beauty brands", tier: "free" },
  { id: "showcase", name: "Showcase", text: "Project cards with roles, technologies, embeds and links.", best: "Developers, designers, videographers, filmmakers", tier: "premium" },
  { id: "aperture", name: "Aperture", text: "Cinematic full-screen storytelling: a parallax cover, chaptered projects and an editorial rhythm of images.", best: "Photographers, videographers, filmmakers, wedding and fashion photographers", tier: "premium" },
  { id: "index", name: "Index", text: "A sharp, type-driven project index with browser-framed case studies, stack tags and a live scroll tracker.", best: "Web developers, programmers, UI/UX and graphic designers", tier: "premium" },
  { id: "bento", name: "Bento", text: "A living bento grid: spotlight tiles, a skills cloud and numbers drawn from your real work, with a cursor glow and a scrolling tag ticker.", best: "Agencies, personal brands, content creators, marketers, developers", tier: "premium" },
  { id: "reel", name: "Reel", text: "A screening room: a letterboxed opening, titles that preview in a 2.39:1 frame, a running timecode and a credits block for every film.", best: "Videographers, filmmakers, directors and cinematographers", tier: "premium" },
  { id: "vows", name: "Vows", text: "Weddings laid out as album spreads: facing pages with a soft spine, a pearl mat around every photo and click-to-enlarge viewing.", best: "Wedding photographers and event photographers", tier: "premium" },
  { id: "gouache", name: "Gouache", text: "A lilac studio table: prints that pile up and fan out, a misregistered-ink headline and every project as a colourful plate.", best: "Illustrators, artists and expressive graphic designers", tier: "premium" },
  { id: "handle", name: "Handle", text: "A profile-style page: story-ring highlights, a sticky profile card with live numbers, filterable posts and swipeable image carousels.", best: "Content creators, social media managers and digital marketers", tier: "premium" },
  { id: "byline", name: "Byline", text: "A literary layout: a contents page with dotted leaders, marginal notes beside every work, drop-cap descriptions and book covers that tilt off the shelf.", best: "Writers, authors, journalists, poets and columnists", tier: "premium" },
  { id: "pitch", name: "Pitch", text: "Case studies that stack: each project fills the screen in its own colour and the next one slides over it, with your capabilities counted from real work.", best: "Creative agencies, branding studios and design collectives", tier: "premium" },
  { id: "flow", name: "Flow", text: "A product-design case-study layout: a sticky project rail, browser and phone frames, and a slider to compare two versions of a screen.", best: "UI/UX designers, product designers and design leads", tier: "premium" },
  { id: "dwelling", name: "Dwelling", text: "A quiet, stone-toned layout for residences: a sticky text panel with a materials palette beside the photography, plus an evening-light toggle.", best: "Interior designers, residential architects and furniture designers", tier: "premium" },
];
const visual = ["Photographer", "Wedding photographer", "Model", "Makeup artist", "Fashion designer", "Illustrator"];
const build = ["Web developer", "Software programmer", "Graphic designer", "UI/UX designer", "Videographer", "Filmmaker"];
const pro = ["Consultant", "Digital marketer", "Social media manager", "Writer", "Architect", "Interior designer"];
/** Best match for the picker. Not used as the initial template, because new accounts can only start on a free one. */
export const suggestTemplate = (c: string): Template => (["Architect"].includes(c) ? "blueprint" : ["Interior designer"].includes(c) ? "dwelling" : ["Writer"].includes(c) ? "byline" : ["Creative agency"].includes(c) ? "pitch" : ["Musician", "DJ"].includes(c) ? "stage" : ["Model", "Actor"].includes(c) ? "casting" : ["Fashion designer", "Makeup artist"].includes(c) ? "lookbook" : ["Wedding photographer"].includes(c) ? "vows" : ["Videographer", "Filmmaker"].includes(c) ? "reel" : ["Photographer"].includes(c) ? "aperture" : ["UI/UX designer"].includes(c) ? "flow" : ["Web developer", "Software programmer"].includes(c) ? "index" : ["Content creator", "Digital marketer", "Social media manager"].includes(c) ? "handle" : ["Personal brand"].includes(c) ? "bento" : ["Illustrator"].includes(c) ? "gouache" : ["Graphic designer"].includes(c) ? "folio" : pro.includes(c) ? "brief" : defaultTemplate(c));
export const defaultTemplate = (c: string): Template => (visual.includes(c) ? "gallery" : build.includes(c) ? "showcase" : "editorial");

export function linkKind(url: string): string {
  const h = (() => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } })();
  if (/youtube\.com|youtu\.be/.test(h)) return "YouTube";
  if (h.includes("vimeo.com")) return "Vimeo";
  if (h.includes("github.com")) return "GitHub";
  if (h.includes("behance.net")) return "Behance";
  if (h.includes("dribbble.com")) return "Dribbble";
  if (h.includes("drive.google.com") || h.includes("docs.google.com")) return "Google Drive";
  return h ? "Website" : "Link";
}
export function embedUrl(url: string): string | null {
  try {
    const u = new URL(url); const h = u.hostname.replace(/^www\./, "");
    let id = "";
    if (h === "youtu.be") id = u.pathname.slice(1);
    else if (h.endsWith("youtube.com")) id = u.searchParams.get("v") || u.pathname.split("/").filter(Boolean).pop() || "";
    if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    if (h.endsWith("vimeo.com")) { const v = u.pathname.split("/").filter(Boolean).pop(); if (v && /^\d+$/.test(v)) return `https://player.vimeo.com/video/${v}`; }
  } catch {}
  return null;
}
export const publicUrl = (bucket: string, path: string) => path.startsWith("data:") ? path : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
export const isHttp = (v: string) => /^https?:\/\/\S+\.\S+/i.test(v);
export const MAX_BYTES = 4 * 1024 * 1024;
export const IMG_TYPES = ["image/jpeg", "image/png", "image/webp"];
