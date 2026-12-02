import { flwMode } from "./config";
import { optionsFor, orderPurpose } from "./payment-options";

/**
 * What a business's customers may use RIGHT NOW for online payment. Hosted checkout methods come from payment-options.ts (documented NGN list);
 * the separate Pay with Bank (Mono, /v3/charges?type=mono) charge documents no split parameter, so it is test mode only and cannot pay a seller live.
 */
export type Capabilities = { card: boolean; options: readonly string[]; mono: boolean; monoNote: string | null; any: boolean };
export function capabilities(sellerHasSubaccount: boolean): Capabilities {
  const mode = flwMode();
  if (mode === "off") return { card: false, options: [], mono: false, monoNote: null, any: false };
  const checkoutOk = mode === "test" || sellerHasSubaccount; // live seller money must go through a subaccount split
  const options = checkoutOk ? optionsFor(orderPurpose(sellerHasSubaccount)) : [];
  const mono = mode === "test";
  return { card: options.length > 0, options, mono, monoNote: mono || !options.length ? null : "Pay with bank is not available for this business yet.", any: options.length > 0 || mono };
}
