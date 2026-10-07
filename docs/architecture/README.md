# Architecture Docs

This folder documents both:

- the **intended production architecture** (Prisma + PostgreSQL, `prisma/schema.prisma`, 667 lines, 27 models, 18 enums), and
- the **current learning-mode implementation** (an in-memory demo store, `src/lib/demo/state.ts`).

Line numbers below refer to this clone.

## Current repo reality

- Three API routes exist: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/dashboard/overview` (`src/app/api/**/route.ts`).
- Eight protected pages live under `src/app/(app)`; seven of them render `PlaceholderScreen` (`src/features/shared/placeholder-screen.tsx:8-20`). Only the dashboard (`src/app/(app)/page.tsx:3-5`) shows data.
- The protected layout redirects to `/login` when there is no session (`src/app/(app)/layout.tsx:11-15`).
- All runtime data comes from `getDemoState()` (`src/lib/demo/state.ts:442-448`), a single object cached on `global`. Nothing at runtime queries Prisma; `src/lib/db/prisma.ts:7-12` says so in a comment.

## How to use these docs

- `data-flow.md` traces the three live requests.
- `auth-permissions.md` covers the session store and the role map.
- `domain-model.md` and `database-design.md` describe the Prisma target and how far the demo store is from it.
- `testing-strategy.md` lists the six test files and what they cannot see.
- `future-risks.md` lists confirmed gaps.

## Confirmed findings to read about first

- Invalid login payloads return **500**, not 400: `errorResponse` only recognizes `AppError` (`src/lib/api/responses.ts:9-30`), and `parseJsonBody` lets `ZodError` escape (`src/lib/api/route-helpers.ts:10`).
- Sessions live in a module-level `Map` (`src/lib/auth/session.ts:20`). They vanish on every server restart, are not shared between server processes, and (unlike the demo store, which is pinned to `global`) are reset whenever Next.js reloads that module in development.
- Passwords are compared in plain text against the demo store (`src/modules/auth/service.ts:13`); the Prisma `User` model expects a `passwordHash` (`prisma/schema.prisma:150`).

## Exercise

**Goal:** separate target from runtime. **Check:** for each Prisma model, mark whether any file under `src/` reads or writes it through Prisma at runtime. Expect zero; then list which models have a demo-store equivalent in `src/lib/demo/state.ts`.