import { AppError } from "@/lib/api/errors";
import { createSession } from "@/lib/auth/session";
import { authRepository } from "@/modules/auth/repository";

export const authService = {
  async login(email: string, password: string) {
    const user = await authRepository.findUserByEmail(email);

    if (!user) {
      throw new AppError("Invalid email or password.", 401);
    }

    if (user.password !== password) {
      throw new AppError("Invalid email or password.", 401);
    }

    const session = await createSession(user.id);

    // The opaque token stays in the HttpOnly cookie. Never serialize it into the
    // login response where browser JavaScript could read it as a bearer token.
    return { user: session.user };
  },
};
