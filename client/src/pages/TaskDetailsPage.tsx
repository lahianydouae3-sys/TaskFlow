import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Plus, Trash2, X } from "lucide-react";
import { format, formatDistanceToNow, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Select from "@/components/ui/Select";
import Spinner from "@/components/ui/Spinner";
import TaskFormModal from "@/components/tasks/TaskFormModal";
import { useAddComment, useComments, useDeleteTask, useTasks, useUpdateTask } from "@/hooks/useTasks";
import { useProjects } from "@/hooks/useProjects";
import { useProjectMembers } from "@/hooks/useProjectMembers";
import { priorityLabels, priorityTones, statusLabels } from "@/lib/labels";
import type { Task, TaskPriority, TaskStatus } from "@/types";

const card = "rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950";
const fmt = (iso: string) => format(parseISO(iso), "d MMM yyyy", { locale: fr });

export default function TaskDetailsPage() {
  const { taskId = "" } = useParams();
  const navigate = useNavigate();
  const tasks = useTasks();
  const projects = useProjects();
  const update = useUpdateTask();
  const remove = useDeleteTask();
  const comments = useComments(taskId);
  const addComment = useAddComment(taskId);

  const task = tasks.data?.find((t) => t.id === taskId);
  const project = projects.data?.find((p) => p.id === task?.projectId);
  const members = useProjectMembers(task?.projectId);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [subtask, setSubtask] = useState("");
  const [comment, setComment] = useState("");

  if (tasks.isPending || projects.isPending) {
    return <div className="flex justify-center py-24"><Spinner className="h-6 w-6 text-indigo-600" /></div>;
  }
  if (!task || !project) {
    return (
      <div className="py-24 text-center">
        <p className="font-medium">Tâche introuvable</p>
        <Link to="/app/projects" className="mt-2 inline-block text-sm text-indigo-600 hover:underline">← Retour aux projets</Link>
      </div>
    );
  }

  const patch = (p: Partial<Omit<Task, "id">>) => update.mutate({ id: task.id, patch: p });
  const boardLink = `/app/projects/${project.id}?tab=kanban`;
  const assignees = members.filter((m) => task.assigneeIds.includes(m.id));
  const subDone = task.subtasks.filter((s) => s.done).length;

  const addSubtask = (e: FormEvent) => {
    e.preventDefault();
    const title = subtask.trim();
    if (!title) return;
    patch({ subtasks: [...task.subtasks, { id: `s${Date.now()}`, title, done: false }] });
    setSubtask("");
  };

  const submitComment = (e: FormEvent) => {
    e.preventDefault();
    const content = comment.trim();
    if (!content) return;
    addComment.mutate(content, { onSuccess: () => setComment("") });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link to={boardLink} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
        <ArrowLeft size={15} /> {project.name}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{task.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={priorityTones[task.priority]}>{priorityLabels[task.priority]}</Badge>
            {task.labels.map((l) => <Badge key={l} tone="indigo">{l}</Badge>)}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setEditOpen(true)}><Pencil size={15} /> Modifier</Button>
          <Button variant="secondary" onClick={() => setDeleteOpen(true)}><Trash2 size={15} /> Supprimer</Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className={card}>
            <h2 className="mb-2 font-semibold">Description</h2>
            <p className="whitespace-pre-line text-sm text-slate-600 dark:text-slate-400">{task.description || "Aucune description."}</p>
          </section>

          <section className={card}>
            <h2 className="mb-3 font-semibold">
              Sous-tâches {task.subtasks.length > 0 && <span className="text-sm font-normal text-slate-500">({subDone}/{task.subtasks.length})</span>}
            </h2>
            <ul className="space-y-2">
              {task.subtasks.map((s) => (
                <li key={s.id} className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={s.done}
                    onChange={() => patch({ subtasks: task.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  <span className={`flex-1 text-sm ${s.done ? "text-slate-400 line-through" : ""}`}>{s.title}</span>
                  <button
                    type="button"
                    aria-label="Supprimer la sous-tâche"
                    onClick={() => patch({ subtasks: task.subtasks.filter((x) => x.id !== s.id) })}
                    className="rounded p-1 text-slate-400 hover:text-red-500"
                  >
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={addSubtask} className="mt-3 flex gap-2">
              <input
                value={subtask}
                onChange={(e) => setSubtask(e.target.value)}
                placeholder="Ajouter une sous-tâche…"
                className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
              />
              <Button type="submit" size="sm" variant="secondary"><Plus size={14} /> Ajouter</Button>
            </form>
          </section>

          <section className={card}>
            <h2 className="mb-3 font-semibold">Commentaires</h2>
            {comments.isPending ? (
              <Spinner className="text-indigo-600" />
            ) : comments.data && comments.data.length > 0 ? (
              <ul className="space-y-4">
                {comments.data.map((c) => (
                  <li key={c.id} className="flex gap-3">
                    <Avatar name={c.author.name} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">
                        <span className="font-medium">{c.author.name}</span>{" "}
                        <span className="text-xs text-slate-500">
                          {formatDistanceToNow(parseISO(c.createdAt), { addSuffix: true, locale: fr })}
                        </span>
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-400">{c.content}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Aucun commentaire pour le moment.</p>
            )}
            <form onSubmit={submitComment} className="mt-4 flex gap-2">
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Écrire un commentaire…"
                className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
              />
              <Button type="submit" loading={addComment.isPending}>Envoyer</Button>
            </form>
          </section>
        </div>

        <aside className={`${card} h-fit space-y-4`}>
          <Select label="Statut" value={task.status} onChange={(e) => patch({ status: e.target.value as TaskStatus })}>
            {Object.entries(statusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
          <Select label="Priorité" value={task.priority} onChange={(e) => patch({ priority: e.target.value as TaskPriority })}>
            {Object.entries(priorityLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Assignés</p>
            {assignees.length === 0 ? (
              <p className="text-sm text-slate-500">Personne</p>
            ) : (
              <ul className="space-y-2">
                {assignees.map((u) => (
                  <li key={u.id} className="flex items-center gap-2 text-sm"><Avatar name={u.name} size={24} /> {u.name}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
            <p>Début : {task.startDate ? fmt(task.startDate) : "—"}</p>
            <p>Échéance : {task.dueDate ? fmt(task.dueDate) : "—"}</p>
            <p>Créée le : {fmt(task.createdAt)}</p>
          </div>
        </aside>
      </div>

      <TaskFormModal open={editOpen} onClose={() => setEditOpen(false)} projectId={project.id} task={task} />
      <ConfirmDialog
        open={deleteOpen}
        title="Supprimer la tâche"
        message={`« ${task.title} » sera supprimée définitivement.`}
        loading={remove.isPending}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => remove.mutate(task.id, { onSuccess: () => navigate(boardLink) })}
      />
    </div>
  );
}
