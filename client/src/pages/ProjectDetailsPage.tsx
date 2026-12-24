import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Pencil } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import Tabs from "@/components/ui/Tabs";
import KanbanTab from "@/components/kanban/KanbanTab";
import ListView from "@/components/views/ListView";
import CalendarView from "@/components/views/CalendarView";
import GanttView from "@/components/views/GanttView";
import ProjectFormModal from "@/components/projects/ProjectFormModal";
import { useProjects } from "@/hooks/useProjects";
import { useTasks } from "@/hooks/useTasks";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { priorityLabels, priorityTones, projectStatusLabels, statusLabels } from "@/lib/labels";

const tabs = [
  { id: "overview", label: "Aperçu" },
  { id: "kanban", label: "Kanban" },
  { id: "list", label: "Liste" },
  { id: "calendar", label: "Calendrier" },
  { id: "gantt", label: "Gantt" },
];

const fmt = (iso: string) => format(parseISO(iso), "d MMM yyyy", { locale: fr });
const card = "rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950";

export default function ProjectDetailsPage() {
  const { projectId } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "overview";
  const [editOpen, setEditOpen] = useState(false);

  const projects = useProjects();
  const tasks = useTasks();
  const workspaces = useWorkspaces();

  if (projects.isPending || tasks.isPending || workspaces.isPending) {
    return <div className="flex justify-center py-24"><Spinner className="h-6 w-6 text-indigo-600" /></div>;
  }

  const project = projects.data?.find((p) => p.id === projectId);
  if (!project) {
    return (
      <div className="py-24 text-center">
        <p className="font-medium">Projet introuvable</p>
        <Link to="/app/projects" className="mt-2 inline-block text-sm text-indigo-600 hover:underline">← Retour aux projets</Link>
      </div>
    );
  }

  const list = (tasks.data ?? []).filter((t) => t.projectId === project.id);
  const ws = workspaces.data?.find((w) => w.id === project.workspaceId);
  const members = (ws?.members ?? []).filter((m) => project.memberIds.includes(m.user.id));
  const now = Date.now();
  const done = list.filter((t) => t.status === "done").length;
  const inProgress = list.filter((t) => t.status === "in_progress").length;
  const overdue = list.filter((t) => t.status !== "done" && t.dueDate && new Date(t.dueDate).getTime() < now).length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
  const tone = { active: "green", on_hold: "amber", completed: "indigo", archived: "slate" } as const;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Link to="/app/projects" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
        <ArrowLeft size={15} /> Projets
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="h-4 w-4 rounded-full" style={{ background: project.color }} />
            <h1 className="text-2xl font-bold">{project.name}</h1>
            <Badge tone={tone[project.status]}>{projectStatusLabels[project.status]}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {ws?.name} · {fmt(project.startDate)} → {fmt(project.endDate)}
          </p>
        </div>
        <Button variant="secondary" onClick={() => setEditOpen(true)}><Pencil size={15} /> Modifier</Button>
      </div>

      <Tabs tabs={tabs} active={tab} onChange={(id) => setParams(id === "overview" ? {} : { tab: id })} />

      {tab === "overview" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className={card}>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  ["Tâches", list.length],
                  ["En cours", inProgress],
                  ["Terminées", done],
                  ["En retard", overdue],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="text-2xl font-bold">{value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5">
                <div className="mb-1.5 flex justify-between text-xs text-slate-500"><span>Avancement</span><span>{pct}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: project.color }} />
                </div>
              </div>
            </section>

            <section className={card}>
              <h2 className="mb-3 font-semibold">Description</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">{project.description || "Aucune description."}</p>
            </section>

            <section className={card}>
              <h2 className="mb-3 font-semibold">Tâches</h2>
              {list.length === 0 ? (
                <p className="text-sm text-slate-500">Aucune tâche dans ce projet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {list.map((t) => (
                    <li key={t.id} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <Link to={`/app/tasks/${t.id}`} className="block truncate text-sm font-medium hover:text-indigo-600">{t.title}</Link>
                        <p className="text-xs text-slate-500">{statusLabels[t.status]}{t.dueDate ? ` · ${fmt(t.dueDate)}` : ""}</p>
                      </div>
                      <Badge tone={priorityTones[t.priority]}>{priorityLabels[t.priority]}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className={`${card} h-fit`}>
            <h2 className="mb-3 font-semibold">Membres ({members.length})</h2>
            {members.length === 0 ? (
              <p className="text-sm text-slate-500">Aucun membre assigné.</p>
            ) : (
              <ul className="space-y-3">
                {members.map((m) => (
                  <li key={m.user.id} className="flex items-center gap-3">
                    <Avatar name={m.user.name} size={32} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{m.user.name}</p>
                      <p className="truncate text-xs text-slate-500">{m.user.jobTitle}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : tab === "kanban" ? (
        <KanbanTab project={project} />
      ) : tab === "list" ? (
        <ListView project={project} />
      ) : tab === "calendar" ? (
        <CalendarView project={project} />
      ) : tab === "gantt" ? (
        <GanttView project={project} />
      ) : null}

      <ProjectFormModal open={editOpen} onClose={() => setEditOpen(false)} project={project} />
    </div>
  );
}
