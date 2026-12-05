"use client";
import { useEffect } from "react";
import { trackOnce } from "@/lib/analytics";

export type PurchaseInfo = { transactionId: string; value: number; currency: string; planId: string; planName: string; kind: "portfolio" | "business"; interval: "monthly" | "annual" };

/** Reports a subscription purchase that the SERVER has already verified with Flutterwave and recorded as successful (the billing page only renders this for a
 *  subscription_payments row with status "success"). The payment reference is the stable transaction id, so a refresh, a remount or a second tab cannot report it twice
 *  in this browser, and GA4 also ignores a repeated transaction_id. */
export default function PurchaseTracker({ p }: { p: PurchaseInfo }) {
  useEffect(() => {
    trackOnce(`purchase:${p.transactionId}`, "purchase", {
      account_type: p.kind, plan_id: p.planId, plan_name: p.planName, billing_interval: p.interval,
      ecommerce: { transaction_id: p.transactionId, value: p.value, currency: p.currency, items: [{ item_id: p.planId, item_name: p.planName, item_category: p.kind, item_variant: p.interval, price: p.value, quantity: 1 }] },
    });
  }, [p.transactionId]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
