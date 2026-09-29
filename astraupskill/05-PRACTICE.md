# 05 Practice

*Time: about 2 hours. Write every prediction down before running anything; the answers are in chapter 06.*

## The exercises

1. **Draw the call graph.** From the login page to the dashboard response, annotate every value with where it came from: a cookie, a request body, or trusted server state. Mark each trust boundary. You should end with exactly three sources of untrusted input.
2. **Explain the forgery.** In two sentences, say why a base64 payload is forgeable even when its JSON shape is valid, and why `Buffer.from(...).toString("base64url")` is not a signature. Then say why filtering after summing is too late.
3. **Write the before/after request pair.** For one dashboard request, list the attacker-controlled values and the server-derived values side by side, under the old session scheme and the new one.
4. **Predict the empty-membership case.** A `CLIENT` user whose `clientIds` is `[]`: predict every field of the overview response before running the test. Then predict the same response for a role string that is not in the matrix at all. One of these is authorized-but-empty and the other is denied - be sure your predictions say which.
5. **Build the ownership fixture.** Create an actor with user id `user_client` and membership `[client_northstar]`. Add `invoice_owned` (clientId `client_northstar`, balance 12500), `invoice_foreign` (clientId `client_harbor`, balance 99000), `project_owned` and `project_foreign` to match. Predict, then assert: only `invoice_owned` and `project_owned` contribute. Add a **paid** foreign invoice and confirm `paidInCents` stays zero for the client.
6. **Run each check separately** and classify any failure as startup, contract, authorization, or presentation. A missing generated Prisma client is a startup failure, not a behavior failure - do not report it as one.
7. **Review pass.** Write one finding for each layer - route, session, policy, service, test - then compare your findings with the implementation and with chapter 06.
8. **Design the durable session store.** Propose a restart-safe session repository and list the tests it would need. Do not claim the current process map has any of those properties.

## Rules

Practice begins with the threat model. A browser may send any cookie string, request body, client id, or role-shaped JSON. It cannot write the server session map or alter demo membership state. Implement a small pseudocode trace: read portal_session; look up the handle; compare expiry against Date.now; find the stored user; return null on any miss. Next trace a client dashboard: read user_client clientIds, select matching clients, derive project ids, filter invoices and proposals by client id, and omit time totals because CLIENT lacks time.read. Include a foreign invoice and a foreign project in your hypothetical state and show why neither contributes. Then inspect the login response contract and verify that no bearer token appears there. Practice pairs should be runnable from the project folder with npm test -- --run and npm exec tsc -- --noEmit.


The practice answer should include both a positive and a negative case. Positive ownership proves the filter is not accidentally empty. Negative foreign records prove the filter is not broad. Both are needed for a meaningful authorization regression.

Use failure messages as evidence. A malformed cookie should end in an unauthenticated result, a revoked cookie should remain unusable, and a foreign record should contribute zero. Startup failures such as missing generated Prisma files need setup repair before behavior claims are made.

Practice fixture: create an actor with user id user_client and membership [client_northstar]. Add invoice_owned with clientId client_northstar and balance 12500, invoice_foreign with clientId client_harbor and balance 99000, project_owned with clientId client_northstar, and project_foreign with clientId client_harbor. The service must count only invoice_owned and project_owned. Add a paid foreign invoice too; paidInCents must remain zero for the client. For an admin actor, all records may contribute. For a client actor with an empty membership array, counts and money totals must be zero while the request remains authorized. For role `OWNER` cast only inside a test to model malformed runtime input; the service must throw ForbiddenError before reading aggregate fields. Write the expected table first, then run the test. The exercise is complete when each expected value has one assertion and each negative record is named. Extend tests/integration/dashboard-overview.test.ts if you need a second client fixture, preserving the original seeded positive assertions.

A foreign record is useful only when the fixture also contains an owned positive record.

Name the owned and foreign ids in every assertion.

Exercise 5 note: predict all values for a client with an empty membership list and for an unknown role before running the tests.
