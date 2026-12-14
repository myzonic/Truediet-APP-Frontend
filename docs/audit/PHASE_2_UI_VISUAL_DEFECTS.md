# Phase 2 UI Visual Defects

No new UI defect was confirmed this phase (no rendered evidence available for individual screens). The register below carries the defects found and fixed across the program.

| ID | Screen | Source | Defect | Priority | Status |
|---|---|---|---|---|---|
| VD-01 | Webinar Details | ResourceScreens.tsx | Undefined variables in the capacity block | P1 | FIXED AND VERIFIED |
| VD-02 | Webinar Details | ResourceScreens.tsx | Join URL not released to registrants; wrong field name | P1 | FIXED AND VERIFIED |
| VD-03 | Classes | ResourceScreens.tsx | "min · undefined" detail line | P3 | FIXED AND VERIFIED |
| VD-04 | Podcast Listing | ResourceScreens.tsx | Loading/error/order/a11y gaps | P2 | FIXED AND VERIFIED |
| VD-05 | Packages | ProfileScreens.tsx | Invented fallback plans shown as real | P1 | FIXED AND VERIFIED |
| VD-06 | Premium Content | UtilityScreens.tsx | CTA ignored sign-in; tier not from server | P2 | FIXED AND VERIFIED |
| VD-07 | Notifications | UtilityScreens.tsx | No inbox, badge or read states | P2 | FIXED AND VERIFIED |
| VD-08 | ErrorBoundary | ErrorBoundary.tsx | Logged a message that could embed PII | P2 | FIXED AND VERIFIED |

## Evidence limitation
Before/after screenshots could not be captured: no device, emulator or per-screen web route exists. I do not fabricate screenshot evidence. Each fix was verified by TypeScript checks, unit tests and/or Playwright API tests instead.
