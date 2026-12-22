# TrueDiet content audit

Date: 2026-12-22

## Scope and inventory

The audit covered the current frontend `origin/main` tree, including onboarding,
authentication, the five bottom tabs, tracking, learning, tools, resources,
profile/settings, subscriptions, notifications, support, appointments, voice
logging, and all registered empty/loading/error/success states.

- 67 `MainNavigator` stack declarations
- 9 onboarding `AppNavigator` declarations
- 5 `MainTabNavigator` tab declarations
- 74 screen component implementations found under `src/screens`

The declarations overlap where a tab also has a stack destination; these figures
are route/component counts, not a claim of 81 unique product screens.

## Changes completed

1. Reworded the food-substitution entries that used sentence fragments or
   unsupported safety/health claims. Gluten-free copy now tells members to check
   the label and cross-contact statement rather than declaring a product safe.
2. Corrected the source typo `HeavyMayo` to `Mayonnaise`.
3. Standardized the affected substitution wording to use concise, plain English
   (`lower-calorie`, `lower-carbohydrate`, and `similar protein`).
4. Corrected `enrolment` to the app's otherwise US-English `enrollment`.
5. Corrected the checkout state: the screen now loads the server's
   `paymentsConfigured` flag, does not describe unavailable billing as an active
   secure checkout, and disables the checkout action until the server reports
   billing availability. No prices, payment logic, or API contracts changed.

## Claims requiring registered-dietitian review

The app still contains educational wording that should be clinically reviewed
before public release, even where it is accompanied by disclaimers: the
anti-inflammatory reset title, health-condition guidance, hydration estimates,
and phrases such as “complete plant protein,” “slower digestion,” and
“heart-healthy.” No new clinical claim was added in this audit and no nutrition
calculation was changed.

## Subscription content

The frontend reads the server-authoritative package list and keeps the existing
$9 monthly, $45 six-month, and $80 twelve-month packages unchanged. Billing is
still reported as unavailable unless the backend explicitly returns
`paymentsConfigured: true`; no checkout was activated.

## Verification

- Static route/content inventory: completed.
- Frontend TypeScript check: the existing checkout and substitution changes have
  no affected-file type errors; the repository-wide check remains dependent on
  test/dev packages that are not installed in this Windows checkout.
- Device/iOS visual verification: not performed in this content-only pass; an
  Android device and iOS Simulator session were not available through the
  isolated worktree.
- Backend files and production data: unchanged.

