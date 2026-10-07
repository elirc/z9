# Testing Strategy

`npm test` runs Vitest with `environment: "node"` and `globals: true` (`vitest.config.ts`). Outcomes below are what the assertions expect; the suite was not re-run for this document.

## Included now

| File | What it asserts |
|---|---|
| `tests/unit/permissions.test.ts:5-24` | admin can write invoices; client cannot; team member can write deliverables but not invoices; prototype property names fail closed |
| `tests/unit/auth-repository.test.ts:3-16` | seeded admin found by email; unknown email returns null |
| `tests/unit/session.test.ts:14-39` | session id is opaque and re-resolves the user; forged, expired and logged-out tokens are rejected; no session for a missing user (401) |
| `tests/integration/auth-login-route.test.ts:22-36` | login returns the profile, not the session id, and sets `portal_session` |
| `tests/integration/dashboard-overview.test.ts:8-61` | admin totals from the demo store; client scoping and zeroed time; unknown role → 403; foreign and unlinked entities excluded |
| `tests/integration/dashboard-route.test.ts:12-19` | the route rejects an unknown role with 403 before aggregation |

Techniques worth copying: `vi.mock("next/headers")` with an in-memory cookie map (`session.test.ts:4-10`), and mutating the demo store inside `try/finally` with a `structuredClone` snapshot to restore it (`dashboard-overview.test.ts:37-59`).

## Blind spots

- No test sends an invalid login body, so the 500-instead-of-400 bug is invisible.
- The "integration" tests run against the demo store, not PostgreSQL.
- `dashboard-overview.test.ts` restores state with `Object.assign(state, snapshot)`, which restores top-level arrays but would not remove new top-level keys; fine today, fragile if the store grows.

## What production-grade testing would add

- route-handler tests for HTTP status and error mapping (start with a ZodError case)
- workflow transition tests for proposals, invoices and deliverables once they exist
- repository tests against a real PostgreSQL test database
- end-to-end tests for login and the first CRUD module

## Exercise

**Goal:** add the missing error-mapping test. **Check:** add a case to `tests/integration/auth-login-route.test.ts` posting `{"email":"bad"}` and expect status 400. It fails today (500) and passes after `errorResponse` handles `ZodError`.