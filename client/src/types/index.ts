export type ID = string;

export type Role = "owner" | "admin" | "member" | "viewer";
export type TaskStatus = "todo" | "in_progress" | "in_review" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type ProjectStatus = "active" | "on_hold" | "completed" | "archived";

export interface User {
  id: ID;
  name: string;
  email: string;
  avatarUrl?: string;
  jobTitle?: string;
  notificationPrefs?: { assigned: boolean; comments: boolean; deadlines: boolean; members: boolean };
  createdAt: string;
}

export interface Member {
  user: User;
  role: Role;
  pending?: boolean; // invitation envoyée, pas encore acceptée
}

export interface Workspace {
  id: ID;
  name: string;
  description?: string;
  color: string;
  ownerId: ID;
  members: Member[];
  createdAt: string;
}

export interface Project {
  id: ID;
  workspaceId: ID;
  name: string;
  description?: string;
  color: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  memberIds: ID[];
  createdAt: string;
}

export interface Subtask {
  id: ID;
  title: string;
  done: boolean;
}

export interface Comment {
  id: ID;
  taskId: ID;
  author: User;
  content: string;
  createdAt: string;
}

export interface Task {
  id: ID;
  projectId: ID;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeIds: ID[];
  labels: string[];
  startDate?: string;
  dueDate?: string;
  order: number;
  subtasks: Subtask[];
  createdAt: string;
}

export type NotificationType =
  | "task_assigned"
  | "comment"
  | "deadline"
  | "member_joined";

export interface Notification {
  id: ID;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}
