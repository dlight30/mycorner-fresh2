# Payments (Flutterwave)

Flutterwave is the only active provider. Paystack code, routes, webhook and env vars are removed; Paystack history in the database is kept and tagged `provider = 'paystack'`.

## Go-live checklist
1. Run migration `supabase/migrations/021_flutterwave.sql` (forward-only, non-destructive).
2. **Before** removing the Paystack webhook/keys: `node scripts/disable-legacy-paystack-subscriptions.mjs` (dry run), then `--apply`. Otherwise Paystack keeps charging cards with nobody listening.
3. Set env vars from `.env.example`: `FLW_SECRET_KEY` (test first), `FLW_SECRET_HASH`.
4. Dashboard: Settings > Business Preferences (payment methods): turn OFF the option that makes Flutterwave use your dashboard choices instead of the request (the two docs pages call it "Disable preferred payment methods" and "Enable Dashboard Payment Options"; confirm the exact wording and direction on your screen). Then Settings > Webhooks: URL `https://<your-domain>/api/flutterwave/webhook`, the same secret hash, tick all events, enable retries.
5. Test-mode checks that need a real Flutterwave account (not covered by automated tests): card checkout, plan renewal, cancellation, a split payment (confirm the seller's `amount_settled` and your commission), a refund, Mono sandbox.
6. Only then set a live key + `FLW_LIVE_PAYMENTS_APPROVED=true`.

## What is and is not available live
- Card (hosted checkout, split to the seller's subaccount): yes, once the seller has saved a payout account.
- Hosted checkout methods: card, USSD, bank transfer, bank account, internet banking, NQR, eNaira, OPay (Flutterwave's documented NGN list) for subscriptions that pay once and for test mode. Recurring card subscriptions are card only. LIVE seller orders show only the methods listed in `FLW_SPLIT_PAYMENT_OPTIONS` (default `card`) until Flutterwave confirms split settlement for the others.
- Pay with Bank (Mono): test only. Its endpoint documents no split parameter, so it cannot pay a seller.
- Bank recurring (NIBSS E-Mandate): not implemented. Needs Flutterwave approval and its endpoint paths were not readable in the docs.
- Existing Paystack subscriptions and seller payout accounts must be re-authorised by the customer / seller (see billing and ordering pages).

Tests: `npm run test:flutterwave` (mocked Flutterwave), `npm run test:sql` (needs `pip install pgserver "psycopg[binary]"`).
