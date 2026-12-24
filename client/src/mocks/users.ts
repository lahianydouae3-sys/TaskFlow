import type { User } from "@/types";

// Données de démonstration (mode mock uniquement).
// Les mots de passe ne sont stockés que dans le navigateur, pour la démo.
export interface MockAccount {
  user: User;
  password: string;
}

const KEY = "taskflow-mock-accounts";

export const DEMO_EMAIL = "demo@taskflow.com";
export const DEMO_PASSWORD = "Demo1234";

const demoAccount: MockAccount = {
  password: DEMO_PASSWORD,
  user: {
    id: "u1",
    name: "Sara Benali",
    email: DEMO_EMAIL,
    jobTitle: "Chef de projet",
    createdAt: "2026-01-10T09:00:00.000Z",
  },
};

const readSaved = (): MockAccount[] => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as MockAccount[]) : [];
  } catch {
    return [];
  }
};

const writeSaved = (accounts: MockAccount[]) =>
  localStorage.setItem(KEY, JSON.stringify(accounts));

export const isDemoUser = (id: string) => id === demoAccount.user.id;

export function loadAccounts(): MockAccount[] {
  return [demoAccount, ...readSaved()];
}

// Crée ou met à jour un compte (le compte démo n'est jamais modifié).
export function saveAccount(account: MockAccount) {
  if (isDemoUser(account.user.id)) return;
  writeSaved([...readSaved().filter((a) => a.user.id !== account.user.id), account]);
}

export function removeAccount(userId: string) {
  writeSaved(readSaved().filter((a) => a.user.id !== userId));
}
