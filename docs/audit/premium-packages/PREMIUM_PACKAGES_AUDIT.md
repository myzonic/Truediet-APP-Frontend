# Premium Subscription Packages Audit

Status: **CODE FIXED - AUTOMATED TESTS PASS - DEVICE VERIFICATION NOT RUN**

## Approved packages (unchanged commercial terms)

| Package | Stable package ID | Duration | Price | Entitlement |
|---|---|---:|---:|---|
| Monthly | `premium` | 1 calendar month | $9 USD | `premium_content` |
| 6 Months | `premium-6-months` | 6 calendar months | $45 USD | `premium_content` |
| 12 Months | `premium-12-months` | 12 calendar months | $80 USD | `premium_content` |

The database `plans.id` stays a UUID for schema compatibility. The stable
`packageId` is the plan `code`, which is what clients select and send.

## Root cause

The three packages existed as three seed rows, but the flow did not treat them
as independent:

1. `FreePremiumScreen` had no package selection at all. Its CTA always opened
   Checkout with `monthlyPlan`, so choosing any other package was impossible.
2. All three seed rows shared the display name `True Diet Premium`, so the UI
   could not tell them apart.
3. Checkout accepted any route plan and posted only the database UUID. An empty
   or stale plan produced a `planId: ""` request instead of a blocked action.
4. The backend looked plans up by UUID only, had no stable package identity in
   its responses, and did not reject a row whose price or interval had drifted
   from the approved terms.
5. Expiry was not modelled: there was no calendar-month calculation and the
   subscription response did not report an expired period.

## Fixes

### Backend (`server`)

- `src/lib/subscriptionPackages.ts` - single server-authoritative catalogue of
  the three packages with stable IDs, labels, durations, prices and entitlement
  mapping; `toPublicPlan()` refuses to expose drifted rows.
- `src/lib/subscriptionPeriod.ts` - UTC calendar-month arithmetic with month-end
  and leap-year clamping (`addCalendarMonths`, `periodEndForPackage`).
- `src/db/seed.ts` - plan rows are generated from that catalogue, with distinct
  labels (`True Diet Premium - Monthly / 6 Months / 12 Months`).
- `src/routes/subscription.ts`:
  - `/api/plans` returns per-package identity, label, duration and entitlements.
  - `/api/plans/:id` accepts the stable package ID or UUID.
  - `/api/subscription/checkout` accepts `packageId` (and legacy `planId`),
    rejects a mismatched pair, rejects unknown IDs, and never reads a price from
    the client. Provider-gated responses echo the server package terms only.
  - `/api/subscription` derives `isExpired` / effective `expired` status from
    `currentPeriodEnd` and returns the current plan. Nothing is written.
- `package.json` - subscription regression tests wired into `npm test`.

### Frontend

- `src/lib/subscription.ts` - `Plan` carries `packageId`, `label`,
  `durationMonths` and `entitlements`; `startCheckout(packageId)` sends the
  stable ID.
- `src/lib/planPricing.ts` - `packageKey`, `packageLabel`, `sortPackages`,
  `reconcilePackageSelection`; a stale selection cannot survive a catalogue
  change.
- `src/screens/utility/UtilityScreens.tsx`:
  - Premium now renders three separate selectable package cards (radio group).
  - Exactly one package is selected; default is the cheapest (Monthly).
  - Switching packages updates the selection and the Checkout route payload.
  - Checkout shows the selected package's own name, price and billing label,
    blocks when no package is selected, and sends only the stable package ID.
- `src/screens/profile/ProfileScreens.tsx` - membership list is ordered by real
  duration; the subscription screen shows the current package and an explicit
  expired state.
- `src/screens/utility/PremiumPackages.test.tsx` - three-package selection,
  switching, stale selection, error/retry and checkout payload tests.

## Request / response verification

| Step | Request | Server behaviour |
|---|---|---|
| Catalogue | `GET /api/plans` | Three rows with distinct `packageId`, label, interval, `priceCents` (900/4500/8000), `durationMonths` (1/6/12) and `premium_content` entitlement |
| Detail | `GET /api/plans/premium-6-months` | Resolves by code (or UUID), returns only the 6-month terms |
| Unknown | `GET /api/plans/premium-yearly` | `404 not_found` |
| Drifted row | any configured package | `409 plan_misconfigured`; never served with wrong price |
| Checkout | `POST /api/subscription/checkout {"packageId":"premium-12-months"}` | Validated server-side; provider-gated `503`/`501` echoes `$80` / 12 months; no client price is accepted |
| Mismatch | `{"packageId":"premium","planId":"premium-6-months"}` | `400` - never silently prefers one |
| Empty | `{}` | `400` |

## Entitlement and expiry

- Each premium package maps to `premium_content` independently; a service plan
  maps to no premium entitlement.
- Expiry uses UTC calendar months, not fixed days:
  - 31 Jan + 1 month = 28 Feb (29 Feb in a leap year)
  - 31 Aug + 6 months = 28 Feb
  - 29 Feb 2024 + 12 months = 28 Feb 2025
- An active/trialing subscription whose period end has passed is reported as
  `expired`, shows as Free for tier purposes, and routes to Upgrade rather than
  the billing portal.
- No automatic renewal, cancellation or entitlement mutation was added.

## Verification results

| Check | Result |
|---|---|
| Backend `npx tsc --noEmit` | PASS - 0 errors |
| Backend `npm test` | PASS - 84 passed, 0 failed |
| Backend subscription tests | PASS - 7 passed |
| Frontend TypeScript | PASS - 0 errors |
| Frontend `npm test` | PASS - 39 passed, 0 failed |
| Frontend `npm run test:components -- --runInBand` | PASS - 36 passed, 7/7 suites |
| Premium package component tests | PASS - 7 passed |

## Not performed

- **APK/build/install/device inspection: NOT RUN** per the explicit
  `DONT BUILD APK` instruction. No screenshots or physical-device evidence are
  claimed.
- No Stripe/Square integration, real checkout, real subscription, production
  price/env/secret/DB change, deployment or AAB submission.
- Existing checkout and billing-portal stubs remain stubs.
