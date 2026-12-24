import type { ProjectStatus, Role, TaskPriority, TaskStatus } from "@/types";

export const statusLabels: Record<TaskStatus, string> = {
  todo: "À faire",
  in_progress: "En cours",
  in_review: "En revue",
  done: "Terminé",
};

export const statusColors: Record<TaskStatus, string> = {
  todo: "#94a3b8",
  in_progress: "#6366f1",
  in_review: "#f59e0b",
  done: "#10b981",
};

export const priorityLabels: Record<TaskPriority, string> = {
  low: "Basse",
  medium: "Moyenne",
  high: "Haute",
  urgent: "Urgente",
};

export const priorityTones: Record<
  TaskPriority,
  "slate" | "blue" | "amber" | "red"
> = {
  low: "slate",
  medium: "blue",
  high: "amber",
  urgent: "red",
};

export const projectStatusLabels: Record<ProjectStatus, string> = {
  active: "Actif",
  on_hold: "En pause",
  completed: "Terminé",
  archived: "Archivé",
};

export const roleLabels: Record<Role, string> = {
  owner: "Propriétaire",
  admin: "Admin",
  member: "Membre",
  viewer: "Lecteur",
};

export const roleTones: Record<Role, "indigo" | "blue" | "slate" | "amber"> = {
  owner: "indigo",
  admin: "blue",
  member: "slate",
  viewer: "amber",
};
