import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useNavigate } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { CalendarDays, CheckSquare } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import { priorityLabels, priorityTones } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { Task, User } from "@/types";

export function CardView({
  task,
  users,
  overlay,
}: {
  task: Task;
  users: Map<string, User>;
  overlay?: boolean;
}) {
  const subDone = task.subtasks.filter((s) => s.done).length;
  const overdue =
    task.status !== "done" && !!task.dueDate && new Date(task.dueDate).getTime() < Date.now();

  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm dark:border-slate-800 dark:bg-slate-900",
        overlay && "rotate-2 shadow-xl",
      )}
    >
      {task.labels.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {task.labels.map((l) => (
            <Badge key={l} tone="indigo">{l}</Badge>
          ))}
        </div>
      )}
      <p className="text-sm font-medium">{task.title}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Badge tone={priorityTones[task.priority]}>{priorityLabels[task.priority]}</Badge>
        <div className="flex -space-x-2">
          {task.assigneeIds.slice(0, 3).map((id) => {
            const u = users.get(id);
            return u ? <Avatar key={id} name={u.name} size={24} className="ring-2 ring-white dark:ring-slate-900" /> : null;
          })}
        </div>
      </div>
      {(task.dueDate || task.subtasks.length > 0) && (
        <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
          {task.dueDate && (
            <span className={cn("flex items-center gap-1", overdue && "font-medium text-red-500")}>
              <CalendarDays size={12} />
              {format(parseISO(task.dueDate), "d MMM", { locale: fr })}
            </span>
          )}
          {task.subtasks.length > 0 && (
            <span className="flex items-center gap-1">
              <CheckSquare size={12} /> {subDone}/{task.subtasks.length}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default function KanbanCard({ task, users }: { task: Task; users: Map<string, User> }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("cursor-grab touch-none active:cursor-grabbing", isDragging && "opacity-40")}
      onClick={() => navigate(`/app/tasks/${task.id}`)}
      {...attributes}
      {...listeners}
    >
      <CardView task={task} users={users} />
    </div>
  );
}
