# Phase 5 Defects and Fixes

No new defect was confirmed in this phase that could be fixed safely in this environment; no code was changed.

| ID | Severity | Finding | Status |
|---|---|---|---|
| P5-01 | P2 | React Navigation linking config absent | Open - needs device validation |
| P5-02 | P2 | No request timeout/cancellation/backoff in `api-client.ts` | Open - needs device verification |
| P5-03 | P2 | Full arrays inside ScrollView on list screens | Open - needs profiling evidence |
| P5-04 | P2 | Nutrition totals have no pure calculation module to unit-test | Open - extraction needed |
| P5-05 | P1 | Push delivery credentials missing | BLOCKED |
| P5-06 | P1 | Google OAuth device test | BLOCKED |
| P5-07 | P1 | iOS Apple credentials | BLOCKED |
| P5-08 | P0 | Production DB credential rotation | BLOCKED (operator) |

Previously fixed and verified defects (webinar capacity, join URL, podcast states, notification inbox, ErrorBoundary, OAuth state, Redis atomic consume) remain covered by their regression suites.
