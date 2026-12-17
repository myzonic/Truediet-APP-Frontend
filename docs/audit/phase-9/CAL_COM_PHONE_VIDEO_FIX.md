# Phase 9 — Cal.com Phone Call / Video Call source fix

Status: **CODE FIXED — TESTS PASS — PRODUCTION CONFIGURATION PENDING**

## Scope

This phase fixes the source-code cause of Phone Call bookings being created on
the Cal Video event and removes any possibility of a phone booking receiving a
fabricated video join link. No production configuration was changed, no real
booking was made, no credentials or secrets were used, and no APK/AAB, native
build, install, deployment or Dokploy action was started.

## Confirmed mapping

| Consultation | Cal.com event ID | Public booking page | Location | Phone field |
|---|---:|---|---|---|
| Phone Call | `7735026` | `https://cal.com/truediet/phonecall` | `attendeePhone` | Required, E.164 with country code |
| Video Call | `7621486` | `https://cal.com/truediet/videocall` | Cal Video (`integration: cal-video`) | Not sent |

The two IDs are public configuration, not secrets. They must never be collapsed
into a single event ID.

## Root cause

Phase 8 evidence showed production `/api/cal/config` reporting both
`consultations.phone.eventTypeId` and `consultations.video.eventTypeId` as
`7621486`, with top-level `bookingUrl: https://cal.com/truediet/30min`. The
frontend used the top-level event ID and the backend booking payload did not
send a phone location or phone-number field. A Phone Call selection therefore
created a Cal Video booking.

## Backend changes

- `server/src/lib/cal.ts`
  - Added `OFFICIAL_CONSULTATIONS` and strict per-format config accessors.
  - A missing, non-positive, unknown or cross-wired phone ID fails closed; it
    never falls back to the video ID.
  - `resolveConsultation()` accepts `visitType` or a legacy `eventTypeId`, but
    rejects unknown IDs and any request where the two disagree.
  - Added E.164 `normalizeAttendeePhone()`; local or malformed numbers are
    rejected before any network call.
  - Phone payload uses the documented v2 fields:
    `location: { type: "attendeePhone", phone }`,
    `attendee.phoneNumber`, and
    `bookingFieldsResponses.attendeePhoneNumber`.
  - Video payload keeps the explicit Cal Video integration location and never
    sends phone fields.
  - Upstream Cal.com bodies are never returned to clients; failures are stable
    status-only messages.
  - A booking is accepted only when Cal.com returns both an ID and a status.
  - A phone booking always returns `meetingUrl: null`; only a video booking can
    carry a real URL returned by Cal.com.
  - Webhook event ID mapping uses the official constants, so a stale deployed
    phone ID cannot relabel an official phone webhook as video.
- `server/src/routes/cal.ts`
  - `/api/cal/config` exposes distinct `consultations.video` and
    `consultations.phone` blocks with IDs, URLs and phone requirement.
  - `/api/cal/slots` and `/api/cal/bookings` resolve the event from config and
    reject mismatched client values with `400`.
  - Phone bookings require a valid phone number; all upstream failures become
    sanitized `502` responses.
- `server/src/routes/cal-webhook.ts`
  - Maps Cal event IDs to `visitType` and strips meeting URLs from phone
    bookings instead of hardcoding every appointment as video.
- `server/.env.example` and `server/docs/PRODUCTION-RUNBOOK.md`
  - Document distinct phone/video IDs and booking URLs and the fail-closed
    behavior.
- `server/src/lib/cal.test.ts` and `server/package.json`
  - Added 13 Cal regression tests and wired them into `npm test`.
- Cal verification scripts now assert the official distinct IDs, URLs, event
  payloads and absence of a phone meeting URL. They were not run because they
  require DB writes or a real external booking, both prohibited in this phase.

## Frontend changes

- `src/lib/cal.ts`
  - `selectCalConsultation()` uses `consultations[visitType]` from backend
    config, validates it against the official mapping, and returns `null` on
    missing/cross-wired config instead of substituting the top-level video ID.
  - Added the same E.164 normalization and a `canShowMeetingUrl()` guard that
    is true only for video visits with a real HTTP(S) URL.
- `src/screens/core/CoreFeatureScreens.tsx`
  - Availability and booking use the format-specific event ID.
  - Phone selection shows a phone-number field; confirmation is disabled until
    a valid international number is entered.
  - Phone number is sent with the booking and stored with the local
    appointment; video bookings omit it.
  - A stale configuration produces a clear unavailable error and no Cal
    booking call.
  - Retry now refreshes availability as well as config.
  - Existing colors, pill navigation, layout and screen structure were kept.
- `src/lib/appointments.ts`, `src/navigation/types.ts`
  - Propagate `phoneNumber` and allow `meetingUrl: null` without changing the
    existing appointment identity fields.
- `src/screens/utility/UtilityScreens.tsx`
  - Phone confirmation shows the entered number and never renders or opens a
    video link. Video confirmations still use the real Cal.com URL.
- Added 15 focused regression tests across `src/lib/cal.test.tsx`,
  `src/screens/core/TelehealthScreen.test.tsx` and
  `src/screens/utility/AppointmentDetailCal.test.tsx`.

## Verification

| Check | Command | Result |
|---|---|---|
| Backend TypeScript | `npx tsc --noEmit` | PASS — 0 errors |
| Backend unit tests | `npm test` | PASS — 77 passed, 0 failed, 0 skipped |
| New Cal backend tests | `npx tsx --test src/lib/cal.test.ts` | PASS — 13 passed, 0 failed, 0 skipped |
| Frontend TypeScript | `node --stack-size=8192 node_modules/typescript/lib/tsc.js --noEmit` | PASS — 0 errors |
| Frontend Node tests | `npm test` | PASS — 36 passed, 0 failed, 0 skipped |
| Frontend component tests | `npm run test:components -- --runInBand` | PASS — 29 passed, 0 failed, 0 skipped, 6/6 suites |
| Expo dependency check | `npx expo install --check` | PASS — dependencies up to date |
| Cal local integration script | `node scripts/cal-integration-verify.mjs` | NOT STARTED — requires DB writes |
| Playwright | `npx playwright test` | NOT STARTED — configured QA stack starts a database and writes test rows |

The default frontend TypeScript command can hit a Node stack-size limit in this
environment; the same compiler with an enlarged stack reported zero errors.

## Remaining operator actions

1. In production backend configuration set:
   - `CAL_EVENT_TYPE_ID=7621486`
   - `CAL_EVENT_TYPE_ID_PHONE=7735026`
   - `CAL_BOOKING_URL_VIDEO=https://cal.com/truediet/videocall`
   - `CAL_BOOKING_URL_PHONE=https://cal.com/truediet/phonecall`
   - `CAL_BOOKING_URL` may remain the legacy video page for older clients.
2. In Cal.com make `attendeePhoneNumber` required on event `7735026`.
3. Deploy the frontend commit and commit/deploy the separately maintained
   backend Phase 9 source change.
4. Re-check `/api/cal/config`: both consultation blocks must be `configured:
   true` with distinct IDs and official URLs.
5. Perform one controlled real Cal.com verification for each format and
   confirm only the video result contains a meeting URL.

External Cal.com booking verification is still pending; mocked tests are not a
substitute for it.

## Explicit non-actions

- APK BUILD: NOT STARTED
- AAB BUILD: NOT STARTED
- PRODUCTION DEPLOYMENT: NOT PERFORMED
