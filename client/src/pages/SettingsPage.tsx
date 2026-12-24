import { useState } from "react";
import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Switch from "@/components/ui/Switch";
import { useDeleteAccount } from "@/hooks/useUser";
import { api, USE_MOCKS } from "@/lib/axios";
import { useAuthStore } from "@/store/auth.store";
import type { User } from "@/types";
import { cn } from "@/lib/utils";
import { useSettingsStore, type NotificationPrefs } from "@/store/settings.store";
import { useThemeStore, type Theme } from "@/store/theme.store";

const card = "rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950";

const themes: { value: Theme; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Clair", icon: Sun },
  { value: "dark", label: "Sombre", icon: Moon },
  { value: "system", label: "Système", icon: Monitor },
];

const prefs: { key: keyof NotificationPrefs; label: string; hint: string }[] = [
  { key: "assigned", label: "Tâches assignées", hint: "Quand quelqu’un vous assigne une tâche." },
  { key: "comments", label: "Commentaires", hint: "Quand une tâche qui vous concerne est commentée." },
  { key: "deadlines", label: "Échéances", hint: "Quand une échéance approche ou est dépassée." },
  { key: "members", label: "Nouveaux membres", hint: "Quand quelqu’un rejoint un de vos workspaces." },
];

export default function SettingsPage() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const localPrefs = useSettingsStore((s) => s.notifications);
  const setLocalPref = useSettingsStore((s) => s.setNotificationPref);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  // Avec l'API, les préférences sont celles du compte ; en mode démo, celles du navigateur.
  const notifications = USE_MOCKS
    ? localPrefs
    : (user?.notificationPrefs ?? { assigned: true, comments: true, deadlines: true, members: true });
  const setPref = async (key: keyof NotificationPrefs, value: boolean) => {
    if (USE_MOCKS) return setLocalPref(key, value);
    const { data } = await api.patch<User>("/auth/preferences", { ...notifications, [key]: value });
    setUser(data);
  };
  const deleteAccount = useDeleteAccount();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Paramètres</h1>
        <p className="mt-1 text-sm text-slate-500">Apparence, notifications et compte.</p>
      </div>

      <section className={card}>
        <h2 className="mb-4 font-semibold">Apparence</h2>
        <div className="grid grid-cols-3 gap-3">
          {themes.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setTheme(value)}
              aria-pressed={theme === value}
              className={cn(
                "flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium transition",
                theme === value
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                  : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900",
              )}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className="font-semibold">Préférences de notification</h2>
        <p className="mb-2 mt-1 text-xs text-slate-500">
          {USE_MOCKS
            ? "Enregistrées dans ce navigateur. Elles seront appliquées par le serveur une fois l’API connectée."
            : "Choisissez les notifications que vous souhaitez recevoir."}
        </p>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {prefs.map(({ key, label, hint }) => (
            <li key={key} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-sm font-medium">{label}</p>
                <p className="text-xs text-slate-500">{hint}</p>
              </div>
              <Switch label={label} checked={notifications[key]} onChange={(v) => setPref(key, v)} />
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-red-200 bg-white p-6 dark:border-red-500/30 dark:bg-slate-950">
        <h2 className="font-semibold text-red-600 dark:text-red-400">Zone dangereuse</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Supprimer votre compte est définitif et ne peut pas être annulé.
        </p>
        <Button className="mt-4" variant="danger" onClick={() => { deleteAccount.reset(); setConfirmOpen(true); }}>
          Supprimer mon compte
        </Button>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Supprimer mon compte"
        message={deleteAccount.error?.message ?? "Votre compte sera supprimé définitivement. Voulez-vous continuer ?"}
        loading={deleteAccount.isPending}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => deleteAccount.mutate()}
      />
    </div>
  );
}
