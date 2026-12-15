# Phase 5 Screen Inventory

Authoritative counts from `src/navigation`: **67 stack routes, 5 tabs, 8 onboarding routes**; 38 official screens (see `FRONTEND_SCREEN_INVENTORY.md`). For each screen the audit records: route, component, API dependencies, auth requirement, loading/empty/error states, actions, data dependencies, existing tests, visual status and functional status.

| Status key | Visual | Functional |
|---|---|---|
| Shell rendered at 10 viewports | PASS (shared shell only) | n/a |
| Screens 26-38 | CODE REVIEW ONLY | PASS at API level (Playwright specs) |
| Screens 1-25 | CODE REVIEW ONLY | PARTIAL (many have no automated test) |
| Any native visual check | BLOCKED (no device/emulator) | BLOCKED |

No screen is marked "visual PASS" without rendered evidence, and no screen is omitted.
