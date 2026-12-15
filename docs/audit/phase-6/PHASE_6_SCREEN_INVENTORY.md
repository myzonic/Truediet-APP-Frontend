# Phase 6 Screen Inventory

Counts re-verified from `src/navigation`: **67 stack routes, 5 tabs, 8 onboarding routes (80 total)**; 38 official screens. No count changed since Phase 0.

| Artifact | Identity |
|---|---|
| Preview APK | EAS build `1dd24b59-1cae-4a5d-8efb-10c8ce811fb9`, FINISHED, APK 154.3 MB, valid ZIP (built from an earlier frontend commit) |
| Production AAB | EAS build `6337923a-fe5d-4a0e-a275-b59a924cae0e`, FINISHED, AAB 78.5 MB, signed with the EAS-managed keystore |

Neither artifact is verified to match the current commit `0e470c7`: many later commits exist, so a fresh EAS preview build would be required before device testing.

Per-screen statuses (Visual / Functional) are recorded in `PHASE_6_VISUAL_QA.md` and `PHASE_6_FUNCTIONAL_QA.md`; every screen is either PASS (API-level), CODE REVIEW ONLY or BLOCKED.
