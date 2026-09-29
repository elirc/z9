import { dashboardService } from "@/modules/dashboard/service";
import { Role } from "@prisma/client";
import { getDemoState } from "@/lib/demo/state";

const admin = { sessionId: "admin-session", user: { id: "user_admin", email: "admin@opsportal.dev", name: "Avery Stone", role: Role.ADMIN } };
const northstarClient = { sessionId: "client-session", user: { id: "user_client", email: "client@northstar.dev", name: "Morgan", role: Role.CLIENT } };

describe("dashboardService.getOverview", () => {
  it("returns seeded operational counts from the learning-mode store", async () => {
    const overview = await dashboardService.getOverview(admin);

    expect(overview.counts.leads).toBe(1);
    expect(overview.counts.activeClients).toBe(1);
    expect(overview.counts.activeProjects).toBe(1);
    expect(overview.proposalConversion.sent).toBe(1);
    expect(overview.revenueSnapshot.paidInCents).toBe(240000);
    expect(overview.revenueSnapshot.outstandingInCents).toBe(420000);
    expect(overview.timeSummary.billableMinutes).toBe(300);
    expect(overview.timeSummary.nonBillableMinutes).toBe(90);
  });

  it("scopes client dashboard counts and redacts time totals", async () => {
    const overview = await dashboardService.getOverview(northstarClient);

    expect(overview.counts.activeClients).toBe(1);
    expect(overview.counts.activeProjects).toBe(1);
    expect(overview.revenueSnapshot.paidInCents).toBe(0);
    expect(overview.revenueSnapshot.outstandingInCents).toBe(420000);
    expect(overview.timeSummary).toEqual({ billableMinutes: 0, nonBillableMinutes: 0 });
  });

  it("fails closed for an unknown runtime role", async () => {
    await expect(dashboardService.getOverview({ ...admin, user: { ...admin.user, role: "OWNER" as Role } })).rejects.toMatchObject({ statusCode: 403 });
  });

  it("keeps foreign and unlinked entities out of a client aggregate", async () => {
    const state = getDemoState();
    const snapshot = structuredClone(state);
    try {
      state.users.push({ id: "user_unlinked", email: "unlinked@example.test", name: "Unlinked", password: "demo-only", role: Role.CLIENT, clientIds: [] });
      state.clients.push({ id: "client_foreign_test", name: "Foreign Test", ownerId: "user_admin", industry: "Test", primaryContact: "Test", relationshipSummary: "Test", status: "ACTIVE", tags: [], updatedAt: new Date().toISOString(), notes: [], history: [] });
      state.projects.push({ id: "project_foreign_test", clientId: "client_foreign_test", name: "Foreign", ownerId: "user_admin", status: "ACTIVE", activeTaskCount: 99, budgetInCents: 999999, priority: "LOW", progressSummary: "Foreign", startDate: "2026-01-01", targetEndDate: "2026-12-31", history: [] });
      state.invoices.push({ id: "invoice_foreign_test", clientId: "client_foreign_test", invoiceNumber: "FOREIGN", balanceInCents: 777000, totalInCents: 777000, dueDate: "2026-01-01", issuedAt: "2026-01-01", status: "OVERDUE", lineItems: [], notes: "Foreign", history: [] });
      state.proposals.push({ id: "proposal_foreign_test", clientId: "client_foreign_test", title: "Foreign", internalNotes: "", revisionNumber: 1, scopeSummary: "", status: "SENT", totalInCents: 1, updatedAt: "2026-01-01", validUntil: "2026-12-31", history: [] });
      state.timeEntries.push({ id: "time_foreign_test", projectId: "project_foreign_test", userId: "user_admin", minutes: 999, billable: true, description: "Foreign", status: "APPROVED", workDate: "2026-01-01" });

      const client = await dashboardService.getOverview(northstarClient);
      expect(client.counts).toEqual({ activeClients: 1, activeProjects: 1, leads: 0, overdueInvoices: 0 });
      expect(client.revenueSnapshot).toEqual({ paidInCents: 0, outstandingInCents: 420000 });
      expect(client.proposalConversion).toEqual({ accepted: 0, sent: 0 });
      expect(await dashboardService.getOverview({ ...northstarClient, user: { ...northstarClient.user, id: "user_unlinked" } })).toEqual({
        counts: { activeClients: 0, activeProjects: 0, leads: 0, overdueInvoices: 0 },
        proposalConversion: { accepted: 0, sent: 0 },
        revenueSnapshot: { outstandingInCents: 0, paidInCents: 0 },
        timeSummary: { billableMinutes: 0, nonBillableMinutes: 0 },
      });
    } finally {
      Object.assign(state, snapshot);
    }
  });
});
