import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { taskService, type TaskInput } from "@/services/task.service";
import { moveTaskInList } from "@/lib/tasks";
import type { Task, TaskStatus } from "@/types";

export const useTasks = () =>
  useQuery({ queryKey: ["tasks"], queryFn: taskService.list });

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: TaskInput) => taskService.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Omit<Task, "id">> }) =>
      taskService.update(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => taskService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

// Déplacement Kanban avec mise à jour optimiste : la carte reste où on la dépose.
export function useMoveTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; status: TaskStatus; index: number }) =>
      taskService.move(v.id, v.status, v.index),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: ["tasks"] });
      const previous = qc.getQueryData<Task[]>(["tasks"]);
      if (previous) {
        qc.setQueryData(["tasks"], moveTaskInList(previous, v.id, v.status, v.index));
      }
      return { previous };
    },
    onError: (_err, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(["tasks"], ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export const useComments = (taskId: string) =>
  useQuery({
    queryKey: ["comments", taskId],
    queryFn: () => taskService.listComments(taskId),
  });

export function useAddComment(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => taskService.addComment(taskId, content),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comments", taskId] }),
  });
}
