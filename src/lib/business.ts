import type { Brand } from "./brand";
export type BizTemplate = "classic" | "savour" | "trade" | "atelier" | "glow" | "fade" | "keystone" | "occasion" | "thread" | "carte" | "manor" | "ritual" | "counsel" | "forma" | "exposure" | "shelf" | "stay";
export type BP = { user_id: string; username?: string; name: string; category: string; description: string; logo_path: string | null; cover_path: string | null; location: string | null; contact_email: string | null; phone: string | null; whatsapp: string | null; socials: Record<string, string>; opening_hours: string | null; currency: string; published?: boolean; show_contact?: boolean; plan?: string; template?: BizTemplate; brand?: Brand };
export type Kind = "product" | "food" | "service";
export type Img = { id: string; item_id: string; path: string; sort_order: number };
export type Variant = { id: string; item_id: string; group_name: string; label: string; price_delta: number; stock: number | null; sort_order: number };
export type Addon = { id: string; item_id: string; name: string; price: number; sort_order: number };
export type Item = { id: string; user_id: string; category_id: string | null; kind: Kind; name: string; description: string; price: number | null; unit_note: string | null; stock: number | null; available: boolean; featured: boolean; contact_mode: "whatsapp" | "email" | "phone"; sort_order: number; business_item_images: Img[]; business_item_variants: Variant[]; business_item_addons: Addon[] };
export type Cat = { id: string; name: string; sort_order: number };

export const BIZ_CATEGORIES = ["Food and restaurants", "Fashion and clothing", "Beauty and cosmetics", "Barbershops and salons", "Electronics", "Retail and general shopping", "Digital products", "Events and entertainment", "Home and lifestyle", "Professional services", "Real estate", "Other"];
export const CURRENCIES = ["NGN", "USD", "GBP", "EUR", "GHS", "KES", "ZAR"];
export type Layout = "menu" | "grid" | "services";
export const layoutOf = (c: string): Layout => (c === "Food and restaurants" ? "menu" : c === "Professional services" || c === "Events and entertainment" || c === "Barbershops and salons" ? "services" : "grid");
export const defaultKind = (c: string): Kind => ({ menu: "food", services: "service", grid: "product" } as const)[layoutOf(c)];
export const KIND_LABEL: Record<Kind, string> = { product: "Product", food: "Menu item", service: "Service" };
export function money(n: number, cur: string) { try { return new Intl.NumberFormat("en", { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(n); } catch { return `${cur} ${n}`; } }
export const normWa = (v: string) => v.replace(/[^\d]/g, "");
export const waLink = (num: string, text: string) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
/** Sample previews carry inline data: images; real uploads are storage paths. */
export const bizUrl = (bucket: "business" | "business-brand", path: string) => path.startsWith("data:") ? path : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;

export type OrderSettings = { user_id: string; orders_enabled: boolean; delivery_enabled: boolean; collection_enabled: boolean; delivery_fee: number; delivery_instructions: string | null; collection_instructions: string | null; allow_cash: boolean; allow_transfer: boolean; allow_online: boolean; bank_instructions?: string | null; track_stock?: boolean; flutterwave_subaccount_id?: string | null };

/** tier mirrors plan gating: free = included in Business Free, premium = Business Pro and Growth. The database trigger is what enforces it. */
export type BizTier = "free" | "premium";
export const BIZ_TEMPLATES: { id: BizTemplate; name: string; text: string; best: string; tier: BizTier; style: string }[] = [
  { id: "classic", name: "Classic", text: "The original My Corner storefront: cover, logo and a clean catalogue.", best: "Shops, electronics, home and lifestyle, digital products", tier: "free", style: "ocean" },
  { id: "savour", name: "Savour", text: "A menu-book layout: full-bleed hero, a sticky category bar and a menu with dotted price leaders.", best: "Restaurants, cafes, bakeries, caterers, food vendors", tier: "free", style: "ember" },
  { id: "trade", name: "Trade", text: "A confident, grid-ruled layout for services: numbered offerings, clear prices and one-tap enquiries.", best: "Consultants, agents, real estate, contractors and other small businesses", tier: "free", style: "sand" },
  { id: "atelier", name: "Atelier", text: "A fashion lookbook: parallax hero, scrolling ticker, filterable editorial grid with hover imagery.", best: "Fashion brands, boutiques, jewellery, accessories", tier: "premium", style: "noir" },
  { id: "glow", name: "Glow", text: "A soft, service-first layout: arched hero, tabbed price list, gallery strip and a booking bar that follows you.", best: "Beauty businesses, barbershops, salons, spas, makeup artists", tier: "premium", style: "blush" },
  { id: "fade", name: "Fade", text: "Bold and dark: a barber-pole stripe, services as appointment tickets with a price stub, a photo wall and opening hours that pick out today.", best: "Barbershops, hair salons, braiding studios, grooming", tier: "free", style: "midnight" },
  { id: "keystone", name: "Keystone", text: "Listing-first: filter by type, swap photos on every property card, see the price up front and book a viewing in one tap.", best: "Real estate agents, property managers, land sellers", tier: "free", style: "sage" },
  { id: "occasion", name: "Occasion", text: "A full-bleed opening, package tiers, a past-events wall and a planner that writes the enquiry for the client.", best: "Event planners, wedding coordinators, decorators, entertainers", tier: "free", style: "ember" },
  { id: "thread", name: "Thread", text: "A drop-style fashion page: announcement bar, a spotlight piece with photo thumbnails and the collection as scrolling rails with a second photo on hover.", best: "Fashion brands, tailors, boutiques, accessories", tier: "free", style: "mono" },
  { id: "carte", name: "Carte", text: "A centred, candle-lit page for fine dining: the menu as numbered courses, a plate gallery and a reservation form that writes the booking.", best: "Fine dining, tasting-menu restaurants, supper clubs", tier: "premium", style: "noir" },
  { id: "manor", name: "Manor", text: "A full-screen property slideshow, a collection set as editorial rows with a specification table, and a private-viewing request.", best: "Luxury real estate agencies and property advisers", tier: "premium", style: "sand" },
  { id: "ritual", name: "Ritual", text: "A calm page with a slow breathing circle and a treatment menu beside a sticky photo that follows your pointer and scroll.", best: "Spas, wellness studios, massage and holistic beauty", tier: "premium", style: "sage" },
  { id: "counsel", name: "Counsel", text: "An authoritative, type-led page: a statement hero, expandable practice areas and a consultation request. Looks complete with no photos.", best: "Law firms, consultants, advisers, clinics and other practices", tier: "premium", style: "ocean" },
  { id: "forma", name: "Forma", text: "A gallery-style collection in a masonry wall: open any piece for finishes, dimensions and an enquiry, plus a consultation request.", best: "Interior designers, furniture makers, home-decor studios", tier: "premium", style: "sand" },
  { id: "exposure", name: "Exposure", text: "A film contact sheet: frames on black strips with sprocket holes, each opening full-screen, with session packages and a booking request.", best: "Photographers, videographers and creative studios", tier: "premium", style: "mono" },
  { id: "shelf", name: "Shelf", text: "A bold colour-block opening, then a shop with category chips, shop-by-budget bands and sorting. Featured products take a double-width tile.", best: "Retail and lifestyle stores, concept shops, gift boutiques", tier: "premium", style: "ember" },
  { id: "stay", name: "Stay", text: "A full-bleed arrival with an availability bar that writes the enquiry, plus rooms, dining, experiences and venue hire as large photo cards.", best: "Hotels, guesthouses, lodges, venues and hospitality", tier: "premium", style: "ocean" },
];
export const suggestBizTemplate = (c: string): BizTemplate => (c === "Food and restaurants" ? "savour" : c === "Fashion and clothing" ? "atelier" : c === "Barbershops and salons" ? "fade" : c === "Beauty and cosmetics" ? "glow" : c === "Real estate" ? "keystone" : c === "Events and entertainment" ? "occasion" : c === "Professional services" || c === "Other" ? "trade" : "classic");
