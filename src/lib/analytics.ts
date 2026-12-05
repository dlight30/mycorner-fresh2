/**
 * Google Tag Manager dataLayer events for My Corner.
 *
 * GTM itself is installed ONCE, in src/app/layout.tsx. This module only pushes events onto window.dataLayer; it never loads a script
 * and never talks to Google directly. Connect the events to GA4 inside GTM (see ANALYTICS.md).
 *
 * Rules every caller follows:
 *  - Push only AFTER the action has really succeeded (never on a click, never on a redirect to a payment page).
 *  - Parameters are non-personal: account type, plan, interval, currency, value, transaction id. Never an email, name, phone number, username,
 *    free text the person typed, password or payment detail.
 */
export const GTM_ID = "GTM-PFJFD34F";

type Primitive = string | number | boolean;
export type EventParams = Record<string, Primitive | null | undefined | (() => void) | Record<string, unknown>>;
declare global { interface Window { dataLayer?: Record<string, unknown>[] } }

const clean = (p: EventParams) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== null));
const dl = () => (window.dataLayer = window.dataLayer || []);

/** Pushes one event. A params object that carries `ecommerce` first clears the previous ecommerce object, as GA4 + GTM require. */
export function track(event: string, params: EventParams = {}): void {
  if (typeof window === "undefined") return;
  try {
    if ("ecommerce" in params) dl().push({ ecommerce: null });
    dl().push({ event, ...clean(params) });
  } catch { /* analytics must never break the app */ }
}

const seen = new Set<string>();
/** Pushes an event at most once per key in this browser: survives refreshes, remounts and React Strict Mode's double effects. */
export function trackOnce(key: string, event: string, params: EventParams = {}): boolean {
  if (typeof window === "undefined" || seen.has(key)) return false;
  seen.add(key);
  const k = `mc_evt:${key}`;
  try { if (window.localStorage.getItem(k)) return false; } catch { /* storage blocked: the in-memory guard above still applies */ }
  track(event, params);
  try { window.localStorage.setItem(k, String(Date.now())); } catch { /* ignore */ }
  return true;
}

/** Pushes an event, then runs `done` once GTM has finished its tags (or after `wait` ms), so a page redirect cannot cut the event off. */
export function trackThen(event: string, params: EventParams, done: () => void, wait = 600): void {
  let ran = false; const go = () => { if (!ran) { ran = true; done(); } };
  track(event, { ...params, eventCallback: go, eventTimeout: wait });
  window.setTimeout(go, wait);
}

/** Cookie written by /api/auth/callback after a Google sign-in, read once by <AuthEventBridge />. Holds only "sign_up.google" or "login.google". */
export const AUTH_EVENT_COOKIE = "mc_evt";
