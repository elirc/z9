# File Reading Order

Start here. Each stop has a check to do before moving on. Paths are relative to the repository root.

1. `README.md` — what is shipped versus target. **Check:** name the runtime data source.
2. `docs/learning/next-session-handoff.md` — the recommended next slice. **Check:** say why "clients" was chosen first.
3. `docs/architecture/major-decisions.md` — the reasoning behind the modular monolith. **Check:** name one decision that the demo store temporarily sidesteps.
4. `prisma/schema.prisma` — 27 models, 18 enums. **Check:** find the six history tables.
5. `src/lib/demo/state.ts` — the runtime store (`getDemoState()` at `:442-448`). **Check:** explain why it is attached to `global`.
6. `src/lib/auth/session.ts` — the in-memory session map (`:20-21`) and lifecycle (`:23-100`). **Check:** explain why sessions disappear on restart while demo data is merely reset.
7. `src/lib/auth/permissions.ts` — the role map (`:24-70`). **Check:** list what `CLIENT` can read.
8. `src/lib/api/responses.ts` and `src/lib/api/route-helpers.ts` — error mapping. **Check:** predict the status for an invalid login email (500 today, because `ZodError` is not an `AppError`).
9. `src/modules/dashboard/service.ts` — scoped aggregation (`:8-63`). **Check:** trace how a `CLIENT` user's `clientIds` limit invoices (`:13-18`).
10. `src/app/api/dashboard/overview/route.ts` — the route pattern (`:6-16`).
11. `src/features/dashboard/components/dashboard-overview-panel.tsx` — the consumer.
12. `tests/` — six files; see `docs/architecture/testing-strategy.md`.
</content>
