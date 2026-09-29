# 07 Trace lab

*Time: about 40 minutes.*

Trace lab follows concrete data through one request. Start with the cookie handle, which is opaque and meaningless by itself. Session lookup maps it to user_client, then current demo state supplies Morgan Vale and Role.CLIENT. Permission policy confirms dashboard.read. Service authorization derives client_northstar, then project_ops_portal. The owned invoice is issued with a 420000 balance, so outstanding revenue is 420000 and paid revenue is zero. The foreign paid Lighthouse invoice is excluded. Proposals for Harbor are excluded as well. Time entries belong to the owned project, but the client capability contract returns zero minutes. Repeat the trace as admin: all three clients and both projects are available, the foreign paid invoice contributes 240000, and all three time entries contribute 300 billable and 90 non-billable minutes. Trace the forged old payload and logout replay too; both terminate at null before aggregation.


A reviewer can now distinguish an implementation flaw from a documentation flaw. If the route serializes a token, fix the route contract. If a client sees another invoice, fix the authorization join. If a test passes without proving a positive result, strengthen the fixture.

The review is complete only when the implementation, the tests, the snapshots and the course text tell the same story. If a guide claims database durability while the service uses a process map, correct the guide. If a test claims a route response while calling only a helper, add the route invocation.

For the trace, calculate the seeded values explicitly. Admin allowed clients are client_northstar, client_harbor, and client_lighthouse. Allowed projects are project_ops_portal and project_harbor_discovery. The admin sees one lead, one active client, one active project, one sent proposal, paid revenue 240000, outstanding revenue 420000, and time totals 300 billable plus 90 non-billable minutes. Client user_client is assigned only client_northstar. That yields one active client and project, no sent proposals, paid revenue zero, outstanding revenue 420000, and a zero time summary because the client lacks time.read. The Lighthouse paid invoice is foreign even though it is valid and present in state. The Harbor proposal is foreign even though its project exists. If you change the membership to [], every client aggregate becomes zero. If you replace the cookie with a base64 user_admin payload, lookup stops before role resolution. This arithmetic is a compact oracle for future refactors and catches accidental broad filters.

Write the trace in both directions: from request to output and from leaked output back to the first untrusted input.

Arithmetic makes hidden leakage easy to spot.

Use the trace as a debugging aid during future edits. At each step ask whether the value originated in the request or in server state. The first unexpected foreign identifier marks the layer where authorization was lost.

During the trace, keep invoice ownership and project ownership as separate joins. A project id that belongs to an allowed client is useful for time filtering, but an invoice must still pass its own client membership check. This prevents accidental trust in a related identifier.

## Trace it as data

Write each hop the same way, so two traces can be compared:

```text
cookie         : "8f3a...-uuid"   (opaque; means nothing without the server map)
sessions.get() : { userId: "user_client", expiresAt: <now + 8h> }   -> not expired
demo state     : Morgan Vale, Role.CLIENT                            (resolved FRESH)
permission     : hasPermission(CLIENT, "dashboard.read") === true
                 hasPermission(CLIENT, "time.read")      === false
allowedClients : ["client_northstar"]            <- from the user record, not the request
allowedProjects: ["project_ops_portal"]          <- derived from allowedClients
invoices       : owned northstar invoice only    (foreign lighthouse paid invoice excluded)
aggregates     : paid 0, outstanding 420000, proposals 0
time summary   : { billable: 0, nonBillable: 0 }  <- REDACTED by capability, not empty data
```

Then run the same trace for the forged cookie and the logout replay: both terminate at `getCurrentSession() === null`, before any permission check and long before aggregation. Knowing *where* a request stops is as useful as knowing that it stopped.

## The arithmetic, as a table

Fill this in yourself first, then check it:

| Actor | Allowed clients | Allowed projects | Paid revenue | Outstanding | Proposals sent | Time summary |
|---|---|---|---|---|---|---|
| admin | northstar, harbor, lighthouse | ops_portal, harbor_discovery | 240000 | 420000 | 1 | 300 billable / 90 non-billable |
| user_client (CLIENT) | northstar | ops_portal | 0 | 420000 | 0 | 0 / 0 (redacted: no `time.read`) |
| user_client with `clientIds: []` | none | none | 0 | 0 | 0 | 0 / 0 |
| forged base64 cookie | - | - | - | - | - | request stops at `getCurrentSession() === null` |
| unknown role | - | - | - | - | - | `assertPermission` throws before aggregation |

Two of the admin's three time entries are billable (180 + 120 = 300 minutes); the third contributes the 90 non-billable minutes. The client's zeros are a **capability** decision, not an absence of data - the time entries exist and belong to a project the client can see.

Exercise: make a table of actor, allowed clients, allowed projects, invoice totals, proposal counts, and time summary, then verify each cell against the tests.
