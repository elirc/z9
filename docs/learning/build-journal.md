# Build Journal

## 2026-04-05

- Initialized documentation structure
- Chose modular monolith architecture inside one Next.js application
- Next step: scaffold the app and encode backend boundaries directly into the file structure

## 2026-04-07

- Stabilized the repo into a coherent learning-mode runtime
- Replaced live Prisma usage in the active app path with demo-store-backed auth and dashboard logic
- Kept Prisma schema and seed as the production data-model target
- Added tests and refreshed the docs to match the actual repo state
- Left module pages beyond dashboard as staged placeholders rather than pretending unfinished CRUD is done

## Reconciling the journal with the code in this clone

- "Replaced live Prisma usage in the active app path": confirmed; nothing under `src/` queries Prisma, and `src/lib/db/prisma.ts:7-12` documents why.
- "Added tests": six test files exist (see `docs/architecture/testing-strategy.md`); none covers request validation, which returns 500 on bad input (`src/lib/api/responses.ts:22-29`).
- Not recorded: sessions live in an in-memory map (`src/lib/auth/session.ts:20`), and the login response deliberately omits the session id (`src/modules/auth/service.ts:19-21`).
