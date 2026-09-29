# 04 Testing and debugging

*Time: about 45 minutes.*

Testing and debugging should target boundaries rather than implementation trivia. The session suite mocks next/headers while using the real createSession, getCurrentSession, clearSession, and expiry controls. It proves forged values fail, expiry fails, logout replay fails, user re-resolution works, and missing users cannot receive sessions. The dashboard suite uses the real service and seeded state, proving admin totals, client ownership totals, redacted time, and unknown-role denial. The login route suite invokes POST with a real Request and checks the response body. When a test fails, read the first failing assertion and inspect the corresponding state fixture before changing code. A missing Prisma generated client is a setup issue; run prisma:generate with a local DATABASE_URL override, never seed or connect to private data for this exercise. Typecheck includes Vitest globals through tsconfig.


Extend the exercise by comparing the internal session object with the public login payload and state the security reason for each omitted field.

When implementing, preserve the public response contract while changing the private authentication mechanism. The route should set the cookie through the framework boundary and return only data the UI needs. A small route test catches accidental token exposure earlier than a browser walkthrough.

The patch is intentionally small enough to review as two commits: session boundary first, aggregate scoping second. In a real repository, keep the route regression with the auth change and the membership regression with the dashboard change. This separation helps identify which invariant broke when a later edit fails.

When debugging a failing route test, inspect the response status and JSON separately. A malformed body should become a 400 AppError response; a wrong password should become 401; a valid password should produce a profile object and a Set-Cookie header from createSession. The login route regression in this project mocks authService only to isolate serialization, but still executes the real POST handler, parseJsonBody, successResponse, and NextResponse. The session suite exercises the real auth boundary with a cookie mock. The dashboard suite exercises the real service with actual seeded demo arrays. These are different evidence scopes and should be reported separately. Run `npm.cmd test -- --run tests/integration/auth-login-route.test.ts` for the route, then the full command for cross-layer confidence. If a test unexpectedly passes with zero records, add a positive owned invoice or project assertion. Clear mock history and reset implementations between independent cases.

Repeat one failure at a time so the log identifies the exact boundary that rejected the input.

Capture status, output, and evidence for each run.

## The suite, file by file

Fifteen tests across six files:

| File | Tests | What it pins |
|---|---|---|
| `tests/unit/session.test.ts` | 3 | forged handle, expiry, logout replay, fresh user resolution |
| `tests/unit/permissions.test.ts` | 4 | the role/capability matrix, unknown role fails closed |
| `tests/unit/auth-repository.test.ts` | 2 | credential lookup |
| `tests/integration/dashboard-overview.test.ts` | 4 | admin totals, client ownership, redacted time, unknown-role denial |
| `tests/integration/dashboard-route.test.ts` | 1 | the route runs `requireSession` and `assertPermission` first |
| `tests/integration/auth-login-route.test.ts` | 1 | the login response body carries no `sessionId` |

## A note on the test-only exports

`src/lib/auth/session.ts` ends with two exported functions that exist only for tests:

```ts
/** Test-only controls keep expiry and revocation deterministic without exposing the store. */
export function __resetSessionsForTests() {
  sessions.clear();
}

export function __expireSessionForTests(sessionId: string) {
  const stored = sessions.get(sessionId);
  if (stored) sessions.set(sessionId, { ...stored, expiresAt: Date.now() - 1 });
}
```

They are a deliberate trade and worth arguing about. In their favour: the alternative is faking the clock or waiting eight hours, and they do not expose the `Map` itself, so no caller can enumerate or forge a session. Against: they are exported from a security-critical module, so any application code - or any dependency that can import it - can expire an arbitrary session by id, and the `__` prefix is a convention, not a compiler-enforced boundary.

If you were hardening this, the options in increasing order of cost are: move them to a `session.testing.ts` entry point that production code never imports; guard them with `if (process.env.NODE_ENV === "production") throw`; or inject a clock and a store into the module so tests configure behavior instead of mutating it. The last one is the right answer in a real system, and also the most invasive. Whichever you pick, the rule to carry away is that **a testing seam in a security module needs the same review as the security code**.

Exercise (see chapter 05): run each check separately, capture the terminal record, and classify failures as startup, contract, authorization, or presentation.
