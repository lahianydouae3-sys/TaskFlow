import { useProjects } from "./useProjects";
import { useWorkspaces } from "./useWorkspaces";
import type { User } from "@/types";

// Membres d'un projet = membres de son workspace présents dans project.memberIds.
export function useProjectMembers(projectId?: string): User[] {
  const projects = useProjects();
  const workspaces = useWorkspaces();
  const project = projects.data?.find((p) => p.id === projectId);
  const ws = workspaces.data?.find((w) => w.id === project?.workspaceId);
  return (ws?.members ?? [])
    .filter((m) => project?.memberIds.includes(m.user.id))
    .map((m) => m.user);
}
