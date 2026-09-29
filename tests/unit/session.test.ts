import { Role } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieValues = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) => cookieValues.has(name) ? { value: cookieValues.get(name) } : undefined,
    set: (name: string, value: string) => { if (value) cookieValues.set(name, value); else cookieValues.delete(name); },
  })),
}));

import { __expireSessionForTests, __resetSessionsForTests, clearSession, createSession, getCurrentSession } from "@/lib/auth/session";

describe("opaque demo sessions", () => {
  beforeEach(() => { cookieValues.clear(); __resetSessionsForTests(); });

  it("does not encode a user id and re-resolves the user", async () => {
    const session = await createSession("user_client");
    expect(cookieValues.get("portal_session")).toBe(session.sessionId);
    expect(session.sessionId).not.toContain("user_client");
    expect(await getCurrentSession()).toMatchObject({ user: { id: "user_client", role: Role.CLIENT } });
  });

  it("rejects forged, expired, and logged-out tokens", async () => {
    cookieValues.set("portal_session", "forged-user-client");
    expect(await getCurrentSession()).toBeNull();
    const session = await createSession("user_client");
    __expireSessionForTests(session.sessionId);
    expect(await getCurrentSession()).toBeNull();
    const fresh = await createSession("user_client");
    await clearSession();
    expect(await getCurrentSession()).toBeNull();
    expect(fresh.sessionId).not.toBe(session.sessionId);
  });

  it("refuses to create a session for a missing user", async () => {
    await expect(createSession("missing-user")).rejects.toMatchObject({ statusCode: 401 });
  });
});
