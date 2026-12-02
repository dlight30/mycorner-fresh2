/** Flutterwave configuration. Server-only: never import this from a client component. */
const secret = () => process.env.FLW_SECRET_KEY ?? "";
const pub = () => process.env.FLW_PUBLIC_KEY ?? "";
const keyEnv = (k: string): "test" | "live" | null => (/^FLW(SECK|PUBK)_TEST-/.test(k) ? "test" : /^FLW(SECK|PUBK)-/.test(k) ? "live" : null);

export type FlwMode = "off" | "test" | "live";
/**
 * off:  no usable key, a key/public-key environment mismatch, or a live key without explicit approval.
 * test: FLWSECK_TEST- key.
 * live: FLWSECK- key AND FLW_LIVE_PAYMENTS_APPROVED=true (so live money can never switch on by accident).
 */
export function flwMode(): FlwMode {
  const env = keyEnv(secret());
  if (!env) return "off";
  const p = pub(); if (p && keyEnv(p) !== env) return "off"; // test public key + live secret (or the reverse) is a deployment mistake: refuse
  if (env === "test") return "test";
  return process.env.FLW_LIVE_PAYMENTS_APPROVED === "true" ? "live" : "off";
}
export const flwReady = () => flwMode() !== "off" && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
export const flwSecret = secret;
export const flwSecretHash = () => process.env.FLW_SECRET_HASH ?? "";

/** Order-id prefixes of OUR transaction references. Anything else arriving at the webhook is a Flutterwave-created recurring charge. */
export const REF_ORDER = "MCO-";
export const REF_SUBSCRIPTION = "MCSUB-";

/** NGN minimum for Pay with Bank (Mono), per Flutterwave's endpoint reference. */
export const MONO_MIN_NAIRA = 200;
