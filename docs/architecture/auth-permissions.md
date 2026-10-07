# Auth And Permissions

## Session (learning-mode implementation)

- Login: `POST /api/auth/login` (`src/app/api/auth/login/route.ts:12-20`) parses `{ email, password }` (`:7-10`: valid email, password at least 8 characters) with `parseJsonBody` (`src/lib/api/route-helpers.ts:5-11`) and calls `authService.login` (`src/modules/auth/service.ts:6-22`).
- `login` finds the user by case-insensitive email in the demo store (`src/modules/auth/repository.ts:4-8`) and compares `user.password !== password` in plain text (`service.ts:13`). Both failure paths return the same 401 message (`:9-15`).
- `createSession(userId)` (`src/lib/auth/session.ts:23-45`) creates a random UUID session id, stores `{ userId, expiresAt: now + 8h }` in an in-memory `Map` (`:20-21`, `:27`), and sets the `portal_session` cookie: `httpOnly`, `sameSite: "lax"`, `secure` in production, **no** `maxAge`, so the browser keeps it until the browser session ends while the server forgets it after 8 hours or a restart.
- The login response returns only the user profile, never the session id (`service.ts:19-21`), which `tests/integration/auth-login-route.test.ts:23-35` asserts.
- `getCurrentSession()` (`session.ts:61-90`) looks the cookie up in the map, deletes and rejects expired entries (`:69-73`), and re-reads the user from the demo store (`:75-79`), so role changes in the store apply immediately.
- Logout (`src/app/api/auth/logout/route.ts:4-11` → `session.ts:47-59`) deletes the map entry and expires the cookie: real server-side revocation.

## Roles and permissions

`rolePermissions` (`src/lib/auth/permissions.ts:24-70`), 17 permission strings (`:5-22`):

| Role | Grants |
|---|---|
| `ADMIN` (`:25-43`) | all 17 |
| `TEAM_MEMBER` (`:53-69`) | everything except `invoices.write` and `jobs.read` |
| `CLIENT` (`:44-52`) | `dashboard.read` plus six `*.read` permissions (no `time.read`) |

`hasPermission` (`:72-78`) uses `Object.prototype.hasOwnProperty` so an unexpected role string such as `__proto__` fails closed (asserted in `tests/unit/permissions.test.ts:19-23`). `assertPermission` (`:80-84`) throws `ForbiddenError` (403).

Only one permission is checked anywhere at runtime: `dashboard.read` in `src/app/api/dashboard/overview/route.ts:9`. The other 16 exist for the placeholder modules.

## Record-level scoping (already present for the dashboard)

`dashboardService.getOverview` (`src/modules/dashboard/service.ts:8-63`) scopes `CLIENT` users to the `clientIds` on their demo user (`:13-14`); admins and team members see all clients. Projects, invoices and proposals are filtered through those client ids (`:15-19`), and time totals are zeroed for clients (`:33`). The service also re-checks the role against an allowlist (`:10-12`), duplicating the route's permission check.

## Senior-review findings

1. **Validation errors become 500s.** `ZodError` from `schema.parse` (`route-helpers.ts:10`) is not an `AppError`, so `errorResponse` returns the generic 500 (`src/lib/api/responses.ts:22-29`). A malformed email at login should be a 400.
2. **Process-local sessions.** The session `Map` (`session.ts:20`) cannot survive restarts or scale past one process; in development, editing `session.ts` (or anything that causes it to re-evaluate) logs everyone out, while the demo store survives because it is pinned to `global` (`src/lib/demo/state.ts:438-448`).
3. **Plain-text passwords** in the demo store (`state.ts:167`, `:175`, `:183`) and a non-constant-time comparison. Acceptable for a demo, but the migration to Prisma must switch to the `passwordHash` column with bcrypt or argon2.
4. **No login throttling** on `POST /api/auth/login`.

## Next improvement

Extend the dashboard's client scoping into a shared helper (`allowedClientIdsFor(session)`) before the first CRUD module lands, so every list and detail route applies the same rule.

## Exercises

1. **Goal:** see the 500. **Check:** `POST /api/auth/login` with `{"email":"nope","password":"Password123!"}`; expect 500 today. Catch `ZodError` in `errorResponse` and return 400 with `error.details`; repeat and expect 400.
2. **Goal:** see sessions vanish. **Check:** sign in, restart `npm run dev`, refresh a protected page; you are redirected to `/login` (`src/app/(app)/layout.tsx:13-15`).
3. **Goal:** confirm client scoping. **Check:** sign in as `client@northstar.dev` and call `GET /api/dashboard/overview`; `timeSummary` is all zeros and counts reflect only `client_northstar` (`state.ts:179`).