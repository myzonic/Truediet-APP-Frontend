# TrueDiet Nutrition Facts scanner — implementation specification

## Current finding

The source contains an educational `LabelReadingScreen`, but no camera permission flow, barcode decoder, OCR pipeline, scanner API, or nutrition-facts result model. A label-reading article must not be represented as a working scanner.

## Required product contract (approval gate)

- Capture: camera permission, capture/retry, crop guidance, low-light and no-label states.
- Input: support only explicitly selected barcode formats and/or OCR. Record the chosen provider and supported countries before implementation.
- Result: serving size, servings/container, calories, total fat, saturated fat, trans fat, cholesterol, sodium, carbohydrate, fiber, total/added sugar, protein and any declared micronutrients, each with unit and source/confidence.
- Corrections: user can edit every parsed field; visibly label estimates and missing values; never silently convert an unknown unit.
- Validation: range/unit checks, duplicate scan handling, provider timeout, rate limiting, offline/no-network state and an explicit “not found” state.
- Privacy: default to processing without retaining the raw image; if retention is required, obtain a separate owner/privacy decision, document purpose, retention, deletion and cross-border processing.
- Safety: scanner output is informational, not a diagnosis or individualized clinical recommendation. Disease/allergen claims require Maureen/dietitian review.
- Accessibility: VoiceOver/TalkBack labels, large tap targets, keyboard correction, readable units, and a text-only fallback.

## Proposed screens and API (not implemented)

1. `NutritionScannerScreen`: permission, capture and retry.
2. `NutritionScanReviewScreen`: parsed fields, confidence, edit and save/discard.
3. `POST /api/nutrition-scans` only after backend owner approval; payload must be user-scoped and must not include raw image unless approved.
4. Persist a normalized nutrition snapshot with source/provider metadata, not an un-auditable free-form result.

Open decisions: barcode vs OCR vs both, provider, supported markets, image retention, rate/cost budget, allergen taxonomy, and whether scan history is Free or Premium.
