# Backend Concepts To Study

| Concept | Where to see it here |
|---|---|
| domain modeling from a product workflow perspective | `prisma/schema.prisma` (27 models) |
| service vs repository ownership | `src/modules/auth/service.ts` with `repository.ts`; the dashboard service skips the repository (`src/modules/dashboard/service.ts:9`) |
| explicit RBAC | `src/lib/auth/permissions.ts:24-84` |
| status transition design | history tables in the schema (`:253`, `:320`, `:377`, `:456`, `:518`, `:556`); no transition helpers in code yet |
| audit/history table design | `AuditLog` (`prisma/schema.prisma:621`) |
| reporting aggregation logic | `src/modules/dashboard/service.ts:20-41` |
| demo-mode vs production-mode compromises | `src/lib/demo/state.ts:438-448` versus `src/lib/db/prisma.ts` |
| opaque server-side sessions | `src/lib/auth/session.ts:19-100` |
| fail-closed authorization | `src/lib/auth/permissions.ts:72-78`, asserted in `tests/unit/permissions.test.ts:19-23` |
| migrating from an in-memory store to a database safely | `docs/learning/next-session-handoff.md`, section "Important Constraint" |

## Exercise

**Goal:** apply one concept. **Check:** write a `transitionInvoiceStatus(current, next)` helper based on the `InvoiceStatus` enum (`prisma/schema.prisma:68`) with an explicit edge table, plus two unit tests (one allowed edge, one rejected edge).
</content>
