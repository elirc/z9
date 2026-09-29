import { ClientStatus, InvoiceStatus, ProjectStatus, ProposalStatus } from "@prisma/client";

import { getDemoState } from "@/lib/demo/state";
import type { AppSession } from "@/lib/auth/session";
import { ForbiddenError } from "@/lib/api/errors";

export const dashboardService = {
  async getOverview(session: AppSession) {
    const state = getDemoState();
    if (!["ADMIN", "TEAM_MEMBER", "CLIENT"].includes(session.user.role)) {
      throw new ForbiddenError();
    }
    const isBroad = session.user.role === "ADMIN" || session.user.role === "TEAM_MEMBER";
    const allowedClientIds = new Set(isBroad ? state.clients.map((client) => client.id) : (state.users.find((user) => user.id === session.user.id)?.clientIds ?? []));
    const allowedProjectIds = new Set(state.projects.filter((project) => allowedClientIds.has(project.clientId)).map((project) => project.id));
    const clients = state.clients.filter((client) => allowedClientIds.has(client.id));
    const projects = state.projects.filter((project) => allowedProjectIds.has(project.id));
    const invoices = state.invoices.filter((invoice) => allowedClientIds.has(invoice.clientId));
    const proposals = state.proposals.filter((proposal) => allowedClientIds.has(proposal.clientId));
    const leads = clients.filter((client) => client.status === ClientStatus.LEAD).length;
    const activeClients = clients.filter((client) => client.status === ClientStatus.ACTIVE).length;
    const activeProjects = projects.filter((project) => project.status === ProjectStatus.ACTIVE).length;
    const overdueInvoices = invoices.filter((invoice) => invoice.status === InvoiceStatus.OVERDUE).length;
    const paidInCents = invoices
      .filter((invoice) => invoice.status === InvoiceStatus.PAID)
      .reduce((sum, invoice) => sum + invoice.totalInCents, 0);
    const outstandingInCents = invoices
      .filter(
        (invoice) =>
          invoice.status === InvoiceStatus.ISSUED || invoice.status === InvoiceStatus.OVERDUE,
      )
      .reduce((sum, invoice) => sum + invoice.balanceInCents, 0);
    const scopedTime = isBroad ? state.timeEntries.filter((entry) => allowedProjectIds.has(entry.projectId)) : [];
    const billableMinutes = scopedTime
      .filter((entry) => entry.billable)
      .reduce((sum, entry) => sum + entry.minutes, 0);
    const nonBillableMinutes = scopedTime
      .filter((entry) => !entry.billable)
      .reduce((sum, entry) => sum + entry.minutes, 0);
    const sent = proposals.filter((proposal) => proposal.status === ProposalStatus.SENT).length;
    const accepted = proposals.filter((proposal) => proposal.status === ProposalStatus.ACCEPTED).length;

    return {
      counts: {
        activeClients,
        activeProjects,
        leads,
        overdueInvoices,
      },
      proposalConversion: {
        accepted,
        sent,
      },
      revenueSnapshot: {
        outstandingInCents,
        paidInCents,
      },
      timeSummary: {
        billableMinutes,
        nonBillableMinutes,
      },
    };
  },
};
