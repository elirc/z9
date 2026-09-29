# 01 Codebase map

*Time: about 30 minutes. Open the files named here as you read.*

Orientation maps the portal from login route through cookie storage, policy checks, dashboard service, and redacted client response. Follow imports in that order and mark each trust boundary. The source is a learning-mode Next application backed by a process-local demo state. Its Prisma schema describes the eventual durable model, while these routes deliberately consume demo arrays. This distinction matters during review: a passing test proves the service contract and filtering logic, not database persistence. Compare the original snapshots with current files byte for byte before discussing the repair. Then run the focused Vitest command from the project root. Record which file owns identity, which file owns authorization, and which file owns aggregation. A useful map has concrete edges: login calls the auth service; the service verifies a demo user and creates a token; the route serializes profile data; the dashboard route obtains the current actor and checks dashboard.read; the service derives client and project sets from server state. Keep passwords in seed fixtures only.


Use the navigation links as a reading sequence. Start with the implementation snapshot, then open the current service, then the focused harness. Keep a scratch table of inputs, trust decisions, and outputs. This table is useful when a later refactor changes the response shape or role matrix. The goal is to make the reasoning inspectable by another engineer who did not write the patch.

For a first pass, open src/app/api/auth/login/route.ts and src/modules/auth/service.ts together. The route owns JSON parsing and error conversion; the service owns credential lookup and session creation. The service now returns an object shaped as { user }, while createSession internally returns { sessionId, user } for cookie-bound callers. That split is deliberate. A browser component only needs the profile and never receives the handle. Place a temporary console-free breakpoint or assertion after authService.login and inspect the object keys. Then open src/app/api/dashboard/overview/route.ts and observe that requireSession and assertPermission run before dashboardService.getOverview. The service receives the actor as an argument, so it cannot be tricked by a clientId query parameter. Finish by reading tests/integration/auth-login-route.test.ts, which builds a Request with JSON and calls POST directly. This is the smallest complete path from browser input to protected aggregate.

As you read, keep the map beside the terminal and update it only when an import or response contract changes.

Use the source links as anchors for every note.

## Where things live

| Layer | File | Owns |
|---|---|---|
| Login route | `src/app/api/auth/login/route.ts` | JSON parsing, error conversion, the response contract |
| Auth service | `src/modules/auth/service.ts` | credential lookup; returns `{ user }` only |
| Session | `src/lib/auth/session.ts` | the cookie, the server-side session map, expiry, logout |
| Permissions | `src/lib/auth/permissions.ts` | role to capability matrix, `hasPermission` / `assertPermission` |
| Dashboard route | `src/app/api/dashboard/overview/route.ts` | `requireSession` then `assertPermission` then the service call |
| Dashboard service | `src/modules/dashboard/service.ts` | membership scoping and every aggregate |
| Demo state | `src/lib/demo/state.ts` | the seeded users, clients, projects, invoices, proposals, time entries |
| Tests | `tests/unit/*`, `tests/integration/*` | 15 tests across six files |

Exercise (also listed in chapter 05): draw this call graph and annotate every value that came from a cookie, a request body, or trusted state.

## Sources

- [Session implementation **before the change**](snapshots/src__lib__auth__session.ts.original) - the original code, kept for diffing. It is *not* what runs today.
- [Dashboard service, current](../src/modules/dashboard/service.ts)
- [Session module, current](../src/lib/auth/session.ts)
- [Project learning docs](../docs/learning/README.md)
