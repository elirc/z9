# 03 Worked change: opaque sessions and scoped aggregation

*Time: about 45 minutes.*

The worked change has two slices. Session creation checks that the requested user exists, generates crypto.randomUUID, and stores only userId plus expiresAt. The cookie receives the opaque value with HttpOnly, SameSite=Lax, and production Secure settings. Lookup rejects missing, unknown, and expired handles, then resolves the current demo user. Logout deletes the map entry before expiring the cookie. The auth service intentionally returns only a user profile, keeping the token out of the login JSON response; the browser sends the cookie automatically. The dashboard slice passes the trusted AppSession from route to service. Broad operational roles receive all clients, while CLIENT receives ids from its server-side membership list. Related collections are filtered through those ids, and time totals are returned only for broad roles. Read the implementation beside its original snapshot, then inspect the route regression proving sessionId is absent from JSON.


A good concept check names the attacker and the authority. The attacker controls cookies and JSON; the authority controls sessions, roles, and memberships. Keep these categories separate in code and in review notes. When the categories blur, an apparently convenient aggregate can become a cross-client disclosure.

A capability is a decision about what a role may learn, not merely a menu item. The dashboard response is therefore part of the security boundary. Any future field needs a permission decision and a membership decision before it is added. Keep those decisions close to the service contract and test them with both owned and foreign records.

Place the worked session code in src/lib/auth/session.ts and keep the cookie mock at the top of tests/unit/session.test.ts before importing the module under test. Vitest hoists vi.mock, so the mock factory must not depend on a later initialized variable; this fixture uses a module-level Map and returns an async cookies function. createSession first reads getDemoState and throws UnauthorizedError for a missing id. It then calls crypto.randomUUID, stores the binding, and sets the cookie. getCurrentSession reads only the opaque cookie value, checks expiry, deletes stale entries, and resolves the user. The public login route is tested separately because its security property is response serialization. If you extend the fixture, add a fresh test for each behavior and reset both cookie values and sessions in beforeEach. Do not export the session Map to application callers. Test placement matters because a unit test that reimplements the map would prove nothing about the consumed module.

The route and service examples are intentionally short enough to paste into a review comment with file context.

Keep private and public values visibly separate.

## The third slice: keep the handle out of the response

`createSession` returns `{ sessionId, user }` because the cookie-setting caller needs the handle. The login route must not pass that straight through - a `sessionId` in a JSON body ends up in browser history, in logs, and in reach of any analytics script on the page, and it is a working credential. The auth service therefore narrows the object to `{ user }`:

```ts
// what createSession returns, src/lib/auth/session.ts:35-44
return {
  sessionId,                       // needed by the caller that set the cookie
  user: { email: user.email, id: user.id, name: user.name, role: user.role },
};

// what the login response carries: the profile only. The browser already has the
// cookie; it never needs, and must never see, the handle.
```

`tests/integration/auth-login-route.test.ts` executes the real `POST` handler and asserts the serialized body contains no `sessionId`. Testing the *serialized* body matters: a property can be present on the object and only appear to be absent because a component does not render it.

This is the same discipline as omitting a salary band from a DTO: **the response shape is part of the security boundary.** If a value must not reach the client, remove it where the response is built, not where it is displayed.

Exercise (see chapter 05): write a before request and after request example, naming the attacker-controlled values and the server-derived values.
