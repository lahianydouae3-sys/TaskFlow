import { api, USE_MOCKS } from "@/lib/axios";
import { delay } from "@/mocks/delay";
import { db } from "@/mocks/data";
import { moveTaskInList } from "@/lib/tasks";
import { useAuthStore } from "@/store/auth.store";
import type { Comment, Task, TaskPriority, TaskStatus } from "@/types";

export interface TaskInput {
  projectId: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeIds: string[];
  labels: string[];
  startDate?: string;
  dueDate?: string;
}

export const taskService = {
  async list(): Promise<Task[]> {
    if (USE_MOCKS) {
      await delay(300);
      return [...db.tasks];
    }
    const { data } = await api.get<Task[]>("/tasks");
    return data;
  },

  async create(input: TaskInput): Promise<Task> {
    if (USE_MOCKS) {
      await delay(300);
      const inColumn = db.tasks.filter(
        (t) => t.projectId === input.projectId && t.status === input.status,
      );
      const task: Task = {
        id: `t${Date.now()}`,
        ...input,
        order: inColumn.length,
        subtasks: [],
        createdAt: new Date().toISOString(),
      };
      db.tasks = [...db.tasks, task];
      return task;
    }
    const { data } = await api.post<Task>("/tasks", input);
    return data;
  },

  async update(id: string, patch: Partial<Omit<Task, "id">>): Promise<Task> {
    if (USE_MOCKS) {
      await delay(250);
      const current = db.tasks.find((t) => t.id === id)!;
      const next = { ...current, ...patch };
      db.tasks = db.tasks.map((t) => (t.id === id ? next : t));
      return next;
    }
    const { data } = await api.patch<Task>(`/tasks/${id}`, patch);
    return data;
  },

  async move(id: string, status: TaskStatus, index: number): Promise<void> {
    if (USE_MOCKS) {
      await delay(150);
      db.tasks = moveTaskInList(db.tasks, id, status, index);
      return;
    }
    await api.patch(`/tasks/${id}/move`, { status, index });
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCKS) {
      await delay(250);
      db.tasks = db.tasks.filter((t) => t.id !== id);
      db.comments = db.comments.filter((c) => c.taskId !== id);
      return;
    }
    await api.delete(`/tasks/${id}`);
  },

  async listComments(taskId: string): Promise<Comment[]> {
    if (USE_MOCKS) {
      await delay(200);
      return db.comments
        .filter((c) => c.taskId === taskId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    }
    const { data } = await api.get<Comment[]>(`/tasks/${taskId}/comments`);
    return data;
  },

  async addComment(taskId: string, content: string): Promise<Comment> {
    if (USE_MOCKS) {
      await delay(250);
      // Mock uniquement : le vrai serveur déduit l'auteur du token.
      const author = useAuthStore.getState().user!;
      const comment: Comment = {
        id: `c${Date.now()}`,
        taskId,
        author,
        content,
        createdAt: new Date().toISOString(),
      };
      db.comments = [...db.comments, comment];
      return comment;
    }
    const { data } = await api.post<Comment>(`/tasks/${taskId}/comments`, { content });
    return data;
  },
};
