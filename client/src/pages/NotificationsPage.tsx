import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { CheckCheck, ClipboardList, Clock, MessageSquare, UserPlus, X, type LucideIcon } from "lucide-react";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import Tabs from "@/components/ui/Tabs";
import { useDeleteNotification, useMarkAllRead, useMarkRead, useNotifications } from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";
import type { Notification, NotificationType } from "@/types";

const icons: Record<NotificationType, { icon: LucideIcon; tone: string }> = {
  task_assigned: { icon: ClipboardList, tone: "bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300" },
  comment: { icon: MessageSquare, tone: "bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300" },
  deadline: { icon: Clock, tone: "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300" },
  member_joined: { icon: UserPlus, tone: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300" },
};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const notifications = useNotifications();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const remove = useDeleteNotification();
  const [tab, setTab] = useState("all");

  if (notifications.isPending) {
    return <div className="flex justify-center py-24"><Spinner className="h-6 w-6 text-indigo-600" /></div>;
  }
  if (notifications.isError) return <p className="py-24 text-center text-red-500">Impossible de charger les notifications.</p>;

  const all = notifications.data;
  const unread = all.filter((n) => !n.read);
  const list = tab === "unread" ? unread : all;

  const open = (n: Notification) => {
    if (!n.read) markRead.mutate(n.id);
    if (n.link) navigate(n.link);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">{unread.length} non lue{unread.length > 1 ? "s" : ""}</p>
        </div>
        <Button variant="secondary" disabled={unread.length === 0} loading={markAll.isPending} onClick={() => markAll.mutate()}>
          <CheckCheck size={16} /> Tout marquer comme lu
        </Button>
      </div>

      <Tabs
        tabs={[
          { id: "all", label: `Toutes (${all.length})` },
          { id: "unread", label: `Non lues (${unread.length})` },
        ]}
        active={tab}
        onChange={setTab}
      />

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
          <p className="font-medium">{tab === "unread" ? "Tout est lu 🎉" : "Aucune notification"}</p>
          <p className="mt-1 text-sm text-slate-500">Vous serez prévenu ici des assignations, commentaires et échéances.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {list.map((n) => {
            const { icon: Icon, tone } = icons[n.type];
            return (
              <li
                key={n.id}
                className={cn(
                  "flex items-start gap-3 rounded-2xl border p-4 transition",
                  n.read
                    ? "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
                    : "border-indigo-200 bg-indigo-50/60 dark:border-indigo-500/30 dark:bg-indigo-500/10",
                )}
              >
                <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", tone)}>
                  <Icon size={18} />
                </span>
                <button type="button" onClick={() => open(n)} className="min-w-0 flex-1 text-left">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {n.title}
                    {!n.read && <span className="h-2 w-2 rounded-full bg-indigo-600" aria-label="Non lue" />}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{n.message}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDistanceToNow(parseISO(n.createdAt), { addSuffix: true, locale: fr })}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => remove.mutate(n.id)}
                  aria-label="Supprimer la notification"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-red-500 dark:hover:bg-slate-800"
                >
                  <X size={16} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
