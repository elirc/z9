import { Role } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";

const cookieValues = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) => cookieValues.has(name) ? { value: cookieValues.get(name) } : undefined,
    set: (name: string, value: string) => { if (value) cookieValues.set(name, value); else cookieValues.delete(name); },
  })),
}));

vi.mock("@/modules/auth/repository", () => ({
  authRepository: {
    findUserByEmail: vi.fn(async () => ({
      id: "user_client", email: "client@northstar.dev", name: "Morgan Vale", password: "Password123!", role: Role.CLIENT,
    })),
  },
}));

import { POST } from "@/app/api/auth/login/route";

describe("POST /api/auth/login", () => {
  it("returns profile data without exposing the opaque cookie token", async () => {
    const response = await POST(new Request("http://localhost/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "client@northstar.dev", password: "Password123!" }),
      headers: { "content-type": "application/json" },
    }));

    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.user.id).toBe("user_client");
    expect(payload).not.toHaveProperty("sessionId");
    expect(cookieValues.get("portal_session")).toBeTruthy();
  });
});
