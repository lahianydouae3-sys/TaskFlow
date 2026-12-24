import { api, USE_MOCKS } from "@/lib/axios";
import { delay } from "@/mocks/delay";
import { db, mockUsers } from "@/mocks/data";
import type { InviteInput } from "@/schemas/member.schema";
import type { Role } from "@/types";

export const memberService = {
  async invite(workspaceId: string, input: InviteInput): Promise<void> {
    if (USE_MOCKS) {
      await delay(400);
      const ws = db.workspaces.find((w) => w.id === workspaceId)!;
      const email = input.email.toLowerCase();
      if (ws.members.some((m) => m.user.email.toLowerCase() === email)) {
        throw new Error("Cette personne est déjà membre du workspace");
      }
      const known = mockUsers.find((u) => u.email.toLowerCase() === email);
      const user = known ?? {
        id: `u${Date.now()}`,
        name: email.split("@")[0]!,
        email,
        createdAt: new Date().toISOString(),
      };
      const members = [...ws.members, { user, role: input.role, pending: !known }];
      db.workspaces = db.workspaces.map((w) => (w.id === workspaceId ? { ...w, members } : w));
      return;
    }
    await api.post(`/workspaces/${workspaceId}/members`, input);
  },

  async updateRole(workspaceId: string, userId: string, role: Role): Promise<void> {
    if (USE_MOCKS) {
      await delay(250);
      db.workspaces = db.workspaces.map((w) =>
        w.id === workspaceId
          ? { ...w, members: w.members.map((m) => (m.user.id === userId ? { ...m, role } : m)) }
          : w,
      );
      return;
    }
    await api.patch(`/workspaces/${workspaceId}/members/${userId}`, { role });
  },

  async remove(workspaceId: string, userId: string): Promise<void> {
    if (USE_MOCKS) {
      await delay(300);
      db.workspaces = db.workspaces.map((w) =>
        w.id === workspaceId ? { ...w, members: w.members.filter((m) => m.user.id !== userId) } : w,
      );
      // Retire aussi le membre des projets et tâches de ce workspace.
      const projectIds = db.projects.filter((p) => p.workspaceId === workspaceId).map((p) => p.id);
      db.projects = db.projects.map((p) =>
        p.workspaceId === workspaceId ? { ...p, memberIds: p.memberIds.filter((id) => id !== userId) } : p,
      );
      db.tasks = db.tasks.map((t) =>
        projectIds.includes(t.projectId) ? { ...t, assigneeIds: t.assigneeIds.filter((id) => id !== userId) } : t,
      );
      return;
    }
    await api.delete(`/workspaces/${workspaceId}/members/${userId}`);
  },
};
