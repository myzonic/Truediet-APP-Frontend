# TrueDiet clinical/content approval workflow

`TRUE_DIET_CLINICAL_CLAIM_REVIEW.md` contains 61 unique claim IDs. The inspected entries remain pending/Not reviewed; none is marked clinically approved in this phase.

## Required states

`PENDING_REVIEW` → `REFERENCE_REQUIRED` or `NEEDS_REVISION` → `APPROVED_BY_MAUREEN` → `OWNER_PUBLISHED`.
`REJECTED` claims stay unpublished. A claim cannot become approved because an automated test passes.

## Review record

For each claim retain exact wording and route/source location, intended audience, risk level (low/medium/high), evidence/reference requested, reviewer identity, approval date, qualifier, version and next review date. High-risk disease, treatment, supplement, detox, pregnancy, allergy and weight-loss claims require explicit dietitian review; legal/privacy review may also be required.

## Publication guard

The frontend/backend content pipeline must treat `Not reviewed`, missing reference and expired review as unpublished or clearly labelled educational draft. Do not silently rewrite the claims while waiting for Maureen’s approval.
