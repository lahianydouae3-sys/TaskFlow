// Mêmes valeurs que client/src/types/index.ts : c'est le contrat avec le front.
export const ROLES = ["owner", "admin", "member", "viewer"] as const;
export const TASK_STATUSES = ["todo", "in_progress", "in_review", "done"] as const;
export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export const PROJECT_STATUSES = ["active", "on_hold", "completed", "archived"] as const;
export const NOTIFICATION_TYPES = ["task_assigned", "comment", "deadline", "member_joined"] as const;

export type Role = (typeof ROLES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
