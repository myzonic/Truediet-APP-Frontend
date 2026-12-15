# Phase 6 Offline and Network

Runtime offline testing: **BLOCKED** (no device/emulator). Code review only.

Reviewed: AsyncStorage caches (saved, messages, preferences, profile), persisted pending-tracking queue flushed on reconnect/foreground then cleared, 401 signs out while network errors keep credentials, retry buttons on load failures, DB unique constraints preventing duplicate replay.

Confirmed gaps (not fixed; need device verification): no explicit request timeout, no `AbortController` cancellation, no exponential backoff with jitter.

Planned device procedure: open online → load content → airplane mode → navigate cached screens → attempt an offline write → reconnect → verify the queue flushes once → check for duplicate records → verify session-expiry behavior.
