import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthResponse, User } from "@/types";

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (res: AuthResponse) => void;
  setUser: (user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: ({ user, token }) => {
        localStorage.setItem("taskflow-token", token);
        set({ user, token });
      },
      setUser: (user) => set({ user }),
      logout: () => {
        localStorage.removeItem("taskflow-token");
        set({ user: null, token: null });
      },
    }),
    { name: "taskflow-auth" },
  ),
);
