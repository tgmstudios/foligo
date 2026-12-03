# Stripe subscription plans

| Plan | Price | Includes |
| --- | --- | --- |
| Free | $0 | Basic voice capture, live portfolio website, limited AI conversations and media uploads per month |
| Idle Hosting (`idle`) | $1.50/month | Portfolio stays live and indexed; **no** new AI conversations (0 server AI requests) |
| Student Plan (`student`) | $14/month | Ongoing voice capture, resume generation, job matching, cover letters, GoApply autofill |

The catalog (prices, limits, feature entitlements) lives in `src/services/billing/plans.js`. Free is the default for anyone without an active subscription. When `STRIPE_SECRET_KEY` is unset, billing is off and nothing is restricted.

Enforcement (`services/billing/entitlements.js`): resumes → `requireFeature('resumes')`; resume scoring/job matching → `jobMatching`; cover letters → `coverLetters`; other GoApply routes and the extension agent → `goApply`; media upload count → `mediaUploadLimit`. Blocked requests return HTTP 402 `{ code: 'PLAN_UPGRADE_REQUIRED' }`. AI conversations are capped through the per-user `UserAiUsagePolicy`. Admins are never restricted.

Subscriptions map to the existing per-user server AI allowance (`UserAiUsagePolicy`, see PERSONAL_AI_AND_BILLING.md).

## Setup
1. Create a recurring Price per plan in Stripe, and enable the Customer Portal (Settings → Billing → Customer portal).
2. Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_IDLE` ($1.50/month) and `STRIPE_PRICE_STUDENT` ($14/month) (see `.env.example`). `BILLING_PLANS` can optionally override any plan field by `key`. Include both products in the Customer Portal so subscribers can switch plans.
3. For an isolated staging/test deployment, configure only Stripe sandbox values: `STRIPE_SECRET_KEY` must begin `sk_test_`, webhook secret must be from a test-mode endpoint/CLI listener (`whsec_...`), and every configured `priceId` must belong to the same Stripe test account. Never enable billing with an `sk_live_` key in staging. Do not expose the test secret in logs or manifests; inject it using the staging secret manager. The staging deployment must have an explicitly approved egress path to Stripe before API calls/webhooks can work; do not weaken default-deny policy just for this integration.
4. Add a webhook endpoint `https://<api>/api/billing/webhook` for `checkout.session.completed` and `customer.subscription.created|updated|deleted`.
5. Run `db:migrate:deploy` and `db:generate`.

## Behavior
- `GET /api/billing/plans`, `POST /api/billing/checkout {planKey}`, `POST /api/billing/portal` (authenticated). Prices are resolved server-side from `BILLING_PLANS`.
- Webhooks are signature-verified and idempotent (`stripe_events`). `active`, `trialing` and `past_due` grant the plan's limits; other states end it.
- When a subscription ends, the user returns to the Free plan's limits. With billing enabled, users who never subscribed are also on Free limits (not unlimited).
- The webhook overwrites a subscriber's policy; manual admin edits for that user are replaced on the next subscription event.
- Dashboard: `BillingPlans.vue` on the User Settings page lists plans, starts Checkout and opens the portal. It hides itself when `STRIPE_SECRET_KEY` is unset.
- Local webhooks: `pnpm dev` also runs `api/scripts/stripe-listen.js` (`pnpm --filter foligo-api run dev:stripe`). It uses the Stripe CLI (`~/.local/bin/stripe` or on PATH) with the sandbox key, forwards events to the local API, and saves `STRIPE_WEBHOOK_SECRET` to `api/.env` (restarting the API when it changes). It exits quietly if the key isn't an `sk_test_` key or the CLI is missing.
- Not included: tax and invoice configuration (handle in Stripe).

## Production (live) setup
- Live objects: products `Foligo Idle Hosting` / `Foligo Student Plan`, monthly prices with lookup keys `foligo_idle_monthly` ($1.50) / `foligo_student_monthly` ($14), a webhook endpoint for `https://api.foligo.org/api/billing/webhook`, and a Customer Portal configuration.
- Promo code `UNFOLD5`: $9 off the Student plan, once (first month = $5). Checkout sets `allow_promotion_codes`; the onboarding plans step and Settings both say codes are entered at checkout.
- Production env: `STRIPE_SECRET_KEY` (live key), `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_IDLE`, `STRIPE_PRICE_STUDENT`. Keep these in the production secret store, never in git.
