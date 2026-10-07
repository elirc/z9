# Future Risks

Top current risks (each confirmed in this clone):

- The demo store could become permanent runtime infrastructure; it is mutable shared state on `global` (`src/lib/demo/state.ts:438-448`).
- Only one repository exists (`src/modules/auth/repository.ts`); the dashboard service reads the store directly (`src/modules/dashboard/service.ts:9`), which tempts future modules to do the same.
- Record-level scoping exists only inside the dashboard service (`src/modules/dashboard/service.ts:13-19`); there is no shared helper yet.
- Seven of eight protected pages are placeholders.
- Prisma production wiring is not complete (`src/lib/db/prisma.ts:7-12`), and no migrations exist.
- Sessions are process-local (`src/lib/auth/session.ts:20`).
- Validation errors surface as 500 (`src/lib/api/responses.ts:9-30`).

What to watch next:

- do not mix demo-store mutation logic into React components
- keep the Prisma migration slice-by-slice, not big-bang
- add transition helpers before invoice/proposal logic sprawls
- add a shared `allowedClientIdsFor(session)` helper before the first CRUD route

## Exercise

**Goal:** prioritize. **Check:** rank the risks above by "cost if left until after three CRUD modules exist" and write one sentence per risk justifying its rank.