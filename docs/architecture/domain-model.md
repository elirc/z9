# Domain Model

Implemented domain modeling lives in `prisma/schema.prisma` (27 models). The runtime uses simplified equivalents in `src/lib/demo/state.ts` (types at the top of the file, initial data from `createInitialState()`).

Core domains (schema line where each group starts):

- Identity and access: `User` (`:146`), `Session` (`:169`), `ClientUserAccess` (`:214`)
- CRM/client ops: `Client` (`:182`), `ClientContact` (`:226`), `ClientNote` (`:241`), `ClientStatusHistory` (`:253`)
- Proposals: `Proposal` (`:266`), `ProposalRevision` (`:302`), `ProposalStatusHistory` (`:320`)
- Project delivery: `Project` (`:333`), `ProjectMember` (`:365`), `ProjectStatusHistory` (`:377`), `Milestone` (`:390`), `Task` (`:407`)
- Time tracking: `TimeEntry` (`:429`), `TimeEntryHistory` (`:456`)
- Billing: `Invoice` (`:469`), `InvoiceLineItem` (`:504`), `InvoiceStatusHistory` (`:518`)
- Deliverables: `Deliverable` (`:531`), `DeliverableHistory` (`:556`)
- Communications: `Communication` (`:569`)
- Files: `FileAsset` (`:596`)
- Async workflows: `BackgroundJob` (`:634`), `NotificationLog` (`:652`)
- Cross-cutting audit: `AuditLog` (`:621`)

## What the runtime actually uses

`dashboardService.getOverview` reads `clients`, `projects`, `invoices`, `proposals`, `timeEntries` and `users` from the demo store (`src/modules/dashboard/service.ts:9-41`) and uses the enums `ClientStatus`, `ProjectStatus`, `InvoiceStatus`, `ProposalStatus` from `@prisma/client` (`:1`). The Prisma client package is therefore still a runtime dependency for its enums even though no query runs.

Senior-engineer takeaway: the schema leads the product. The risk is that it is never exercised; until a module writes to it, the history tables, constraints and indexes are unverified.

## Exercise

**Goal:** pick the first real slice. **Check:** for `Client`, list the fields the demo store already holds and the fields the schema requires that the demo store lacks; that list is the migration checklist for the "clients" slice in `docs/learning/next-session-handoff.md`.