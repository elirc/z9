import { Role } from "@prisma/client";
import { cookies } from "next/headers";

import { UnauthorizedError } from "@/lib/api/errors";
import { getDemoState } from "@/lib/demo/state";

const SESSION_COOKIE_NAME = "portal_session";

export type AppSession = {
  sessionId: string;
  user: {
    email: string;
    id: string;
    name: string;
    role: Role;
  };
};

type StoredSession = { userId: string; expiresAt: number };
const sessions = new Map<string, StoredSession>();
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export async function createSession(userId: string) {
  const user = getDemoState().users.find((entry) => entry.id === userId);
  if (!user) throw new UnauthorizedError();
  const sessionId = crypto.randomUUID();
  sessions.set(sessionId, { userId, expiresAt: Date.now() + SESSION_TTL_MS });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return {
    sessionId,
    user: {
      email: user.email,
      id: user.id,
      name: user.name,
      role: user.role,
    },
  };
}

export async function clearSession() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (sessionId) sessions.delete(sessionId);

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    expires: new Date(0),
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function getCurrentSession(): Promise<AppSession | null> {
  const cookieStore = await cookies();
  const rawSession = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!rawSession) {
    return null;
  }

  const stored = sessions.get(rawSession);
  if (!stored || stored.expiresAt <= Date.now()) {
    sessions.delete(rawSession);
    return null;
  }

  const user = getDemoState().users.find((entry) => entry.id === stored.userId);

  if (!user) {
    return null;
  }

  return {
    sessionId: rawSession,
    user: {
      email: user.email,
      id: user.id,
      name: user.name,
      role: user.role,
    },
  };
}

export async function requireSession() {
  const session = await getCurrentSession();

  if (!session) {
    throw new UnauthorizedError();
  }

  return session;
}

/** Test-only controls keep expiry and revocation deterministic without exposing the store. */
export function __resetSessionsForTests() {
  sessions.clear();
}

export function __expireSessionForTests(sessionId: string) {
  const stored = sessions.get(sessionId);
  if (stored) sessions.set(sessionId, { ...stored, expiresAt: Date.now() - 1 });
}
