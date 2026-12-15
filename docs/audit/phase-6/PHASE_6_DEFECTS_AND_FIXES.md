# Phase 6 Defects and Fixes

No new defect was confirmed in Phase 6 that could be fixed safely in this environment; **no application code changed** and no empty commit was created.

| ID | Severity | Finding | Status |
|---|---|---|---|
| P6-01 | P0 | Production DB credential rotation | BLOCKED (operator) |
| P6-02 | P1 | No Android device/emulator for UI QA | BLOCKED |
| P6-03 | P1 | Navigation linking absent | Open (needs device validation) |
| P6-04 | P1 | Google OAuth device E2E | BLOCKED |
| P6-05 | P1 | Push delivery credentials | BLOCKED |
| P6-06 | P1 | Apple credentials for iOS | BLOCKED |
| P6-07 | P2 | Request timeout/cancellation/backoff missing | Open |
| P6-08 | P2 | Dependency advisories untriaged | Open |
| P6-09 | P2 | Redis live re-run pending deployment | BLOCKED |

Historically fixed and regression-tested: webinar capacity, join URL gating, podcast states, notification inbox, ErrorBoundary logging, OAuth state, JWT revocation, rate limiting, body caps, atomic Redis consume.
