import { api, USE_AUTH_MOCKS as USE_MOCKS } from "@/lib/axios";
import { delay } from "@/mocks/delay";
import { loadAccounts, saveAccount } from "@/mocks/users";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
} from "@/schemas/auth.schema";
import type { AuthResponse } from "@/types";

// Les pages n'utilisent que ce service (via hooks/useAuth).
// Phase 3 : on supprime les branches mock, l'API reste.
export const authService = {
  async login(input: LoginInput): Promise<AuthResponse> {
    if (USE_MOCKS) {
      await delay();
      const account = loadAccounts().find(
        (a) =>
          a.user.email.toLowerCase() === input.email.toLowerCase() &&
          a.password === input.password,
      );
      if (!account) throw new Error("E-mail ou mot de passe incorrect");
      return { user: account.user, token: `mock-token-${account.user.id}` };
    }
    const { data } = await api.post<AuthResponse>("/auth/login", input);
    return data;
  },

  async register(input: RegisterInput): Promise<AuthResponse> {
    if (USE_MOCKS) {
      await delay();
      const exists = loadAccounts().some(
        (a) => a.user.email.toLowerCase() === input.email.toLowerCase(),
      );
      if (exists) throw new Error("Un compte existe déjà avec cet e-mail");
      const user = {
        id: `u${Date.now()}`,
        name: input.name
          .trim()
          .split(/\s+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" "),
        email: input.email,
        createdAt: new Date().toISOString(),
      };
      saveAccount({ user, password: input.password });
      return { user, token: `mock-token-${user.id}` };
    }
    const { confirmPassword: _unused, ...payload } = input;
    void _unused;
    const { data } = await api.post<AuthResponse>("/auth/register", payload);
    return data;
  },

  async forgotPassword(input: ForgotPasswordInput): Promise<void> {
    if (USE_MOCKS) {
      await delay();
      return; // aucun e-mail n'est envoyé en mode démo
    }
    await api.post("/auth/forgot-password", input);
  },

  async resetPassword(input: { token: string; password: string }): Promise<void> {
    await api.post("/auth/reset-password", input);
  },
};
