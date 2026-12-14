# Phase 4 Network and Offline

**Status: PARTIAL** - code reviewed, runtime not executed (no device).

| Check | Finding |
|---|---|
| API request timeouts | None configured on `fetch` (`src/lib/api-client.ts`) - a hanging request relies on OS timeout |
| Disconnection handling | `isOfflineError` paths keep cached data; tracking queues writes |
| Request cancellation | No AbortController usage found |
| Retry policy / backoff | Manual retry buttons; the pending-tracking queue retries on reconnect/foreground - no exponential backoff |
| Duplicate prevention | Busy guards, flush-once queue, DB unique constraints on save/registration/push tokens |
| Offline cache | Saved content, messages, preferences, profile in AsyncStorage |
| Replay queue | Persisted `truediet.pending_tracking.v1`, flushed then cleared |
| Auth expiry offline | 401 handler signs out; network errors keep credentials |
| Consistency after reconnect | Last-write-wins; no conflict merge |

P2 recommendations (not implemented - need device verification): request timeouts with cancellation, exponential backoff with jitter.
