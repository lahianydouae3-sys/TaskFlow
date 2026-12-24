import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { CalendarDays, Pencil, Trash2 } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import { projectStatusLabels } from "@/lib/labels";
import type { Project, Task, User } from "@/types";

const statusTone = {
  active: "green",
  on_hold: "amber",
  completed: "indigo",
  archived: "slate",
} as const;

const fmt = (iso: string) => format(parseISO(iso), "d MMM yyyy", { locale: fr });

export default function ProjectCard({
  project,
  workspaceName,
  tasks,
  members,
  onEdit,
  onDelete,
}: {
  project: Project;
  workspaceName: string;
  tasks: Task[];
  members: User[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  const done = tasks.filter((t) => t.status === "done").length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start justify-between gap-2">
        <Link to={`/app/projects/${project.id}`} className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: project.color }} />
            <h3 className="truncate font-semibold hover:text-indigo-600">{project.name}</h3>
          </div>
          <p className="mt-1 truncate text-xs text-slate-500">{workspaceName}</p>
        </Link>
        <div className="flex shrink-0 gap-1">
          <button type="button" onClick={onEdit} aria-label="Modifier" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
            <Pencil size={15} />
          </button>
          <button type="button" onClick={onDelete} aria-label="Supprimer" className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10">
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {project.description && (
        <p className="mt-3 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{project.description}</p>
      )}

      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-xs text-slate-500">
          <span>{done}/{tasks.length} tâches</span>
          <span>{pct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: project.color }} />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <Badge tone={statusTone[project.status]}>{projectStatusLabels[project.status]}</Badge>
        <div className="flex -space-x-2">
          {members.slice(0, 4).map((m) => (
            <Avatar key={m.id} name={m.name} size={26} className="ring-2 ring-white dark:ring-slate-950" />
          ))}
        </div>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
        <CalendarDays size={13} /> {fmt(project.startDate)} → {fmt(project.endDate)}
      </p>
    </div>
  );
}
