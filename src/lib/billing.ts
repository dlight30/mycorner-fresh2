import { flwSettle } from "@/lib/flutterwave";
/** Subscription payments are never trusted from the browser: Flutterwave is asked, then the database settles (amount-checked, idempotent). Used when the redirect was lost and the person returns to /hq/billing later. */
export const settleSubscriptionByReference = (txRef: string, eventId: string) => flwSettle({ txRef, eventId });
