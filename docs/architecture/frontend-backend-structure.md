# Frontend / Backend Structure

Current structure:

- `src/app/*`: layouts, pages, route handlers. Protected pages under `src/app/(app)` share `layout.tsx` (`:6-18`), which redirects anonymous users.
- `src/components/*`: app shell (`layout/app-shell.tsx`, `layout/sidebar.tsx`, `layout/nav-config.ts`) and UI primitives (`ui/*`).
- `src/features/*`: page-facing client components (`dashboard/components/dashboard-overview-panel.tsx`, `shared/placeholder-screen.tsx`, `shared/api-client.ts`, `shared/providers.tsx`).
- `src/modules/*`: backend services (`auth/service.ts`, `auth/repository.ts`, `dashboard/service.ts`).
- `src/lib/auth/*`: session store and permission map.
- `src/lib/api/*`: `AppError` classes, response helpers, `parseJsonBody`.
- `src/lib/demo/state.ts`: current runtime data source.
- `src/lib/db/prisma.ts`: future production database integration point.
- `prisma/*`: production schema and seed.

Rule of thumb:

- Components render data and handle interaction.
- Route handlers own HTTP concerns (`src/app/api/dashboard/overview/route.ts:6-16` is the pattern).
- Services own business meaning.
- Repository files are mostly future work: only `src/modules/auth/repository.ts` exists.

## Exercise

**Goal:** confirm the boundary. **Check:** grep `src/features` and `src/components` for imports of `@/lib/demo/state`; there should be none, meaning UI never touches the store directly.