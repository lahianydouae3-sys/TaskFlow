import { api, USE_MOCKS } from "@/lib/axios";
import { delay } from "@/mocks/delay";
import { db } from "@/mocks/data";
import type { Project, Role, Task, User } from "@/types";

export interface SearchMember {
  user: User;
  role: Role;
  workspaceId: string;
  workspaceName: string;
}

export interface SearchResults {
  projects: Project[];
  tasks: Task[];
  members: SearchMember[];
}

const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const searchService = {
  async search(query: string): Promise<SearchResults> {
    if (USE_MOCKS) {
      await delay(200);
      const q = norm(query.trim());
      const has = (...values: (string | undefined)[]) =>
        values.some((v) => v && norm(v).includes(q));
      return {
        projects: db.projects.filter((p) => has(p.name, p.description)),
        tasks: db.tasks.filter((t) => has(t.title, t.description, t.labels.join(" "))),
        members: db.workspaces.flatMap((w) =>
          w.members
            .filter((m) => has(m.user.name, m.user.email, m.user.jobTitle))
            .map((m) => ({ user: m.user, role: m.role, workspaceId: w.id, workspaceName: w.name })),
        ),
      };
    }
    const { data } = await api.get<SearchResults>("/search", { params: { q: query } });
    return data;
  },
};
