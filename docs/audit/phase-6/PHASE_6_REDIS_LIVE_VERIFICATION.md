# Phase 6 Redis Live Verification

| Item | Status |
|---|---|
| Backend Redis store (atomic Lua consume) | Implemented and pushed in `6565ff0` |
| Unit tests (mocked Redis semantics) | PASS - concurrency never exceeds the limit, shared store, TTL once, release, fail-closed, reconnection |
| Live run before the fix (historical) | PING/INCR/PEXPIRE/PTTL/DECR PASS; concurrency FAILED (`allowed=2` due to key reuse in the script) |
| Corrected live re-run | **BLOCKED** - requires the fixed commit deployed and a terminal inside the container with `REDIS_URL` |

Nothing is claimed as live-verified. Once deployed, run inside the container:

`node scripts/redis-verify.mjs`

Expected: six PASS lines and `RESULT: PASS - live Redis store verified` (fresh keys per check; second burst denied). The script uses a unique `qa:ratelimit:verify:<uuid>` namespace and deletes only its own keys.
