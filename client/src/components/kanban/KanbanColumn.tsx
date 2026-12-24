import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import KanbanCard from "./KanbanCard";
import { statusColors, statusLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus, User } from "@/types";

export default function KanbanColumn({
  status,
  tasks,
  users,
  onAdd,
}: {
  status: TaskStatus;
  tasks: Task[];
  users: Map<string, User>;
  onAdd: (status: TaskStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div className="flex w-72 shrink-0 flex-col rounded-2xl bg-slate-100 p-3 dark:bg-slate-900/60 lg:w-auto lg:min-w-0 lg:flex-1">
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: statusColors[status] }} />
          <h3 className="text-sm font-semibold">{statusLabels[status]}</h3>
          <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500 dark:bg-slate-800">{tasks.length}</span>
        </div>
        <button
          type="button"
          onClick={() => onAdd(status)}
          aria-label={`Ajouter une tâche (${statusLabels[status]})`}
          className="rounded-lg p-1 text-slate-500 hover:bg-white dark:hover:bg-slate-800"
        >
          <Plus size={16} />
        </button>
      </div>
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div
          ref={setNodeRef}
          className={cn(
            "flex min-h-24 flex-1 flex-col gap-2 rounded-xl transition",
            isOver && "bg-indigo-50 dark:bg-indigo-500/10",
          )}
        >
          {tasks.map((t) => (
            <KanbanCard key={t.id} task={t} users={users} />
          ))}
          {tasks.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-400">Déposez une tâche ici</p>
          )}
        </div>
      </SortableContext>
    </div>
  );
}
