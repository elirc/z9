# Freelancer operations portal: sessions and scoped aggregation

This course follows one change through a Next.js App Router portal: replacing a forgeable base64 identity cookie with an opaque server-side session, and making a dashboard's aggregates obey the caller's client memberships instead of being filtered after the fact.

Two lessons, both of which a junior meets in the first year:

1. **A session identifier should mean nothing.** If a cookie carries an encoded user id, anyone can write their own. If it carries a random handle the server remembers, forging one means guessing a UUID that exists in the server's map — and revoking or expiring it becomes possible, because there is something to revoke.
2. **Derive the authorization set before you aggregate.** Counting, summing or averaging first and filtering afterwards has already read rows the caller may not see. The permitted client ids must come from the session user in server state, never from a request parameter.

## Prerequisites

TypeScript and `async`/`await`; enough React to read a page component. No prior Next.js, Prisma or auth knowledge is assumed. If you have never thought about cookies as credentials, read chapter 02 twice.

## Reading order and time

| Chapter | What you get | Time |
|---|---|---|
| [01 codebase map](01-CODEBASE-MAP.md) | which file owns identity, authorization and aggregation | 30 min |
| [02 concepts](02-CONCEPTS.md) | handles vs payloads, capability vs membership, with the before/after code | 40 min |
| [03 worked change](03-WORKED-CHANGE.md) | the three slices of the change and why each one is where it is | 45 min |
| [04 testing and debugging](04-TESTING-AND-DEBUGGING.md) | how the six suites are built, and the test-only exports argument | 45 min |
| [05 practice](05-PRACTICE.md) | eight numbered exercises — predictions first | 2 hours |
| [06 solutions and review](06-SOLUTIONS-AND-REVIEW.md) | answers by exercise number, plus five review questions | 40 min |
| [07 trace lab](07-TRACE-LAB.md) | one request end to end, with the seeded arithmetic as a table | 40 min |
| [VERIFICATION](VERIFICATION.md) | commands, the 15-test breakdown, evidence, and the honest limits | 20 min |

Roughly two sittings of three hours, plus whatever you give the practice chapter.

## Setup

Node 22.16 or newer. There is **no database**: the routes read `src/lib/demo/state.ts`, a seeded in-memory object. Prisma is present because the schema describes the model this portal would eventually persist to, and the code imports its generated enums (`Role`), which is why the client still has to be generated.

```bash
npm ci

# prisma generate only reads the schema, but it insists on a syntactically valid URL.
# Any placeholder works; it is never connected to.
DATABASE_URL="postgresql://user:pass@localhost:5432/placeholder" npm run prisma:generate
#   PowerShell:  $env:DATABASE_URL="postgresql://user:pass@localhost:5432/placeholder"; npm run prisma:generate

npm test        # 6 files, 15 tests
npm run dev     # http://localhost:3000
```

Sign in with a seeded demo user from `src/lib/demo/state.ts`. Use the **admin** to see every client, and `user_client` (Morgan Vale, role `CLIENT`, member of `client_northstar` only) to see the scoped view the course keeps referring to. Demo passwords are plaintext fixtures on purpose so the seed stays readable — never copy that pattern anywhere real.

Do not run `prisma:migrate` or `prisma:seed` against a database you care about; nothing in this course needs either.

## Glossary

- **Session handle** — the opaque random value in the `portal_session` cookie. It identifies a server-side record; by itself it says nothing.
- **`StoredSession`** — what the server keeps for a handle: `{ userId, expiresAt }`. Never serialized to a client.
- **`AppSession`** — what application code receives: the handle plus the user profile resolved fresh from current state.
- **HttpOnly / SameSite=Lax / Secure** — cookie flags: not readable by page JavaScript; not sent on cross-site navigations that could be forged; HTTPS only in production.
- **TTL / expiry** — how long a session stays valid (8 hours here), checked on every lookup rather than by a background job.
- **Revocation** — invalidating a session before it expires. Possible only because the server holds the record; a self-contained token cannot be taken back.
- **Capability / permission** — a named thing a role may do (`dashboard.read`, `time.read`). Roles map to capability lists; `assertPermission` throws when one is missing.
- **Fail closed** — an unrecognized role gets nothing, rather than defaulting to some baseline.
- **Membership** — which clients a particular user belongs to (`clientIds`). Distinct from role: two users with the same role can see different data.
- **Authorization set** — `allowedClientIds` / `allowedProjectIds`, derived from the session user before anything is filtered or summed.
- **Redaction** — deliberately returning zeros for the client time summary because `CLIENT` has no `time.read` capability. The zeros are a decision, not missing data.
- **Response contract** — the exact shape returned to the browser. `sessionId` is excluded from the login response because it is a working credential.
- **Process-local** — the session map lives in one Node process's memory. A restart or a second instance means no shared sessions; this is stated as a limit, not hidden.

## Snapshots and evidence

`snapshots/` holds byte-exact copies of the seven files as they were before the change — use them to diff rather than trusting prose, and note that they are the **original** code, not the current implementation. `evidence/` holds the actual command records and logs behind every number in [VERIFICATION.md](VERIFICATION.md), so you can check a claim without leaving this folder.

When you diff a snapshot against the current file, use `diff --strip-trailing-cr -w` (or `git diff -w`) so line-ending churn does not hide a small change.
