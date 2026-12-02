import crypto from "crypto";
import { flwSecretHash } from "./config";

/** Flutterwave (v3) sends the secret hash you configured, verbatim, in the `verif-hash` header. Constant-time compare; missing config = reject. */
export function validWebhook(headerValue: string | null): boolean {
  const secret = flwSecretHash();
  if (!secret || !headerValue) return false;
  const a = Buffer.from(headerValue), b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
