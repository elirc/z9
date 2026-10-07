# Data Flow

## Current shipped flow (traced)

### Login
1. `src/app/login/page.tsx` posts the form through React Query and `apiClient.post` (`src/features/shared/api-client.ts:27-33`).
2. `src/app/api/auth/login/route.ts:12-20`: `parseJsonBody` (`src/lib/api/route-helpers.ts:5-11`) → `authService.login` (`src/modules/auth/service.ts:6-22`) → `createSession` (`src/lib/auth/session.ts:23-45`).
3. `successResponse({ user })` (`src/lib/api/responses.ts:5-7`) → 200.

### Dashboard
1. `src/app/(app)/layout.tsx:11-17`: server-side `getCurrentSession()`; no session → `redirect("/login")`.
2. `src/features/dashboard/components/dashboard-overview-panel.tsx` fetches `GET /api/dashboard/overview` through `apiClient.get`.
3. `src/app/api/dashboard/overview/route.ts:6-16`: `requireSession()` (`session.ts:92-100`) → `assertPermission(role, "dashboard.read")` → `dashboardService.getOverview(session)`.
4. `src/modules/dashboard/service.ts:8-63`: reads `getDemoState()`, scopes by role, counts and sums in memory.
5. 200 with `{ counts, proposalConversion, revenueSnapshot, timeSummary }`.

### Errors
`errorResponse` (`responses.ts:9-30`) maps `AppError` (and its `UnauthorizedError`/`ForbiddenError` subclasses, `src/lib/api/errors.ts:1-22`) to `{ error: { message, details } }` with the error's status; everything else, including `ZodError`, becomes 500. On the client, `api-client.ts:17-22` throws `payload.error.message`.

## Production target flow

1. React client
2. Route handler
3. Zod validation (returning 400 on failure, which today is missing)
4. Permission gate
5. Service
6. Repository
7. Prisma/PostgreSQL
8. Audit/history write (the schema has `AuditLog` and per-entity history tables, `prisma/schema.prisma:621-633` and others)
9. Response mapping

## Where the seam is today

The only repository is `src/modules/auth/repository.ts:3-9`, and it reads the demo store. The dashboard service reads the demo store directly (`src/modules/dashboard/service.ts:9`). Moving to Prisma therefore means introducing a repository for the dashboard first, then swapping implementations.

What a junior engineer might do wrong: stop at step 5 and let demo data become permanent architecture.
What a stronger engineer notices: the demo store is mutable shared state on `global` (`src/lib/demo/state.ts:438-448`); any future write path added to it is untransactional and lost on restart.

## Exercises

1. **Goal:** trace one request end to end. **Check:** set breakpoints at the five dashboard steps above and confirm the order with a signed-in admin.
2. **Goal:** design the repository seam. **Check:** write the interface `DashboardRepository` with the four queries the service needs (clients, projects, invoices, proposals, time entries filtered by client ids) and show how `getOverview` would call it.