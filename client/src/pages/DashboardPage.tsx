import { AlertTriangle, CheckCircle2, FolderKanban, Loader } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import StatCard from "@/components/dashboard/StatCard";
import TasksByStatusChart from "@/components/charts/TasksByStatusChart";
import ProgressChart from "@/components/charts/ProgressChart";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import { useProjects } from "@/hooks/useProjects";
import { useTasks } from "@/hooks/useTasks";
import { priorityLabels, priorityTones, statusLabels } from "@/lib/labels";
import { useAuthStore } from "@/store/auth.store";

const card =
  "rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950";

const shortDate = (iso: string) => format(parseISO(iso), "d MMM", { locale: fr });

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const projects = useProjects();
  const tasks = useTasks();

  if (projects.isPending || tasks.isPending) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-6 w-6 text-indigo-600" />
      </div>
    );
  }
  if (projects.isError || tasks.isError) {
    return (
      <p className="py-24 text-center text-red-500">
        Impossible de charger les données. Réessayez plus tard.
      </p>
    );
  }

  const now = Date.now();
  const isOverdue = (due?: string) => !!due && new Date(due).getTime() < now;

  const activeProjects = projects.data.filter((p) => p.status === "active").length;
  const inProgress = tasks.data.filter((t) => t.status === "in_progress").length;
  const done = tasks.data.filter((t) => t.status === "done").length;
  const overdue = tasks.data.filter((t) => t.status !== "done" && isOverdue(t.dueDate)).length;

  const upcoming = tasks.data
    .filter((t) => t.status !== "done" && t.dueDate)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
    .slice(0, 5);

  const recent = [...tasks.data]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const projectName = (id: string) => projects.data.find((p) => p.id === id)?.name ?? "";
  const firstName = user?.name.split(" ")[0] ?? "";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Bonjour {firstName} 👋</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Voici l’état de vos projets aujourd’hui.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Projets actifs" value={activeProjects} icon={FolderKanban} tone="bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300" />
        <StatCard label="Tâches en cours" value={inProgress} icon={Loader} tone="bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300" />
        <StatCard label="Tâches terminées" value={done} icon={CheckCircle2} tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300" />
        <StatCard label="En retard" value={overdue} icon={AlertTriangle} tone="bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className={card}>
          <h2 className="mb-4 font-semibold">Tâches par statut</h2>
          <TasksByStatusChart tasks={tasks.data} />
        </section>
        <section className={`${card} lg:col-span-2`}>
          <h2 className="mb-4 font-semibold">Avancement des projets</h2>
          <ProgressChart projects={projects.data} tasks={tasks.data} />
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="mb-4 font-semibold">Échéances à venir</h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcoming.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <p className="truncate text-xs text-slate-500">{projectName(t.projectId)}</p>
                </div>
                <Badge tone={isOverdue(t.dueDate) ? "red" : "slate"}>
                  {isOverdue(t.dueDate) ? "En retard · " : ""}
                  {shortDate(t.dueDate!)}
                </Badge>
              </li>
            ))}
          </ul>
        </section>

        <section className={card}>
          <h2 className="mb-4 font-semibold">Tâches récentes</h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <p className="truncate text-xs text-slate-500">
                    {projectName(t.projectId)} · {statusLabels[t.status]}
                  </p>
                </div>
                <Badge tone={priorityTones[t.priority]}>{priorityLabels[t.priority]}</Badge>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
