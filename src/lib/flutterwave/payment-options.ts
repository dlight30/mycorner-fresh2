import { flwMode } from "./config";

/**
 * Flutterwave's documented payment_options values for NGN checkout (docs: Collections > Payment Methods, "Nigeria / NGN").
 * Flutterwave itself drops options that do not apply to the currency, and only shows methods enabled on the merchant account; the code cannot enable any method.
 */
export const NGN_OPTIONS = ["card", "ussd", "banktransfer", "account", "internetbanking", "nqr", "enaira", "opay"] as const;
export type NgnOption = (typeof NGN_OPTIONS)[number];

/** The documented format is a "comma + space" separated list. ("card,banktransfer" without the space is NOT the documented format.) */
export const joinOptions = (o: readonly string[]) => o.join(", ");

/** Keep only documented NGN values, in documented order, no duplicates. Anything else (typos, other currencies' methods) is dropped, never invented. */
export function parseOptions(raw: string | undefined | null): NgnOption[] {
  const want = new Set(String(raw ?? "").split(/[,\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean));
  return NGN_OPTIONS.filter((o) => want.has(o));
}

export type Purpose = "subscription_recurring" | "subscription_once" | "order_platform" | "order_split";

/**
 * ONE place that decides what the hosted checkout offers:
 *  - subscription_recurring: card only. A Flutterwave payment plan can only be charged to a card (Subscriptions docs); other methods cannot renew.
 *  - subscription_once:      every documented NGN method. One paid period, no auto-renewal. Money goes to MyCorner.
 *  - order_platform:         every documented NGN method (test mode, or an order with no seller split).
 *  - order_split:            LIVE seller orders. Flutterwave's split-payments page says splits work in Checkout but does not state it per payment method,
 *                            so we only offer methods the operator has confirmed with Flutterwave, via FLW_SPLIT_PAYMENT_OPTIONS (default: card).
 */
export function optionsFor(purpose: Purpose): NgnOption[] {
  switch (purpose) {
    case "subscription_recurring": return ["card"];
    case "subscription_once": case "order_platform": return [...NGN_OPTIONS];
    case "order_split": { const c = parseOptions(process.env.FLW_SPLIT_PAYMENT_OPTIONS); return c.length ? c : ["card"]; }
  }
}
/** Seller order: which purpose applies right now. Test mode never moves real money, so every method may be tried. */
export const orderPurpose = (hasSplit: boolean): Purpose => (flwMode() === "test" || !hasSplit ? "order_platform" : "order_split");
