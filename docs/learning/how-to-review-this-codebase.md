# How To Review This Codebase

Review order:

1. Confirm the docs say whether a path is production-target or learning-mode.
2. Confirm auth and permission logic is server-side.
3. Confirm route handlers stay thin.
4. Confirm service files hold the operational meaning.
5. Confirm the current demo runtime does not erase the future repository seam.
6. Confirm tests protect at least one risky boundary.

Strong reviewer questions:

- where would Prisma repositories plug in next
- what invariants are still implicit
- what business transitions still need dedicated helpers

## The checklist applied to the current code

1. Docs vs code: the docs mark learning mode honestly, and `src/lib/db/prisma.ts:7-12` says the same in code.
2. Server-side auth: yes for the dashboard API (`src/app/api/dashboard/overview/route.ts:8-9`) and for protected pages (`src/app/(app)/layout.tsx:11-15`).
3. Thin routes: yes; each of the three route files is under 20 lines.
4. Services: the dashboard service owns scoping and aggregation (`src/modules/dashboard/service.ts:8-63`).
5. Repository seam: only auth has one (`src/modules/auth/repository.ts`); the dashboard reads the store directly (`service.ts:9`). Flag it.
6. Tests: session and scoping are well covered; error mapping is not (an invalid login body returns 500 through `src/lib/api/responses.ts:22-29`).

## Exercise

**Goal:** write a review comment. **Check:** draft a PR comment on `src/lib/api/responses.ts` proposing `ZodError` handling, including the failing request, the expected status (400), and the name of the test you would add.
</content>
