# Verification

*Time: about 20 minutes.*

## Run it yourself

```bash
npm ci
npm run prisma:generate      # needs any syntactically valid DATABASE_URL; see the setup note below
npm test                     # 6 files, 15 tests
npm run lint
npm exec tsc -- --noEmit
npm run build
```

| Check | Evidence | Result |
|---|---|---|
| Vitest | [z9_unit_13.log](evidence/z9_unit_13.log) / [.json](evidence/z9_unit_13.json) | `Test Files 6 passed (6)` / `Tests 15 passed (15)`, exit 0 |
| TypeScript | [z9_typecheck_6.json](evidence/z9_typecheck_6.json) | exit 0, no output |
| ESLint | [z9_lint_4.log](evidence/z9_lint_4.log) / [.json](evidence/z9_lint_4.json) | exit 0 |
| Next build | [z9_build_3.log](evidence/z9_build_3.log) / [.json](evidence/z9_build_3.json) | compiled, exit 0 |
| Prisma generate | [z9_prisma_generate_2.log](evidence/z9_prisma_generate_2.log) | client generated |
| Summary | [results.json](evidence/results.json) | `total: 15, passedTests: 15, failed: 0` |

The per-file breakdown is session 3, permissions 4, auth-repository 2, dashboard-overview 4, dashboard-route 1, auth-login-route 1. Count them yourself if you like; the point of putting the number here is that you can check it.

The `tsconfig` entry adding Vitest globals is required, because the tests use global `describe`, `it` and `expect`.

## What the checks establish

The fifteen tests cover: an opaque handle cannot be forged or guessed, an expired handle is rejected and cleaned up, a logged-out handle cannot be replayed, the user is re-resolved on every request (so a role change is visible), a missing user cannot receive a session, the role/capability matrix including an unknown role that fails closed, admin totals over every client, a client's totals restricted to their memberships, the redacted client time summary, and a login response body with no `sessionId` in it.

Read the logs rather than inferring success from a process that merely exited. A run that reports zero tests is a failed command no matter what its exit code says.


## What they do not establish

Treat a build as compilation evidence and the tests as behavior evidence. Neither proves a deployment, and there is no database in the request path at all - the Prisma schema describes a model these routes do not yet use, which is why `prisma:generate` needs only a placeholder URL and never connects to anything.

The honest way to check any claim in this course is to open the log next to the source. If you change executable code, re-run all five commands and replace the numbers here with the ones your terminal printed; if you change only prose, nothing here needs re-running.

## Limits and failure behavior

Failure and restart limits are part of the documented contract. The session map is process-local, so a process restart invalidates every active handle. Two application instances do not share revocation state, and a durable database or shared cache is required for production. Expiry is enforced at lookup time and expired entries are deleted opportunistically. Logout revokes the exact handle from the current cookie; replaying it returns no session. Role changes are visible because lookup resolves the current user instead of freezing a profile inside the token. Demo passwords remain plaintext fixtures by design, so do not copy them into a production authentication system. The dashboard also has a deliberate limit: client time totals are redacted until a reviewed time.read capability contract exists.


Imagine moving sessions from the Map to Redis. Keep the cookie value opaque, store a hash of it with user id and expiry, use an atomic delete for logout, and apply a bounded TTL. Add tests for expired keys, concurrent logout, and an instance reading a token created by another instance. The current code intentionally does not claim those properties. A restart clears the process map, and a second process has a different map. This limitation belongs in architecture documentation and delivery limits. Likewise, replacing plaintext demo passwords with bcrypt belongs in a future auth change; changing it incidentally would make the learning seed harder to run. For dashboard capabilities, a future time.read contract could return project-scoped totals to clients, but that would require an explicit product decision and new tests. Until then, zero is safer and documented. Use these boundaries when reviewing extensions: durable sessions, password hashing, and expanded client reporting are separate changes with separate evidence.

Document future changes as separate work so this exercise remains reproducible on the demo state.

Limits prevent future readers overclaiming behavior.

Exercise: propose a restart-safe session repository and list its new tests without claiming that the current process map provides durability. Explain what would change in a multi-instance deployment and what would remain the same at the route boundary.

Verification exercise: repeat the verification after touching one implementation invariant, observe the relevant regression, then restore the intended behavior and capture a new terminal record. Treat build success as compilation evidence and the focused tests as behavior evidence; neither proves a database deployment.

## Sources

- [Session implementation **before the change**](snapshots/src__lib__auth__session.ts.original) - the original code, kept for diffing. It is *not* what runs today.
- [Dashboard service, current](../src/modules/dashboard/service.ts)
- [Session module, current](../src/lib/auth/session.ts)
- [Project learning docs](../docs/learning/README.md)
