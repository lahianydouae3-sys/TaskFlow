import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import MemberPicker from "@/components/ui/MemberPicker";
import { taskSchema, type TaskFormValues } from "@/schemas/task.schema";
import { useCreateTask, useUpdateTask } from "@/hooks/useTasks";
import { useProjectMembers } from "@/hooks/useProjectMembers";
import { priorityLabels, statusLabels } from "@/lib/labels";
import type { Task, TaskStatus } from "@/types";

const dateInput = (iso?: string) => (iso ? iso.slice(0, 10) : "");
const toIso = (d?: string) => (d ? new Date(d).toISOString() : undefined);

const empty = (status: TaskStatus): TaskFormValues => ({
  title: "",
  description: "",
  status,
  priority: "medium",
  assigneeIds: [],
  labels: "",
  startDate: "",
  dueDate: "",
});

export default function TaskFormModal({
  open,
  onClose,
  projectId,
  task,
  defaultStatus = "todo",
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  task?: Task | null;
  defaultStatus?: TaskStatus;
}) {
  const members = useProjectMembers(projectId);
  const create = useCreateTask();
  const update = useUpdateTask();
  const mutation = task ? update : create;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: empty(defaultStatus),
  });

  useEffect(() => {
    if (!open) return;
    mutation.reset();
    reset(
      task
        ? {
            title: task.title,
            description: task.description ?? "",
            status: task.status,
            priority: task.priority,
            assigneeIds: task.assigneeIds,
            labels: task.labels.join(", "),
            startDate: dateInput(task.startDate),
            dueDate: dateInput(task.dueDate),
          }
        : empty(defaultStatus),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task, defaultStatus]);

  const onSubmit = (v: TaskFormValues) => {
    const common = {
      title: v.title,
      description: v.description,
      status: v.status,
      priority: v.priority,
      assigneeIds: v.assigneeIds,
      labels: v.labels.split(",").map((l) => l.trim()).filter(Boolean),
      startDate: toIso(v.startDate),
      dueDate: toIso(v.dueDate),
    };
    const done = { onSuccess: onClose };
    if (task) update.mutate({ id: task.id, patch: common }, done);
    else create.mutate({ projectId, ...common }, done);
  };

  return (
    <Modal open={open} onClose={onClose} title={task ? "Modifier la tâche" : "Nouvelle tâche"}>
      <form onSubmit={handleSubmit(onSubmit)} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1" noValidate>
        <Input label="Titre" placeholder="Que faut-il faire ?" error={errors.title?.message} {...register("title")} />
        <Textarea label="Description" error={errors.description?.message} {...register("description")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Statut" {...register("status")}>
            {Object.entries(statusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
          <Select label="Priorité" {...register("priority")}>
            {Object.entries(priorityLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
          <Input label="Début" type="date" {...register("startDate")} />
          <Input label="Échéance" type="date" error={errors.dueDate?.message} {...register("dueDate")} />
        </div>
        <Input label="Étiquettes (séparées par des virgules)" placeholder="front, urgent" {...register("labels")} />
        <Controller
          control={control}
          name="assigneeIds"
          render={({ field }) => (
            <MemberPicker label="Assignés" users={members} value={field.value} onChange={field.onChange} />
          )}
        />
        {mutation.error && <p role="alert" className="text-sm text-red-500">{mutation.error.message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button type="submit" loading={mutation.isPending}>{task ? "Enregistrer" : "Créer"}</Button>
        </div>
      </form>
    </Modal>
  );
}
