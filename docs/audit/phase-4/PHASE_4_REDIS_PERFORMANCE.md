# Phase 4 Redis Performance

## Reconciding the evidence (important)
- **Live run (operator, earlier):** PING, INCR, PEXPIRE/PTTL and DECR PASSED; concurrent consume at limit 3 returned **allowed=2 - FAILED**. Root cause: the verification script reused one counter key (prior consume consumed a slot), plus `INCR`/`PEXPIRE` were two round-trips.
- **Fix (`6565ff0`):** fresh key per check in the script; atomic Lua consume (`INCR` + conditional `PEXPIRE` + `PTTL` + decision in one script).
- **Mocked unit tests (executed):** concurrency cannot exceed the limit, shared-store behaviour, TTL set once, release, store-unavailable fail-closed (503), reconnection recovery.
- **Corrected live re-run:** NOT reported yet. A "previous live verification passed concurrency" claim does not match the recorded failed run and is not accepted as evidence.

| Check | Status |
|---|---|
| Live PING / INCR / PEXPIRE / PTTL / DECR | PASS (historical, before the fix) |
| Live concurrency | FAIL historically → fixed in code → **re-run BLOCKED** (needs container access with REDIS_URL) |
| Atomic Lua implementation | PASS (unit tests, mocked) |
| Fail-closed on Redis outage | PASS (unit test) |

Next step: after deploying `6565ff0`, run `node scripts/redis-verify.mjs` in the container; expect 6 PASS lines and `RESULT: PASS`.
