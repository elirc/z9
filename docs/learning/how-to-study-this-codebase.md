# How To Study This Codebase

Recommended reading pass (paths relative to the repository root):

1. `README.md`
2. `docs/architecture/major-decisions.md`
3. `prisma/schema.prisma`
4. `src/lib/auth/session.ts`
5. `src/lib/auth/permissions.ts`
6. `src/lib/demo/state.ts`
7. `src/modules/dashboard/service.ts`
8. `src/app/api/dashboard/overview/route.ts`
9. `tests/`

What juniors often do wrong:

- focus on pages before data flow
- ignore auth and permissions
- treat schema work as “later”

What stronger engineers do:

- trace one request completely
- compare current implementation vs target architecture
- ask where the code would be painful to extend in six months

## A guided trace to do on day one

1. Start the dev server and sign in as `admin@opsportal.dev` with `Password123!` (`src/lib/demo/state.ts:164-168`).
2. Open the dashboard and watch the `GET /api/dashboard/overview` request in devtools.
3. Follow it through `src/app/api/dashboard/overview/route.ts:8-11` → `src/lib/auth/session.ts:92-100` → `src/lib/auth/permissions.ts:80-84` → `src/modules/dashboard/service.ts:8-63`.
4. Sign out, sign in as `client@northstar.dev`, and compare: time totals are zero (`service.ts:33`) and counts shrink to the one linked client (`state.ts:179`).

**Check:** write the two JSON responses side by side and annotate each difference with the service line that causes it.
</content>
