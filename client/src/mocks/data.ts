import type { Comment, Notification, Project, Task, User, Workspace } from "@/types";

// Données de démonstration (mode mock). Les dates sont relatives à aujourd'hui
// pour que le Dashboard, le calendrier et le Gantt restent réalistes.
const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString();

export const mockUsers: User[] = [
  { id: "u1", name: "Sara Benali", email: "demo@taskflow.com", jobTitle: "Cheffe de projet", createdAt: day(-120) },
  { id: "u2", name: "Youssef El Amrani", email: "youssef@atlas.io", jobTitle: "Développeur front-end", createdAt: day(-110) },
  { id: "u3", name: "Lina Chraibi", email: "lina@atlas.io", jobTitle: "Designer UX/UI", createdAt: day(-100) },
  { id: "u4", name: "Omar Tazi", email: "omar@atlas.io", jobTitle: "Développeur back-end", createdAt: day(-90) },
  { id: "u5", name: "Nadia Berrada", email: "nadia@atlas.io", jobTitle: "Responsable marketing", createdAt: day(-80) },
];

const u = (id: string) => mockUsers.find((x) => x.id === id)!;

export const mockWorkspaces: Workspace[] = [
  {
    id: "w1",
    name: "Agence Atlas",
    description: "Projets clients de l’agence",
    color: "#6366f1",
    ownerId: "u1",
    createdAt: day(-100),
    members: [
      { user: u("u1"), role: "owner" },
      { user: u("u2"), role: "member" },
      { user: u("u3"), role: "member" },
      { user: u("u4"), role: "admin" },
      { user: u("u5"), role: "viewer" },
    ],
  },
  {
    id: "w2",
    name: "Projets personnels",
    description: "Idées et side projects",
    color: "#10b981",
    ownerId: "u1",
    createdAt: day(-60),
    members: [{ user: u("u1"), role: "owner" }],
  },
];

export const mockProjects: Project[] = [
  { id: "p1", workspaceId: "w1", name: "Refonte site e-commerce", description: "Nouvelle vitrine et tunnel d’achat", color: "#6366f1", status: "active", startDate: day(-30), endDate: day(25), memberIds: ["u1", "u2", "u3", "u4"], createdAt: day(-30) },
  { id: "p2", workspaceId: "w1", name: "Application mobile", description: "App iOS et Android pour la livraison", color: "#0ea5e9", status: "active", startDate: day(-20), endDate: day(60), memberIds: ["u1", "u2", "u4"], createdAt: day(-20) },
  { id: "p3", workspaceId: "w1", name: "Campagne marketing Q1", description: "Lancement produit et réseaux sociaux", color: "#f59e0b", status: "on_hold", startDate: day(-10), endDate: day(40), memberIds: ["u1", "u5", "u3"], createdAt: day(-10) },
  { id: "p4", workspaceId: "w2", name: "Portfolio personnel", description: "Site portfolio pour les entretiens", color: "#10b981", status: "active", startDate: day(-15), endDate: day(15), memberIds: ["u1"], createdAt: day(-15) },
];

let order = 0;
const t = (
  id: string,
  projectId: string,
  title: string,
  status: Task["status"],
  priority: Task["priority"],
  assigneeIds: string[],
  start: number,
  due: number,
  labels: string[] = [],
): Task => ({
  id,
  projectId,
  title,
  status,
  priority,
  assigneeIds,
  labels,
  startDate: day(start),
  dueDate: day(due),
  order: order++,
  subtasks: [],
  createdAt: day(Math.min(start, -1)),
});

const withSubs = (task: Task, subs: [string, boolean][]): Task => ({
  ...task,
  subtasks: subs.map(([title, done], i) => ({ id: `${task.id}-s${i}`, title, done })),
});

export const mockTasks: Task[] = [
  t("t1", "p1", "Maquettes de la page d’accueil", "done", "high", ["u3"], -28, -20, ["design"]),
  t("t2", "p1", "Intégration du header et du menu", "done", "medium", ["u2"], -20, -14, ["front"]),
  withSubs(t("t3", "p1", "Page catalogue produits", "in_progress", "high", ["u2"], -10, 4, ["front"]), [["Grille de produits", true], ["Filtres et tri", false], ["Pagination", false]]),
  t("t4", "p1", "API panier et commandes", "in_progress", "urgent", ["u4"], -8, -1, ["back"]),
  t("t5", "p1", "Intégration du paiement", "todo", "urgent", ["u4", "u2"], 2, 12, ["back"]),
  t("t6", "p1", "Tests et recette", "todo", "medium", ["u1"], 14, 22, ["qa"]),
  t("t7", "p2", "Parcours d’inscription", "in_review", "medium", ["u3", "u2"], -6, 2, ["design"]),
  t("t8", "p2", "Écran de suivi de commande", "in_progress", "high", ["u2"], -4, 9, ["front"]),
  t("t9", "p2", "Notifications push", "todo", "low", ["u4"], 8, 20, ["back"]),
  t("t10", "p2", "Publication sur les stores", "todo", "medium", ["u1"], 40, 55),
  t("t11", "p2", "Authentification biométrique", "todo", "high", ["u4"], 10, 18, ["back"]),
  t("t12", "p3", "Plan de communication", "done", "medium", ["u5"], -9, -4),
  t("t13", "p3", "Création des visuels", "in_progress", "medium", ["u3", "u5"], -5, 6, ["design"]),
  t("t14", "p3", "Planning des publications", "todo", "low", ["u5"], 3, 15),
  t("t15", "p4", "Choisir le design du portfolio", "done", "low", ["u1"], -14, -10),
  t("t16", "p4", "Développer la page projets", "in_progress", "high", ["u1"], -6, 3, ["front"]),
  t("t17", "p4", "Rédiger les études de cas", "todo", "medium", ["u1"], 2, 10),
  t("t18", "p4", "Mise en ligne", "todo", "medium", ["u1"], 11, 14),
];

// Base en mémoire modifiable par les services (mode mock uniquement).
// Les modifications sont perdues au rechargement de la page.
export const mockComments: Comment[] = [
  { id: "c1", taskId: "t3", author: u("u3"), content: "J’ai mis à jour la maquette du catalogue, vous pouvez attaquer l’intégration.", createdAt: day(-3) },
  { id: "c2", taskId: "t3", author: u("u2"), content: "Parfait, je commence par la grille de produits.", createdAt: day(-2) },
  { id: "c3", taskId: "t4", author: u("u1"), content: "Attention, cette tâche est en retard. Besoin d’aide ?", createdAt: day(-1) },
];

export const mockNotifications: Notification[] = [
  { id: "n1", type: "task_assigned", title: "Nouvelle tâche assignée", message: "Lina Chraibi vous a assigné « Parcours d’inscription ».", read: false, link: "/app/tasks/t7", createdAt: day(-0.04) },
  { id: "n2", type: "comment", title: "Nouveau commentaire", message: "Youssef El Amrani a commenté « Page catalogue produits ».", read: false, link: "/app/tasks/t3", createdAt: day(-0.2) },
  { id: "n3", type: "deadline", title: "Échéance dépassée", message: "« API panier et commandes » était prévue hier.", read: false, link: "/app/tasks/t4", createdAt: day(-0.5) },
  { id: "n4", type: "deadline", title: "Échéance proche", message: "« Parcours d’inscription » est à rendre dans 2 jours.", read: true, link: "/app/tasks/t7", createdAt: day(-1) },
  { id: "n5", type: "member_joined", title: "Nouveau membre", message: "Nadia Berrada a rejoint le workspace Agence Atlas.", read: true, link: "/app/team", createdAt: day(-3) },
  { id: "n6", type: "comment", title: "Nouveau commentaire", message: "Sara Benali a commenté « API panier et commandes ».", read: true, link: "/app/tasks/t4", createdAt: day(-4) },
];

export const db = {
  notifications: [...mockNotifications],
  workspaces: [...mockWorkspaces],
  projects: [...mockProjects],
  tasks: [...mockTasks],
  comments: [...mockComments],
};
