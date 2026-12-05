# My Corner analytics: GA4 through Google Tag Manager

GTM container **GTM-KV9PSQQG** is installed once, in `src/app/layout.tsx` (script plus the `<noscript>` fallback). The app never loads a GA4 script itself.
It only pushes events onto `window.dataLayer` through `src/lib/analytics.ts`. You connect those events to GA4 inside GTM.

## Events the app pushes

| Event | Fires when | Parameters |
|---|---|---|
| `sign_up` | Supabase accepted a new email account, or a brand-new Google account returned through `/api/auth/callback` | `method` = `email` or `google` |
| `login` | Password sign-in succeeded, or a returning Google account came back through the callback | `method` |
| `select_business_or_portfolio` | The profile row was saved at onboarding, or a second page type was activated | `account_type` (`portfolio`/`business`), `selection_context` (`onboarding`/`add_experience`) |
| `page_published` | The publish update changed a row to published (not on unpublish, not on error) | `account_type` |
| `begin_checkout` | The server recorded the pending payment and returned a Flutterwave checkout link, just before the redirect | `account_type`, `plan_id`, `plan_name`, `billing_interval`, `ecommerce{currency:"NGN", value, items[]}` |
| `purchase` | The billing page found a subscription payment that the existing verified settlement flow already marked `success` (reference `MCSUB-…`, paid in the last 6 hours) | `account_type`, `plan_id`, `plan_name`, `billing_interval`, `ecommerce{transaction_id, value, currency, items[]}` |

Rules built in: nothing fires on a click or a redirect; `purchase` is never taken from the URL (`?result=` is ignored); the payment reference is the
`transaction_id` and is remembered per browser, so refreshes, remounts and Strict Mode cannot repeat it (GA4 also ignores a repeated `transaction_id`).
No email, name, phone, username, free text, password or payment detail is ever pushed. Values are in naira (`value` = kobo / 100, `currency` = `NGN`).
Renewals charged by Flutterwave itself are not browser purchases and are not reported.

## One-time GTM setup (inside tagmanager.google.com)

1. **Google tag**: create a *Google tag* with your GA4 Measurement ID (`G-…`, you supply it) and the trigger *Initialization - All Pages*.
2. **Page views**: App Router navigations do not reload the page. Add a *History Change* trigger and a GA4 `page_view` event tag on it, and turn off automatic page_view on the Google tag, or you will count the first page twice.
3. **Data Layer Variables** (version 2): `method`, `account_type`, `selection_context`, `plan_id`, `plan_name`, `billing_interval`.
4. **One GA4 Event tag per event** with a *Custom Event* trigger whose event name matches the table: `sign_up`, `login`, `select_business_or_portfolio`, `page_published` (send the variables above as event parameters).
5. For `begin_checkout` and `purchase` use a GA4 Event tag with **Send Ecommerce data → Data Layer**. Do not also map value/currency by hand.
6. In GA4 → Admin → Custom definitions, register `account_type`, `plan_id`, `billing_interval`, `method`, `selection_context` as event-scoped dimensions. Mark `sign_up`, `page_published` and `purchase` as key events.
7. Test with GTM *Preview* and GA4 *DebugView* before publishing the container.

## Not done in code, your decision

GTM currently loads on every host that serves this app, including customers' own domains and subdomains (it is in the root layout). If you do not want
your container to run on customers' pages, or you need a cookie-consent step, that needs a product decision and a small change in `layout.tsx`.
