# TrueDiet admin and operations specification

## Current finding

No admin navigation, admin API namespace or role-based admin service was found in the inspected frontend/backend pair. Do not expose an ordinary user screen as an admin console.

## Required controls before implementation

- Roles: at minimum owner, dietitian/content reviewer, support operator and read-only auditor; deny by default.
- Authentication: separate privileged session policy, MFA requirement decision, short idle timeout and re-authentication for exports, deletion or entitlement changes.
- Authorization: server-side RBAC on every route; UI hiding is not authorization. Every query must be tenant/user scoped.
- Audit log: actor, action, target, timestamp, outcome, request correlation ID and reason; do not log passwords, tokens, raw health data or reset URLs.
- Content workflow: draft → dietitian review → owner publish → versioned rollback. Clinical claims cannot publish while `Not reviewed`.
- Operations: appointments, webinar assets, support tickets and entitlement grants need separate least-privilege permissions.
- Safety: no direct database console from the app; break-glass access must be time-bound and auditable.

## Approval gate

Owner must approve roles, Maureen must approve clinical/content permissions, and privacy/legal must approve audit-log retention and admin access to health-related data. No implementation is included in Phase 2K-O.
