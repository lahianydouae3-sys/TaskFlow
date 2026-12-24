import type { Task, TaskStatus } from "@/types";

export const statusOrder: TaskStatus[] = ["todo", "in_progress", "in_review", "done"];

// Déplace une tâche vers une colonne à une position donnée et renumérote la colonne.
// Utilisée par le service mock ET par la mise à jour optimiste du cache.
export function moveTaskInList(
  tasks: Task[],
  id: string,
  status: TaskStatus,
  index: number,
): Task[] {
  const moving = tasks.find((t) => t.id === id);
  if (!moving) return tasks;

  const target = tasks
    .filter((t) => t.projectId === moving.projectId && t.status === status && t.id !== id)
    .sort((a, b) => a.order - b.order);

  const at = Math.max(0, Math.min(index, target.length));
  target.splice(at, 0, { ...moving, status });

  const updated = new Map(target.map((t, i) => [t.id, { ...t, order: i }]));
  return tasks.map((t) => updated.get(t.id) ?? t);
}
