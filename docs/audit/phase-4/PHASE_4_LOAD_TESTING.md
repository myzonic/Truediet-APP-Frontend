# Phase 4 Load Testing

**Status: NOT TESTED** - no load test was executed.

Reason: no load-test harness exists in the repositories, and this Windows environment has no Docker/Android tooling. Running a test against the public production API is explicitly forbidden by the project rules.

Environment that would be used for a safe run:
- Backend running locally against the disposable QA PostgreSQL (`truediet_qa`, port 5433) with the in-memory or a local Redis limiter.
- Synthetic users only (`qa-user-*`), never production accounts.

Planned concurrency steps: 1, 10, 25, 50 requests (sequential ramp), measuring RPS, median/p95/p99 latency and the error rate per endpoint group (auth, profile, content, tracking, registrations, notifications). Metrics for this phase: **none measured** - no numbers are invented.
