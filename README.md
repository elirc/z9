# Freelancer Operations Portal

Production-style learning project for backend-heavy product engineering with:

- Next.js App Router
- React + TypeScript
- Tailwind
- React Query
- Prisma schema targeting PostgreSQL
- Zod-style boundary thinking and explicit RBAC

## Current State

This repo is intentionally in a **learning-mode runtime**:

- The shipped app runtime uses the in-memory demo store in `src/lib/demo/state.ts`
- The production database target is modeled in `prisma/schema.prisma`
- The Prisma singleton is left in place as the future integration point for a real PostgreSQL runtime

Why:

- the codebase stays usable offline
- the architecture remains reviewable
- the domain model, docs, and build all continue to teach production patterns

## Shipped Today

- Protected app shell and login screen
- Explicit session handling and RBAC
- Dashboard API and dashboard screen
- Demo operational data for clients, proposals, projects, invoices, time, deliverables, and communications
- Prisma domain schema and seed script as the production target
- Initial unit/integration-style tests
- Architecture, learning, and AI workflow docs

## Not Finished Yet

- CRUD pages and REST routes for each domain module beyond dashboard/auth
- Real Prisma-backed repository implementations
- Upload route, job runner, and notification processing
- Stronger table/detail workflows for the internal ops views

## Key Paths

- `src/app/(app)` protected pages
- `src/app/api` route handlers
- `src/lib/auth` auth/session/permissions
- `src/lib/demo/state.ts` current runtime data source
- `src/modules` backend service layer
- `prisma/schema.prisma` production data model
- `docs/learning/next-session-handoff.md` fastest continuation notes

## Commands

```bash
npm run lint
npm run build
npm test
```

Demo logins (from `src/lib/demo/state.ts:164-184`, all with password `Password123!`): `admin@opsportal.dev` (ADMIN), `ops@opsportal.dev` (TEAM_MEMBER), `client@northstar.dev` (CLIENT).

## Known Issues Worth Studying

- Invalid request bodies return 500 instead of 400: `errorResponse` handles only `AppError` (`src/lib/api/responses.ts:9-30`), and `parseJsonBody` lets Zod errors escape (`src/lib/api/route-helpers.ts:10`).
- Sessions are stored in a module-level `Map` (`src/lib/auth/session.ts:20`), so a server restart signs everyone out and multiple server processes would not share sessions.
- Demo passwords are compared in plain text (`src/modules/auth/service.ts:13`); the Prisma `User` model expects a hash (`prisma/schema.prisma:150`).

Production database work later:

1. add the Prisma PostgreSQL adapter packages
2. wire the adapter in `src/lib/db/prisma.ts`
3. migrate service modules from demo-store access to repository-backed Prisma access
