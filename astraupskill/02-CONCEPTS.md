# 02 Concepts: capability, identity and scope

*Time: about 40 minutes.*

Concepts in this change are about capability, identity, and scope. A session identifier is a random handle, not a serialized user object. The server map binds that handle to a user id and expiry, then resolves the user afresh for every request. This gives revocation and role changes observable semantics. Authorization is a positive allowlist: known roles receive known permissions, and an unknown role fails closed. Aggregation follows authorization. First derive allowed client ids, then allowed project ids, and only then count invoices, proposals, and time entries. A client id supplied by a browser never widens that set. The client time summary is zero because the role has no time.read capability; the response contract makes redaction explicit. Use the code as the vocabulary for these ideas: AppSession, StoredSession, hasPermission, assertPermission, and getOverview.


For the map, label route boundaries and server-only modules. Note that browser components call API endpoints and do not receive the session token directly. Identify where the current user is resolved and where a client membership becomes an allowed set. This map should remain useful when the demo arrays are replaced by repositories.

The practical output is a one-page dependency map. Include the login page, API client, route handlers, auth service, session module, permission module, dashboard service, demo state, and test suites. For each edge write the data shape crossing it. This makes a code review faster because a reader can locate both the source of a value and the code that consumes it.

Use a typed fixture to make the identity distinction concrete: const cookie = "random-token"; const stored = { userId: "user_client", expiresAt: Date.now()+60000 }; const profile = { id: "user_client", role: Role.CLIENT }. The cookie does not contain the user id, stored is server-only, and profile is resolved from current state. A forged string such as btoa(JSON.stringify({userId:"user_admin"})) has no map entry and returns null. In a production repository the map would be replaced by a database table containing a hashed token, user id, expiry, and revocation metadata; the route boundary and tests could remain almost identical. Capability and membership are separate dimensions: CLIENT has dashboard.read but only sees clientIds assigned to that user. The test suite should therefore include a known client with no records, a user with two memberships, and an unknown role. Each case should assert a concrete response rather than only checking that a loop completed.

A concept is mastered when you can state its invariant and name the test that would fail if it disappeared.

The role matrix should be read beside the response shape.

## The two ideas in code

**A session identifier is a handle, not a payload.** Compare the two implementations. Before (`snapshots/src__lib__auth__session.ts.original:19-32`):

```ts
type DemoSessionPayload = { userId: string };

function encodeSession(payload: DemoSessionPayload) {
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
}

function decodeSession(value: string): DemoSessionPayload | null {
  try {
    return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as DemoSessionPayload;
  } catch {
    return null;
  }
}
```

Base64 is an encoding, not a signature. Anyone can run `Buffer.from(JSON.stringify({userId:"user_admin"})).toString("base64url")` in a console, paste the result into their own cookie, and *be* the admin. The JSON shape is valid, the decode succeeds, and there is nothing to check against - the server kept no record of what it issued.

After (`src/lib/auth/session.ts:22-42`):

```ts
const sessions = new Map<string, StoredSession>();      // server-side, never serialized
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export async function createSession(userId: string) {
  const user = getDemoState().users.find((entry) => entry.id === userId);
  if (!user) throw new UnauthorizedError();
  const sessionId = crypto.randomUUID();                 // opaque, unguessable, meaningless
  sessions.set(sessionId, { userId, expiresAt: Date.now() + SESSION_TTL_MS });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,                                      // JS in the page cannot read it
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return { sessionId, user: { email: user.email, id: user.id, name: user.name, role: user.role } };
}
```

The cookie now carries a random UUID that means nothing on its own. Forging one is guessing a UUID that the server has in its map - and a forged value simply has no entry.

Lookup is where the remaining guarantees come from (`session.ts:59-86`):

```ts
export async function getCurrentSession(): Promise<AppSession | null> {
  const cookieStore = await cookies();
  const rawSession = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawSession) return null;

  const stored = sessions.get(rawSession);
  if (!stored || stored.expiresAt <= Date.now()) {
    sessions.delete(rawSession);                         // expired handles are cleaned up on use
    return null;
  }

  const user = getDemoState().users.find((entry) => entry.id === stored.userId);
  if (!user) return null;
  return { sessionId: rawSession, user: { email: user.email, id: user.id, name: user.name, role: user.role } };
}
```

Note the last step: the user is resolved **fresh on every request** from current state, not frozen into the token. That is what makes a role change or a deletion take effect immediately - the property a self-contained token gives up in exchange for statelessness.

**Authorization sets come before aggregation.** In `src/modules/dashboard/service.ts:14-19`:

```ts
const allowedClientIds = new Set(isBroad
  ? state.clients.map((client) => client.id)
  : (state.users.find((user) => user.id === session.user.id)?.clientIds ?? []));
const allowedProjectIds = new Set(state.projects.filter((p) => allowedClientIds.has(p.clientId)).map((p) => p.id));
const clients  = state.clients.filter((client) => allowedClientIds.has(client.id));
const projects = state.projects.filter((project) => allowedProjectIds.has(project.id));
const invoices = state.invoices.filter((invoice) => allowedClientIds.has(invoice.clientId));
const proposals = state.proposals.filter((proposal) => allowedClientIds.has(proposal.clientId));
```

Read the derivation order: the membership list comes from the **session user looked up in server state**, never from a request parameter; project ids are derived from client ids; and only then is anything filtered, counted or summed. Filtering after summing is too late - the number has already been computed over rows the caller may not see, and even a discarded total can leak through a count or an average.

Exercise (see chapter 05): explain why a base64 payload is forgeable even when its JSON shape is valid, and explain why filtering after summing is too late.
