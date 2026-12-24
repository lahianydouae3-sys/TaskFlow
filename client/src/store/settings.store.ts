import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface NotificationPrefs {
  assigned: boolean;
  comments: boolean;
  deadlines: boolean;
  members: boolean;
}

interface SettingsState {
  notifications: NotificationPrefs;
  setNotificationPref: (key: keyof NotificationPrefs, value: boolean) => void;
}

// Préférences enregistrées dans le navigateur. En Phase 3 elles seront synchronisées avec l'API.
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      notifications: { assigned: true, comments: true, deadlines: true, members: false },
      setNotificationPref: (key, value) =>
        set((s) => ({ notifications: { ...s.notifications, [key]: value } })),
    }),
    { name: "taskflow-settings" },
  ),
);
