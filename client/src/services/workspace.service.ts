import { api, USE_MOCKS } from "@/lib/axios";
import { delay } from "@/mocks/delay";
import { db } from "@/mocks/data";
import { useAuthStore } from "@/store/auth.store";
import type { WorkspaceInput } from "@/schemas/workspace.schema";
import type { Workspace } from "@/types";

export const workspaceService = {
  async list(): Promise<Workspace[]> {
    if (USE_MOCKS) {
      await delay(300);
      return [...db.workspaces];
    }
    const { data } = await api.get<Workspace[]>("/workspaces");
    return data;
  },

  async create(input: WorkspaceInput): Promise<Workspace> {
    if (USE_MOCKS) {
      await delay(400);
      // Mock uniquement : le vrai serveur déduit le propriétaire du token.
      const owner = useAuthStore.getState().user!;
      const ws: Workspace = {
        id: `w${Date.now()}`,
        name: input.name,
        description: input.description,
        color: input.color,
        ownerId: owner.id,
        members: [{ user: owner, role: "owner" }],
        createdAt: new Date().toISOString(),
      };
      db.workspaces = [ws, ...db.workspaces];
      return ws;
    }
    const { data } = await api.post<Workspace>("/workspaces", input);
    return data;
  },

  async update(id: string, input: WorkspaceInput): Promise<Workspace> {
    if (USE_MOCKS) {
      await delay(400);
      const current = db.workspaces.find((w) => w.id === id)!;
      const next = { ...current, ...input };
      db.workspaces = db.workspaces.map((w) => (w.id === id ? next : w));
      return next;
    }
    const { data } = await api.put<Workspace>(`/workspaces/${id}`, input);
    return data;
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCKS) {
      await delay(400);
      const projectIds = db.projects.filter((p) => p.workspaceId === id).map((p) => p.id);
      db.tasks = db.tasks.filter((t) => !projectIds.includes(t.projectId));
      db.projects = db.projects.filter((p) => p.workspaceId !== id);
      db.workspaces = db.workspaces.filter((w) => w.id !== id);
      return;
    }
    await api.delete(`/workspaces/${id}`);
  },
};
