/** Shared (browser + server) rules for Pay with Bank (Flutterwave / Mono). No secrets and no server imports here. */
export type Stage = "success" | "pending" | "open_url" | "failed" | "unknown";
export type ChargeView = { stage: Stage; message?: string; url?: string; resumed?: boolean };

/** Flutterwave's own endpoint reference: least amount NGN 200, and the amount field is an integer. */
export const MONO_MIN_NAIRA = 200;
/** "" when this total can be paid with Pay with Bank, otherwise the reason (shown to the customer). */
export function monoProblem(totalNaira: number): string {
  if (!Number.isFinite(totalNaira) || totalNaira < MONO_MIN_NAIRA) return `Pay with bank needs an order of at least ₦${MONO_MIN_NAIRA}.`;
  if (!Number.isInteger(totalNaira)) return "Pay with bank can only pay whole-naira totals. Please choose card or bank transfer.";
  return "";
}

/** Flutterwave transaction status -> screen stage. Anything unrecognised is "unknown" and treated as unfinished, never as paid. */
export function stageOf(status: unknown): Stage {
  switch (String(status ?? "").toLowerCase()) {
    case "successful": case "success": return "success";
    case "pending": case "new": case "processing": case "queued": return "pending";
    case "failed": case "cancelled": case "error": return "failed";
    default: return "unknown";
  }
}
export const isLive = (s: Stage) => ["pending", "open_url", "unknown"].includes(s);
