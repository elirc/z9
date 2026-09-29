import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({
  requireSession: vi.fn(async () => ({
    sessionId: "opaque-test-token",
    user: { id: "unlinked", email: "unknown@example.test", name: "Unknown", role: "OWNER" },
  })),
}));

import { GET } from "@/app/api/dashboard/overview/route";

describe("GET /api/dashboard/overview", () => {
  it("rejects an unknown runtime role before aggregation", async () => {
    const response = await GET();
    expect(response.status).toBe(403);
    const payload = await response.json();
    expect(payload.error.message).toMatch(/permission/i);
  });
});
