# TrueDiet Phase 2K-M frontend readiness note

This branch carries the Phase 2K-L frontend source unchanged. Phase 2K-M does not add provider credentials, payment code, production configuration, or device/build artifacts.

## Source-backed status

- The clinical register is [`TRUE_DIET_CLINICAL_CLAIM_REVIEW.md`](./TRUE_DIET_CLINICAL_CLAIM_REVIEW.md). It contains 61 unique claim IDs (the document intentionally repeats each claim in its exact-wording and required-metadata tables). Every entry remains pending professional/legal/product review; none is marked clinically approved by this audit.
- The retention and privacy material remains in [`TRUE_DIET_RETENTION_MATRIX.md`](./TRUE_DIET_RETENTION_MATRIX.md). Server export and device-local AsyncStorage caches are distinct; local cache contents are not represented as server-exported data.
- The frontend must use the backend's custom PostgreSQL authentication contract from its configured API origin. No Better Auth migration or authentication architecture change is made in this phase.
- External email, Google OAuth, Cal.com, media, webinar, support, and payments remain provider/configuration gates. No fake URLs, credentials, live bookings, or billing behavior were added.

## Tests inherited from Phase 2K-L

- Jest: 5 suites / 10 tests passed.
- TypeScript (`tsc --noEmit`): passed.
- Existing Node regression scripts: 5 tests passed.

The backend Phase 2K-M document and recovery tests live on the corresponding backend review branch. No APK, iOS build, emulator, simulator, or physical-device test was run in this phase.
