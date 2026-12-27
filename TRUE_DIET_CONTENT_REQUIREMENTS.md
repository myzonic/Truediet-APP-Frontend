# TrueDiet Content and Owner Requirements

These requests were derived from the committed frontend/backend source audit at `68b3c29` and backend source available in `server/`. No missing facts, nutrition values, clinical claims, credentials, testimonials or legal statements have been invented.

## A. Critical release blockers

### CONTENT-001 — Final legal and privacy copy

- **Screens/routes:** `Legal`, `Privacy`, account flows, onboarding consent surfaces.
- **Current state:** The app displays draft-like headings and broad data-handling language; final Terms, Privacy Policy, educational disclaimer, retention and deletion wording are not present.
- **Why needed:** These statements describe real processing of account, nutrition, voice, appointment and notification data and must match the deployed services.
- **Provider:** Maureen/business owner plus authorized legal/privacy reviewer.
- **Approval:** Required.
- **Please provide or confirm:**
  - Legal entity name and jurisdiction:
  - Business/contact address or support contact:
  - Privacy contact/DPO email:
  - Data categories collected:
  - Purpose and legal basis for each category:
  - Processors used (hosting, email, Cal.com, speech, analytics, push):
  - Retention period by category:
  - Account export and deletion behavior:
  - Health/nutrition disclaimer:
  - Terms, refund, cancellation and dispute wording:
  - Effective date and approved final documents:

### CONTENT-002 — Authentication and email operations

- **Screens/routes:** `AccountSetup`, `Login`, `CreateAccount`, `ForgotPassword`, `ResetConfirmation`.
- **Current state:** Better Auth routes exist in source, but a production email provider/from-address and end-to-end delivery policy are not confirmed.
- **Why needed:** Verification and reset screens cannot be safely released without working, authorized email delivery.
- **Provider:** Backend owner/DevOps.
- **Approval:** Business owner approval of sender identity and email wording.
- **Please provide:** SMTP/provider name, verified sender address, reply-to address, verification expiry, reset expiry, resend limits, support escalation wording, and the approved email templates. Secrets must be supplied through deployment secrets, never in source or this document.

### CONTENT-003 — Payments and store product decisions

- **Screens/routes:** `FreePremium`, `Packages`, `PackageDetail`, `Subscription`, `Checkout`.
- **Current state:** UI references Premium and checkout, but provider implementation/product IDs and the final Free/Premium allocation are incomplete. Historical seeded prices are `$9` monthly, `$45` six-month and `$80` twelve-month; the current runtime catalog must remain server-authoritative.
- **Why needed:** Digital content sold in the mobile app needs the approved store billing design; professional consultations may follow a separate service checkout.
- **Provider:** Maureen/product owner with finance and mobile-store reviewer.
- **Approval:** Required before implementation.
- **Please decide:**
  - Which benefits are Free, Premium, or separately paid:
  - Whether digital Premium uses Apple IAP/Google Play Billing (RevenueCat or another approved provider):
  - Store product IDs and entitlement key names:
  - Renewal, cancellation, grace-period and refund policy:
  - Whether the listed prices remain unchanged:
  - Which one-to-one services are excluded from the subscription:

## B. Nutrition and educational content

### CONTENT-004 — Approved article and myth library

- **Screens/routes:** `Learn`, `Topic`, `Article`, `Myths`, `MythDetail`, `SearchScreen`, `Blog`.
- **Current state:** Bundled fallback and backend seed catalogs differ in counts. Existing claims are educational copy but not all have a recorded current review date/reference.
- **Needed:** One approved catalog with title, summary, body, author, read time, review date, references and premium flag per item.
- **Provider:** Maureen/dietitian reviewer.
- **Approval:** Required for nutrition/clinical wording.
- **Please provide for each item:** canonical ID/slug, final title, intended audience, final body, references/links, reviewed-by, review date, disclaimer requirement, and Free/Premium status. Confirm whether “Peptides & Supplements,” “anti-inflammatory,” diabetes, celiac/gluten and weight-related content is in scope and how it should be qualified.

### CONTENT-005 — Recipe facts and safety review

- **Screens/routes:** `Recipes`, `RecipeDetail`, saved recipe content, personalization filters.
- **Current state:** Recipes contain names, qualitative tags and descriptions, but independently validated measured ingredients, yield, serving size, allergens and nutrient calculations are not established.
- **Needed:** Approved recipe records; do not label a recipe allergy-safe without validated ingredient and cross-contact information.
- **Provider:** Maureen/dietitian, with nutrition-calculation review.
- **Please provide per recipe:** final title, ingredients with quantities and raw/cooked state, method, yield, serving size, allergens, substitutions, nutrition per serving (if approved), image/license, source/reference, and review date.

### CONTENT-006 — Label-reading illustration

- **Screen/route:** `LabelReading`.
- **Current state:** The source includes an illustrative Nutrition Facts panel with a calorie value but the serving basis is not unmistakable in the panel.
- **Needed:** Confirm whether the panel is a fictional teaching illustration or a licensed/real label and supply its serving basis.
- **Provider:** Maureen/dietitian.
- **Please provide:** approved label image or permission to keep the illustration, serving size, servings per container, all displayed nutrient values, intended learning point, and final disclaimer. Any value not supplied should be removed rather than guessed.

### CONTENT-007 — Voice meal logging consent and review wording

- **Screen/route:** `VoiceFoodLog`.
- **Current state:** Voice/transcription behavior and data-processing wording are not fully verified; meal text must be reviewed by the user before saving.
- **Needed:** Approved provider, retention/deletion behavior, consent text, error wording and review/confirmation copy.
- **Provider:** Maureen/product owner plus privacy reviewer.
- **Please provide:** transcription provider/model, whether audio leaves the device, audio retention period, transcript retention period, user consent wording, correction prompt, confidence warning, and approved “education only” disclaimer.

## C. Business and service information

### CONTENT-008 — Maureen profile

- **Screen/route:** `MaureenProfile`.
- **Current state:** Source contains Registered Dietitian, Medical Nutrition Therapy and 23+ years statements plus philosophy copy. These are not treated as verified merely because they are in source.
- **Needed:** Approved biography and credentials, with exact formatting.
- **Provider:** Maureen.
- **Approval:** Required.
- **Please provide:** approved name, credentials/licenses and jurisdictions, experience wording, specialties, biography, philosophy, profile photo (original or licensed), alt text, and any claims that must not appear.

### CONTENT-009 — Telehealth and packages

- **Screens/routes:** `Dietitian`, `Telehealth`, `AppointmentDetail`, `Packages`, `PackageDetail`.
- **Current state:** Cal.com-related flow exists in source history, but service types, availability, cancellation policy, and join-link rules are not release-complete.
- **Needed:** Exact service catalog and scheduling policy.
- **Provider:** Maureen/business owner and scheduling administrator.
- **Please provide:** service names, duration, price/currency, included deliverables, phone/video method, availability/time zone, reschedule/cancellation/no-show policy, intake/consent requirements, follow-up policy, and whether consultation is separate from Premium.

### CONTENT-010 — Classes, webinars and podcast

- **Screens/routes:** `Resources`, `Webinars`, `WebinarDetail`, `WebinarConfirmation`, `RecordedClasses`, `Podcast`, `PodcastDetail`.
- **Current state:** Source includes generic cards and sample schedule text; current events, recordings and media URLs are not verified.
- **Needed:** Approved catalog and media links.
- **Provider:** Maureen/content administrator.
- **Please provide:** title, type, description, instructor, date/time/time zone, duration, registration capacity, join URL policy, recording URL, podcast platform URL, thumbnail, transcript/captions, Free/Premium status, and cancellation/reminder wording.

### CONTENT-011 — Support and notification policy

- **Screens/routes:** `Support`, `Notifications`, `Settings`.
- **Current state:** Support screen is informational; notification backend/provider and response expectations are incomplete.
- **Needed:** Real support destination and notification policy.
- **Provider:** Business owner/operations.
- **Please provide:** support email/form endpoint, operating hours, expected response time, emergency/non-clinical boundary, notification categories, opt-in defaults, quiet hours, reminder policy, and unsubscribe wording.

## D. Visual assets and typography

### CONTENT-012 — Approved brand font files

- **Screens:** App-wide.
- **Current state:** Runtime uses bundled Roboto files. The requested Pliant, Chivo, Sofia Sans and Encode Sans Semi Expanded files are not present in `assets/fonts`.
- **Needed:** Licensed files and family/weight mapping.
- **Provider:** Brand owner/design owner.
- **Please provide:** exact approved family per usage (display/body/accent), licensed `.ttf`/`.otf` files, weights/styles, license confirmation and fallback policy. No font substitution should be made without approval.

### CONTENT-013 — Maureen and content imagery

- **Screens/routes:** `MaureenProfile`, article/resource/recipe cards, webinar/podcast cards.
- **Current state:** Some routes have no verified production imagery or license metadata.
- **Needed:** Original or licensed assets with accessibility text.
- **Provider:** Maureen/brand owner.
- **Please provide per asset:** reference ID, target screen, source/license, original or stock status, crop/aspect ratio, minimum resolution, focal subject, alt text, attribution and expiry (if any). Recommended card aspect ratio: 16:9 or 4:3; confirm before delivery.

## E. Legal, privacy and clinical approval

### CONTENT-014 — Data retention and deletion matrix

- **Screens/routes:** `Privacy`, `Settings`, voice logging, tracking, appointments, notifications.
- **Current state:** Source references export/deletion but does not establish a complete retention matrix or verified processor practices.
- **Needed:** Approved policy by data category.
- **Provider:** Privacy/legal owner with backend operator.
- **Please provide:** category, storage system, purpose, retention period, deletion trigger, backups/restore handling, processor, cross-border transfer, user access/export method and deletion exception for each of account/contact, nutrition/weight/food logs, voice/audio/transcript, Cal.com appointment data, push tokens and Google OAuth data.

### CONTENT-015 — Personalization wording approval

- **Screens/routes:** `Home`, `NutritionProfile`, onboarding.
- **Current state:** Copy says recommendations are personalized around selected goals/preferences, while fallback behavior can display generic defaults when no profile is available.
- **Needed:** Approved distinction between generic education and individualized guidance.
- **Provider:** Maureen/product owner.
- **Please approve one wording direction:**
  - “Explore education based on the goals you selected.”
  - “These are general education suggestions; complete your profile for more relevant recommendations.”
  - Or provide approved wording that accurately describes the actual personalization algorithm and its limits.

### CONTENT-016 — Clinical claim review register

- **Screens/routes:** all nutrition education, recipes, myths, balanced-meal and progress screens.
- **Current state:** No claim is certified accurate solely from source presence.
- **Needed:** A review decision for each statement implying prevention, treatment, disease benefit, detox, anti-inflammatory effect, metabolism change, weight loss or supplement efficacy.
- **Provider:** Maureen/dietitian, with legal review where applicable.
- **Please provide:** exact claim, keep/modify/remove decision, supporting reference, review date, required qualifier and approved final wording.

## Completion state

The UI/content audit can continue for source-backed layout and interaction defects while these requests are answered. A production content release cannot be declared complete until the BLOCKER items are answered and the affected routes are rechecked. The Nutrition Facts Scanner QA app remains separate and is not evidence for the production TrueDiet app.
