import { api, USE_MOCKS } from "@/lib/axios";
import { delay } from "@/mocks/delay";
import { isDemoUser, loadAccounts, removeAccount, saveAccount } from "@/mocks/users";
import { useAuthStore } from "@/store/auth.store";
import type { PasswordInput, ProfileInput } from "@/schemas/profile.schema";
import type { User } from "@/types";

// Mock uniquement : le vrai serveur identifie l'utilisateur grâce au token.
const currentUser = () => useAuthStore.getState().user!;

export const userService = {
  async updateProfile(input: ProfileInput): Promise<User> {
    if (USE_MOCKS) {
      await delay(400);
      const user: User = {
        ...currentUser(),
        name: input.name,
        jobTitle: input.jobTitle?.trim() || undefined,
      };
      const account = loadAccounts().find((a) => a.user.id === user.id);
      if (account) saveAccount({ ...account, user });
      return user;
    }
    const { data } = await api.patch<User>("/auth/me", input);
    return data;
  },

  async changePassword(input: PasswordInput): Promise<void> {
    if (USE_MOCKS) {
      await delay(500);
      const user = currentUser();
      if (isDemoUser(user.id)) {
        throw new Error("Le compte démo ne peut pas changer de mot de passe. Créez votre propre compte.");
      }
      const account = loadAccounts().find((a) => a.user.id === user.id);
      if (!account || account.password !== input.currentPassword) {
        throw new Error("Mot de passe actuel incorrect");
      }
      saveAccount({ ...account, password: input.newPassword });
      return;
    }
    const { data } = await api.patch<{ token: string }>("/auth/password", {
      currentPassword: input.currentPassword,
      newPassword: input.newPassword,
    });
    useAuthStore.getState().setAuth({ user: currentUser(), token: data.token });
  },

  async deleteAccount(): Promise<void> {
    if (USE_MOCKS) {
      await delay(400);
      const user = currentUser();
      if (isDemoUser(user.id)) throw new Error("Le compte démo ne peut pas être supprimé.");
      removeAccount(user.id);
      return;
    }
    await api.delete("/auth/me");
  },
};
