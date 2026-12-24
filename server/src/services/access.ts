import type { Types } from "mongoose";
import { Project, Task, Workspace, type Role } from "../models/index.js";
import { HttpError } from "../utils/httpError.js";
import { toObjectId } from "../utils/objectId.js";

// Qui a le droit de quoi (au sein d'un workspace)
export const ALL_ROLES: readonly Role[] = ["owner", "admin", "member", "viewer"];
export const CAN_EDIT: readonly Role[] = ["owner", "admin", "member"]; // tâches, commentaires
export const CAN_MANAGE: readonly Role[] = ["owner", "admin"]; // projets, membres, workspace
export const OWNER_ONLY: readonly Role[] = ["owner"];

type Id = Types.ObjectId | string;

export async function workspaceIdsOf(userId: Id): Promise<Types.ObjectId[]> {
  const list = await Workspace.find({ "members.user": userId }).select("_id").lean();
  return list.map((w) => w._id);
}

export async function roleIn(workspaceId: Id, userId: Id): Promise<Role | null> {
  const ws = await Workspace.findOne(
    { _id: workspaceId, "members.user": userId },
    { "members.$": 1 },
  ).lean();
  return (ws?.members?.[0]?.role as Role | undefined) ?? null;
}

// 404 si l'utilisateur n'est pas membre (on ne révèle pas l'existence), 403 si droits insuffisants.
export async function requireRole(workspaceId: Id, userId: Id, allowed: readonly Role[]): Promise<Role> {
  const role = await roleIn(workspaceId, userId);
  if (!role) throw HttpError.notFound("Workspace introuvable");
  if (!allowed.includes(role)) throw HttpError.forbidden("Vous n’avez pas les droits nécessaires");
  return role;
}

export async function loadWorkspace(id: string, userId: Id, allowed: readonly Role[]) {
  const workspace = await Workspace.findById(toObjectId(id, "Workspace"));
  if (!workspace) throw HttpError.notFound("Workspace introuvable");
  const role = await requireRole(workspace._id, userId, allowed);
  return { workspace, role };
}

export async function loadProject(id: string, userId: Id, allowed: readonly Role[]) {
  const project = await Project.findById(toObjectId(id, "Projet"));
  if (!project) throw HttpError.notFound("Projet introuvable");
  const role = await requireRole(project.workspaceId, userId, allowed);
  return { project, role };
}

export async function loadTask(id: string, userId: Id, allowed: readonly Role[]) {
  const task = await Task.findById(toObjectId(id, "Tâche"));
  if (!task) throw HttpError.notFound("Tâche introuvable");
  const project = await Project.findById(task.projectId);
  if (!project) throw HttpError.notFound("Projet introuvable");
  const role = await requireRole(project.workspaceId, userId, allowed);
  return { task, project, role };
}

/** Ids des membres d'un workspace (pour valider assignations / membres de projet). */
export async function memberIdsOf(workspaceId: Id): Promise<Set<string>> {
  const ws = await Workspace.findById(workspaceId).select("members.user").lean();
  return new Set((ws?.members ?? []).map((m) => String(m.user)));
}

export async function assertAllMembers(workspaceId: Id, userIds: string[], label: string) {
  const members = await memberIdsOf(workspaceId);
  const outsider = userIds.find((id) => !members.has(id));
  if (outsider) throw HttpError.badRequest(`${label} : l’utilisateur doit être membre du workspace`);
}
