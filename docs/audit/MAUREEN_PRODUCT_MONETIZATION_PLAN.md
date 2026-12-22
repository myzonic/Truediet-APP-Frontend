# TrueDiet product and monetization plan

Planning and audit only. No Free/Premium restriction, price, entitlement,
database, payment, or production configuration was changed.

Date: 2026-12-22
Source reviewed: frontend `2fe3fed` plus pushed QA report `6247be3`; backend
`8641e2d`.

## 1. Maureen's original requirements

These are the product requirements supplied for this review, not new ideas:

1. Nutrition Truth and evidence-based education
2. Personalized nutrition services
3. Food and nutrition tracking
4. Voice-based meal logging
5. Recipes
6. Blog and educational resources
7. Live and recorded webinars/classes
8. Podcast
9. Chat / Ask the Dietitian
10. Telehealth appointments with Maureen
11. Packages and nutrition services
12. Free and Premium access

The product's governing promise should remain: clear nutrition education,
personalized support, and protection from misinformation—not diagnosis or a
guaranteed clinical outcome.

## 2. Existing application inventory

| Requirement | Evidence in the current application | Assessment |
|---|---|---|
| Nutrition Truth | Learn, myths, articles, resources, disclaimers, content API and seeded content | Implemented in product; ongoing dietitian/editorial governance required |
| Personalized nutrition services | Onboarding, nutrition profile, assessment, profile API, Dietitian screen and secure message threads | Partially implemented: member workflow exists, but staffing/SLA and clinical scope are not defined |
| Food/nutrition tracking | Meal log, hunger/fullness, water, weight, progress screens; `/api/meals`, `/api/hunger`, `/api/water`, `/api/weight`, `/api/progress` | Implemented technically; production data and reconciliation still need operational monitoring |
| Voice meal logging | Expo recording, editable transcript/review, `/api/voice/transcribe`, `/api/voice/parse`, Groq server integration and voice history | Partially implemented: requires a production Groq key, quota/retention policy and cost controls |
| Recipes | Recipes screen, API-first loading, structured mapping and labelled fallback | Implemented with content/data review required |
| Blog/resources | Content library, search, saved items, resource progress and premium detail gating | Implemented technically; publishing workflow and editorial ownership need confirmation |
| Webinars/classes | Webinars, recorded classes, registrations, capacity and member-only join-link handling | Partially implemented: live schedule, host operations and cancellation policy depend on Maureen |
| Podcast | Episode list/detail, safe HTTPS listen links and podcast QA utilities | Partially implemented: catalogue and approved media URLs must be maintained |
| Ask the Dietitian | Dietitian screen, authenticated message threads and message endpoints | Partially implemented: response time, hours, escalation and included volume are undecided |
| Telehealth | Phone/video UI, Cal v2 slots/bookings, appointment persistence, cancellation/rescheduling and signed webhooks | Partially implemented: production Cal credentials/deployment and real operational availability remain blockers |
| Packages/services | Packages/profile service screens and server-authoritative plan catalogue | Partially implemented: package definitions, delivery scope and booking/payment relationship need approval |
| Free/Premium access | `plans`, `subscriptions`, `entitlements`, premium content gates and current-tier UI | Partially implemented: payment provider checkout/webhook is not implemented and final entitlements are not approved |

“Implemented” here means code paths exist and passed static/unit checks; it does
not mean every production integration or live service was verified.

## 3. Recommended allocation (decision draft)

This is a recommendation for Maureen's approval, not an implementation.

| Feature | Recommended category | Business reason |
|---|---|---|
| Nutrition Truth landing content, myths and a starter set of articles | Free | Lets people experience the mission and builds trust before payment |
| Selected non-premium resources and basic recipes | Free | Demonstrates practical value without giving away the complete library |
| Account, consent, profile and basic nutrition assessment | Free | Required for a safe, personalized member experience |
| Essential meal logging, hunger/fullness, water and a short recent history | Free | Establishes the daily habit and makes the app useful immediately |
| Basic daily nutrition summary | Free | Gives a clear benefit without promising clinical monitoring |
| Full resource library, premium guides and exclusive classes | Premium | A defensible recurring digital-content benefit |
| Extended history, trend views and export/reporting | Premium | Higher ongoing utility for committed members |
| Voice meal logging | Premium with a fair-use quota | Adds convenience and has a measurable Groq/API cost; quota protects margins |
| Advanced insights and meal-planning/grocery resources | Premium | Converts accumulated tracking data into additional practical value |
| Ask the Dietitian | Requires Maureen's approval | Could be Premium with a monthly message allowance, or a separate service; unlimited access is unsafe for staffing economics |
| One-to-one phone/video appointment with Maureen | Separately Paid Service | A scheduled professional service consumes scarce dietitian time and should not be silently bundled into a $9 plan |
| Consultation packages | Separately Paid Service | Allows a defined number/duration of visits and explicit cancellation/refund terms |
| Online subscription checkout | Not Yet Available | Backend currently reports payments disabled and checkout/webhook creation is pending |
| Live classes/webinars | Requires Maureen's approval | Could be free lead events, Premium events, or individually ticketed depending on preparation and capacity |
| Advertisements, sponsorships and partners | Requires Maureen's approval | Must protect clinical credibility, editorial independence and member trust |

## 4. Recommended Free experience

The Free plan should feel complete rather than a demo: Nutrition Truth content,
selected articles/myths, basic recipes, onboarding/profile, meal and hunger
logging, water/weight tracking, daily summaries, and a limited recent history.
Free users should also be able to see the service model and book or inquire about
a separately paid consultation without receiving an implied free clinical
appointment.

Suggested limits are deliberately left for approval: history window, number of
saved resources, and any voice allowance should be chosen after observing actual
storage/API costs, not guessed in code.

## 5. Recommended Premium experience

Premium should provide meaningful additional digital value: the complete
educational library, premium recipes and meal-planning resources, extended
history, trend summaries, export/reporting, advanced non-diagnostic insights,
and a defined fair-use voice allowance. Premium copy must say “education” or
“insight,” not diagnosis, treatment, or guaranteed weight loss.

If Ask the Dietitian is included, it should state a response window, office
hours, message allowance and escalation limits. A Premium subscription must not
promise unlimited one-to-one consultations.

## 6. Separately paid services

Telehealth phone/video visits and consultation packages should be priced and
scheduled independently from the digital subscription unless Maureen explicitly
chooses a bundled allowance. Each service needs a duration, availability rule,
late-cancellation/no-show policy, refund policy, timezone handling, and a clear
description of what the visit does and does not include.

## 7. Existing price analysis

Prices remain unchanged for this planning exercise:

| Package | Term revenue | Effective monthly price | Annualized revenue if renewed at the same term |
|---|---:|---:|---:|
| Monthly | $9 per month | $9.00 | $108 |
| Six-month | $45 per term | $7.50 | $90 |
| Twelve-month | $80 per term | $6.67 | $80 |

The six-month option is $9 cheaper than six monthly payments (16.7% less). The
twelve-month option is $28 cheaper than twelve monthly payments (25.9% less).
These are gross prices before payment fees, taxes, refunds, platform fees,
hosting, database, email/push, Cal.com, support, and Groq transcription costs.

No subscriber, conversion, churn, or profit projection is claimed. A valid
sustainability model needs at least:

`gross subscription revenue - payment/platform fees - fixed infrastructure - variable AI/API cost - support time - dietitian delivery time - refunds/taxes`.

The largest business risk is not the text-generation/API bill; it is promising
human dietitian time (messages, classes, or visits) without a capacity limit.
Voice transcription also needs a per-member quota or fair-use policy before it
is marketed as an unlimited Premium benefit.

## 8. Maureen's control points

Maureen should approve the source-of-truth process for content, recipes,
classes, podcast releases, consultation availability, package names/prices,
refunds, message response standards, sponsorships and partner policies. Any
clinical recommendation, health-condition guidance, hydration target wording or
nutrition claim should receive dietitian review before publication.

## 9. Priority roadmap

1. **Approval gate:** approve the Free/Premium matrix, clinical disclaimers,
   Ask-the-Dietitian model, telehealth/package model, service capacity and
   refund/cancellation rules.
2. **Entitlement specification:** turn the approved matrix into named
   entitlements and acceptance tests; do not gate by UI alone.
3. **Commercial infrastructure:** select a compliant payment model for the
   distribution channels, implement provider checkout/webhooks/portal, and test
   renewals, cancellation, expiry, refunds and failed payments.
4. **Voice economics:** measure average recording duration and Groq cost, then
   choose a fair-use quota, retention period and deletion flow.
5. **Service operations:** configure Cal production events, availability,
   reminders, no-show rules, message SLA and human escalation.
6. **Editorial operations:** add a review/publish process for content, recipes,
   classes and podcast links, with Maureen as final approver.
7. **Release QA:** rerun device, payment, entitlement, telehealth and privacy
   tests on real accounts before enabling any paid restriction.

## 10. Decisions requiring Maureen's approval

- Which resources, recipes, classes and podcast episodes are Free versus Premium.
- Whether voice logging is Premium, Free-with-quota, or separately metered.
- Whether Ask the Dietitian is included, capped, or separately paid; response SLA.
- Consultation duration, price, package contents, capacity, cancellation and
  refund policy.
- Whether any live webinar is free, Premium, or ticketed.
- Final annual/monthly package positioning and any promotional policy (prices
  themselves were not changed here).
- Content and clinical review ownership, publication cadence and disclaimer text.
- Acceptable sponsorship/advertising categories and editorial independence rules.

## Approval status

No subscription restriction has been implemented. No price, package, entitlement,
payment setting, database row or production configuration was changed for this
plan.

