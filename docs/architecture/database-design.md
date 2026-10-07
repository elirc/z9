# Database Design

## Target production design

- PostgreSQL as the system of record (`prisma.config.ts` reads `DATABASE_URL`, loading `.env` by hand if present).
- Prisma as the schema/type layer.
- Enum-backed workflow states (18 enums, `prisma/schema.prisma:9-144`).
- Separate history tables for auditable transitions: `ClientStatusHistory` (`:253`), `ProposalStatusHistory` (`:320`), `ProjectStatusHistory` (`:377`), `TimeEntryHistory` (`:456`), `InvoiceStatusHistory` (`:518`), `DeliverableHistory` (`:556`).
- Explicit joins where membership matters: `ClientUserAccess` (`:214`), `ProjectMember` (`:365`).
- Operations tables: `AuditLog` (`:621`), `BackgroundJob` (`:634`), `NotificationLog` (`:652`).

## Current repo note

- The database model is ahead of the runtime on purpose; no runtime code calls Prisma.
- `prisma/seed.ts` targets the Prisma schema and is independent of the demo store, so the two seed data sets can drift.
- `prisma.config.ts` points migrations at `prisma/migrations`, which does not exist yet.

## Review notes

- The demo user shape stores `password` and `clientIds` (`src/lib/demo/state.ts:22-29`); the Prisma `User` has `passwordHash` (`schema.prisma:150`) and client access goes through `ClientUserAccess`. Migration must translate both.
- The schema is large relative to the shipped feature set; each table without a write path is untested design.

## Exercises

1. **Goal:** check one history design. **Check:** open `InvoiceStatusHistory` (`schema.prisma:518`) and write the service function that would change an invoice status and insert the history row in one transaction.
2. **Goal:** compare data sets. **Check:** list the clients seeded by `prisma/seed.ts` and by `createInitialState()` in `src/lib/demo/state.ts`; note any differences.