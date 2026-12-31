# TrueDiet Phase 2K-P remaining blockers

## Critical or owner-controlled

- Nutrition Facts scanner provider, data model, image-retention rule, OCR/barcode budget and allergen policy require owner/privacy approval.
- Admin roles, MFA, least-privilege permissions, audit-log retention and support workflows require owner approval; no admin privileges were added.
- All 61 clinical claims remain pending Maureen/dietitian review and references.
- Premium provider, receipt validation, entitlement source of truth, webhook signing, refunds and store policy remain unselected.
- Email, Google OAuth, Cal.com sandbox, push provider and media hosting credentials/operational evidence remain unavailable.
- Privacy policy, retention exceptions, provider deletion, backup deletion and account-deletion notices require privacy/legal approval.

## Technical blockers

- Disposable PostgreSQL cannot initialize in this Windows sandbox (`initdb` restricted-token error 87/3). No PostgreSQL service, Docker or `psql` binary is available, so current API integration cannot be executed here.
- Device/simulator QA is intentionally deferred.
- Backend account deletion does not explicitly remove orphan verification rows or third-party/provider/backups; behavior was not changed without approval.

TrueDiet remains **NOT READY** for production.
