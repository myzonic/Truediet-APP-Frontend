# Phase 4 Defects and Fixes

| ID | Severity | Component | Finding | Root cause | Fix | Regression test | Status |
|---|---|---|---|---|---|---|---|
| P4-01 | P2 | `src/lib/api-client.ts` | No request timeout or cancellation | `fetch` has no timeout option | Not fixed (needs device-verified design) | - | BLOCKED |
| P4-02 | P2 | list screens | Full arrays inside `ScrollView` instead of `FlatList` | historic implementation | Not fixed (no measured jank evidence) | - | PARTIAL |
| P4-03 | P2 | retry logic | No exponential backoff | manual retries | Not fixed | - | BLOCKED |
| P4-04 | P1 | Redis live concurrency | Prior live verification failed | shared key + non-atomic TTL init | Fixed in `6565ff0` (Lua consume, fresh keys) | unit tests PASS; live re-run pending | FIXED IN CODE - LIVE VERIFY PENDING |

No other confirmed defect was found in this phase; no speculative changes were made.
