import { useState } from "react";
import { Plus } from "lucide-react";
import KanbanBoard from "./KanbanBoard";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import TaskFormModal from "@/components/tasks/TaskFormModal";
import { useMoveTask, useTasks } from "@/hooks/useTasks";
import { useProjectMembers } from "@/hooks/useProjectMembers";
import type { Project, TaskStatus } from "@/types";

export default function KanbanTab({ project }: { project: Project }) {
  const tasks = useTasks();
  const move = useMoveTask();
  const members = useProjectMembers(project.id);
  const [formOpen, setFormOpen] = useState(false);
  const [status, setStatus] = useState<TaskStatus>("todo");

  const open = (s: TaskStatus) => { setStatus(s); setFormOpen(true); };

  if (tasks.isPending) {
    return <div className="flex justify-center py-16"><Spinner className="h-6 w-6 text-indigo-600" /></div>;
  }
  if (tasks.isError) return <p className="py-16 text-center text-red-500">Impossible de charger les tâches.</p>;

  const list = tasks.data.filter((t) => t.projectId === project.id);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">Glissez-déposez les cartes pour changer leur statut.</p>
        <Button onClick={() => open("todo")}><Plus size={16} /> Nouvelle tâche</Button>
      </div>
      <KanbanBoard
        tasks={list}
        members={members}
        onAdd={open}
        onMove={(id, s, index) => move.mutate({ id, status: s, index })}
      />
      <TaskFormModal open={formOpen} onClose={() => setFormOpen(false)} projectId={project.id} defaultStatus={status} />
    </div>
  );
}
