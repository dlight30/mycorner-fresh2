export type Plan = { id: string; kind: "portfolio" | "business"; name: string; description: string | null; price_monthly_kobo: number | null; price_annual_kobo: number | null; image_limit: number; item_limit: number; images_per_item: number; transaction_fee_bps: number; features: Record<string, unknown>; sort_order: number; active: boolean };
export type SubStatus = "free" | "pending_payment" | "active" | "past_due" | "cancelled" | "expired";
export type Entitlements = { plan_id: string; name: string; kind: "portfolio" | "business"; features: Record<string, unknown>; image_limit: number; item_limit: number; images_per_item: number; status: SubStatus; billing_interval: "monthly" | "annual" | null; period_end: string | null; cancel_at_period_end: boolean; sub_plan_id: string | null; recurring: boolean };
/** Labels for every feature flag. `live` = the feature exists in the product today; false shows as "coming soon". */
export const FEATURES: Record<string, { label: string; live: boolean }> = {
  video_embeds: { label: "Video embeds (YouTube, Vimeo)", live: true }, remove_branding: { label: "Remove My Corner branding", live: true }, custom_domain: { label: "Custom domain connection", live: true },
  enquiry_management: { label: "Enquiry management", live: true }, testimonials: { label: "Testimonials and extra sections", live: false }, analytics: { label: "Analytics", live: false },
  cart_checkout: { label: "Shopping cart and checkout", live: true }, online_payments: { label: "Online payments", live: true }, order_management: { label: "Order management", live: true },
  variations: { label: "Product variations and add-ons", live: true }, stock_management: { label: "Stock management", live: true }, customer_info: { label: "Customer information", live: true },
  sales_analytics: { label: "Sales analytics", live: false }, advanced_inventory: { label: "Advanced inventory", live: false }, discount_codes: { label: "Discount codes", live: false },
  delivery_options: { label: "Delivery options", live: true }, customer_management: { label: "Customer management", live: false }, advanced_reports: { label: "Advanced sales reports", live: false }, priority_support: { label: "Priority support", live: true },
};
export const STATUS_LABEL: Record<string, string> = { free: "Free", active: "Active", pending_payment: "Pending payment", past_due: "Past due", cancelled: "Cancelled", expired: "Expired" };
export const naira = (kobo: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(kobo / 100);
export const can = (e: Entitlements | null | undefined, key: string) => e?.features?.[key] === true;
export const allowedTemplates = (e: Entitlements | null | undefined): string[] => (Array.isArray(e?.features?.templates) ? (e!.features.templates as string[]) : ["gallery"]);
export const allowedBizTemplates = (e: Entitlements | null | undefined): string[] => (Array.isArray(e?.features?.templates) ? (e!.features.templates as string[]) : ["classic"]);
export function planBullets(p: Plan): { text: string; live: boolean }[] {
  const b: { text: string; live: boolean }[] = [];
  if (p.kind === "portfolio") b.push({ text: `Up to ${p.image_limit} uploaded images`, live: true }, { text: "External project links", live: true });
  else b.push({ text: `Up to ${p.item_limit} products or services`, live: true }, { text: `${p.images_per_item} images per item`, live: true }, { text: "WhatsApp contact buttons", live: true });
  const t = p.features.templates; if (Array.isArray(t)) b.push({ text: `${t.length} ${p.kind} templates`, live: true });
  for (const [k, f] of Object.entries(FEATURES)) if (p.features[k] === true) b.push({ text: f.label, live: f.live });
  if (!p.features.remove_branding) b.push({ text: "My Corner branding on your page", live: true });
  return b;
}
export const planSaving = (p: Plan) => (p.price_monthly_kobo && p.price_annual_kobo ? p.price_monthly_kobo * 12 - p.price_annual_kobo : 0);

/** A running promotion, as returned by the database function active_promotions(). Regular plan prices are never modified. */
export type Promo = { id: string; name: string; description: string | null; plan_id: string; plan_name: string; kind: "portfolio" | "business"; billing_interval: "monthly" | "annual"; promo_price_kobo: number; regular_price_kobo: number; starts_at: string; ends_at: string; server_now: string };
export const promoSaved = (p: Pick<Promo, "promo_price_kobo" | "regular_price_kobo">) => p.regular_price_kobo - p.promo_price_kobo;
export const promoPercent = (p: Pick<Promo, "promo_price_kobo" | "regular_price_kobo">) => Math.round((promoSaved(p) / p.regular_price_kobo) * 100);
export const promoEnd = (iso: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(iso)) + " (Nigerian time)";
