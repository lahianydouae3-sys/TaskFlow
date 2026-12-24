import { api, USE_MOCKS } from "@/lib/axios";
import { delay } from "@/mocks/delay";
import { db } from "@/mocks/data";
import type { ProjectInput } from "@/schemas/project.schema";
import type { Project } from "@/types";

const toIso = (date: string) => new Date(date).toISOString();

export const projectService = {
  async list(): Promise<Project[]> {
    if (USE_MOCKS) {
      await delay(300);
      return [...db.projects];
    }
    const { data } = await api.get<Project[]>("/projects");
    return data;
  },

  async create(input: ProjectInput): Promise<Project> {
    if (USE_MOCKS) {
      await delay(400);
      const project: Project = {
        id: `p${Date.now()}`,
        ...input,
        startDate: toIso(input.startDate),
        endDate: toIso(input.endDate),
        createdAt: new Date().toISOString(),
      };
      db.projects = [project, ...db.projects];
      return project;
    }
    const { data } = await api.post<Project>("/projects", input);
    return data;
  },

  async update(id: string, input: ProjectInput): Promise<Project> {
    if (USE_MOCKS) {
      await delay(400);
      const current = db.projects.find((p) => p.id === id)!;
      const next: Project = {
        ...current,
        ...input,
        startDate: toIso(input.startDate),
        endDate: toIso(input.endDate),
      };
      db.projects = db.projects.map((p) => (p.id === id ? next : p));
      return next;
    }
    const { data } = await api.put<Project>(`/projects/${id}`, input);
    return data;
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCKS) {
      await delay(400);
      db.tasks = db.tasks.filter((t) => t.projectId !== id);
      db.projects = db.projects.filter((p) => p.id !== id);
      return;
    }
    await api.delete(`/projects/${id}`);
  },
};
