# 06 Solutions and review

*Time: about 40 minutes. Compare with your own answers first.*

Solutions and review focus on evidence. The correct session solution keeps only a random handle in the cookie and keeps the user id in process memory; it does not parse identity from cookie JSON. The correct dashboard solution computes authorization sets before calling filter, reduce, or count. The correct client contract returns zero time minutes, making the capability decision visible to callers. Review the tests for positive assertions: admin paid revenue is nonzero, client owned project count is nonzero, and the route response contains a real profile. Check that mocks intercept next/headers at the module the application imports. Check that login does not accidentally return the internal sessionId. Check that snapshots are exact original bytes and that course links resolve inside the delivered project.


Include a second client with no memberships and verify that every aggregate remains empty.

Make the practice deterministic by using seeded identifiers and independent assertions. Avoid an every assertion over an empty collection because it can pass while the feature is broken. Record the exact command and terminal evidence.

Try the exercise with clientIds set to an empty array and with a made-up role string. The expected result is a permitted empty client view for the known CLIENT role and a forbidden error for the unknown role. These cases distinguish empty data from denied access.

A strong solution review asks five questions. Does a token reveal identity if copied from the cookie? It should be an unguessable handle only. Can logout replay the same handle? It should fail because the server map entry is deleted. Can a role change be observed? It should, because the user is looked up on every request. Can a client choose another tenant by sending a query parameter? It should not, because allowedClientIds comes from the trusted session user and demo state. Can a foreign invoice affect totals through a related project? It should not, because invoices are filtered by client membership directly. Compare the code with these questions line by line. The route passes the whole trusted session, while the service derives sets and performs reductions. The login response exposes profile fields required by the UI but no bearer material. Record any deviation as a concrete finding with file and assertion names. A useful solution includes both the implementation patch and a regression that would fail against the original behavior.

Treat every review claim as a hypothesis until a named assertion or log supports it.

A review finding needs a reproducible trigger.

## Answers by exercise number

1. **Call graph.** Three untrusted sources: the `portal_session` cookie value, the login request body, and any query parameter on the dashboard route. Everything else - role, memberships, client ids, project ids - is derived server-side from `getDemoState()` after the session resolves.
2. **The forgery.** Base64 is reversible by anyone, so `{"userId":"user_admin"}` encodes to a valid cookie that decodes cleanly; nothing binds it to something the server issued. The random handle is different only because the server *remembers* which handles it created. Filtering after summing is too late because the aggregate has already read rows the caller may not see, and totals, counts and averages all leak their inputs.
3. **Request pair.** Old: attacker controls the cookie *and*, through it, the effective user id. New: attacker controls the cookie string only; the user id is server state reached through the map.
4. **Empty membership vs unknown role.** Empty membership is **authorized and empty** - 200, zero clients, zero projects, zero money, a zero time summary. Unknown role is **denied** - `assertPermission` throws before any aggregation. Conflating the two is the classic bug: an unknown role that silently produces an empty dashboard looks fine until the day it does not.
5. **Ownership fixture.** Only the owned invoice and project contribute; the foreign paid invoice leaves `paidInCents` at zero for the client because invoices are filtered by client membership directly, not through a related project.
6. **Classification.** Startup: missing generated client, missing dependency. Contract: a type or shape mismatch. Authorization: a 403 where 200 was expected, or a foreign record in a total. Presentation: a formatting or label difference. Each has a different fix, and mislabelling one costs an afternoon.
7. **Review findings.** See the five review questions below.
8. **Durable sessions.** See the Redis sketch in chapter 07.

## The five review questions, with answers

```text
1. Does a token reveal identity if copied from the cookie?
   No - crypto.randomUUID() is an unguessable handle with no payload.
2. Can logout replay the same handle?
   No - clearSession() does sessions.delete(sessionId) BEFORE expiring the cookie.
3. Can a role change be observed?
   Yes - getCurrentSession() re-reads the user from demo state on every request.
4. Can a client choose another tenant with a query parameter?
   No - allowedClientIds comes from session.user.id looked up in server state.
5. Can a foreign invoice affect totals through a related project?
   No - invoices are filtered by client membership directly, not via project.
```

Each answer names a line you can open. An answer you cannot point at is a hope, not a review finding.

Exercise note: perform a review pass and write one finding for each layer—route, session, policy, service, and test—then compare your findings with the implementation.
