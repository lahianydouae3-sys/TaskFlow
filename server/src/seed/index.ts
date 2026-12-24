import bcrypt from "bcryptjs";
import mongoose, { Types } from "mongoose";
import { connectDb, disconnectDb } from "../config/db.js";
import { env, isProd } from "../config/env.js";
import {
  Comment,
  Notification,
  Project,
  Task,
  User,
  Workspace,
  type NotificationType,
  type Role,
  type TaskPriority,
  type TaskStatus,
} from "../models/index.js";

// Données de démo (équivalent de client/src/mocks/data.ts) avec de vrais ObjectId.
// Dates relatives à aujourd'hui pour que Dashboard, calendrier et Gantt restent réalistes.
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000);

// Clés lisibles ("u1", "t4"…) → ObjectId stables pendant l'exécution.
const ids = new Map<string, Types.ObjectId>();
const oid = (key: string) => {
  if (!ids.has(key)) ids.set(key, new Types.ObjectId());
  return ids.get(key)!;
};

export const DEMO_PASSWORD = "Demo1234";

async function seed() {
  if (isProd) {
    throw new Error("Seed interdit en production (il vide la base).");
  }

  await connectDb();
  console.log(`🧹 Réinitialisation de la base « ${mongoose.connection.name} »…`);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.connection.models).map((m) => m.init()));

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // ── Utilisateurs ──────────────────────────────────────────────
  const users = [
    ["u1", "Sara Benali", "demo@taskflow.com", "Cheffe de projet", -120],
    ["u2", "Youssef El Amrani", "youssef@atlas.io", "Développeur front-end", -110],
    ["u3", "Lina Chraibi", "lina@atlas.io", "Designer UX/UI", -100],
    ["u4", "Omar Tazi", "omar@atlas.io", "Développeur back-end", -90],
    ["u5", "Nadia Berrada", "nadia@atlas.io", "Responsable marketing", -80],
  ] as const;
  await User.insertMany(
    users.map(([k, name, email, jobTitle, created]) => ({
      _id: oid(k), name, email, jobTitle, passwordHash, createdAt: day(created),
    })),
  );

  // ── Workspaces ────────────────────────────────────────────────
  const member = (k: string, role: Role) => ({ user: oid(k), role });
  await Workspace.insertMany([
    {
      _id: oid("w1"), name: "Agence Atlas", description: "Projets clients de l’agence",
      color: "#6366f1", ownerId: oid("u1"), createdAt: day(-100),
      members: [member("u1", "owner"), member("u2", "member"), member("u3", "member"), member("u4", "admin"), member("u5", "viewer")],
    },
    {
      _id: oid("w2"), name: "Projets personnels", description: "Idées et side projects",
      color: "#10b981", ownerId: oid("u1"), createdAt: day(-60),
      members: [member("u1", "owner")],
    },
  ]);

  // ── Projets ───────────────────────────────────────────────────
  const project = (
    k: string, w: string, name: string, description: string, color: string,
    status: "active" | "on_hold", start: number, end: number, members: string[],
  ) => ({
    _id: oid(k), workspaceId: oid(w), name, description, color, status,
    startDate: day(start), endDate: day(end), memberIds: members.map(oid), createdAt: day(start),
  });
  await Project.insertMany([
    project("p1", "w1", "Refonte site e-commerce", "Nouvelle vitrine et tunnel d’achat", "#6366f1", "active", -30, 25, ["u1", "u2", "u3", "u4"]),
    project("p2", "w1", "Application mobile", "App iOS et Android pour la livraison", "#0ea5e9", "active", -20, 60, ["u1", "u2", "u4"]),
    project("p3", "w1", "Campagne marketing Q1", "Lancement produit et réseaux sociaux", "#f59e0b", "on_hold", -10, 40, ["u1", "u5", "u3"]),
    project("p4", "w2", "Portfolio personnel", "Site portfolio pour les entretiens", "#10b981", "active", -15, 15, ["u1"]),
  ]);

  // ── Tâches ────────────────────────────────────────────────────
  let order = 0;
  const task = (
    k: string, p: string, title: string, status: TaskStatus, priority: TaskPriority,
    assignees: string[], start: number, due: number, labels: string[] = [],
    subtasks: [string, boolean][] = [],
  ) => ({
    _id: oid(k), projectId: oid(p), title, status, priority,
    assigneeIds: assignees.map(oid), labels,
    startDate: day(start), dueDate: day(due), order: order++,
    subtasks: subtasks.map(([title, done]) => ({ title, done })),
    createdAt: day(Math.min(start, -1)),
  });
  await Task.insertMany([
    task("t1", "p1", "Maquettes de la page d’accueil", "done", "high", ["u3"], -28, -20, ["design"]),
    task("t2", "p1", "Intégration du header et du menu", "done", "medium", ["u2"], -20, -14, ["front"]),
    task("t3", "p1", "Page catalogue produits", "in_progress", "high", ["u2"], -10, 4, ["front"],
      [["Grille de produits", true], ["Filtres et tri", false], ["Pagination", false]]),
    task("t4", "p1", "API panier et commandes", "in_progress", "urgent", ["u4"], -8, -1, ["back"]),
    task("t5", "p1", "Intégration du paiement", "todo", "urgent", ["u4", "u2"], 2, 12, ["back"]),
    task("t6", "p1", "Tests et recette", "todo", "medium", ["u1"], 14, 22, ["qa"]),
    task("t7", "p2", "Parcours d’inscription", "in_review", "medium", ["u3", "u2"], -6, 2, ["design"]),
    task("t8", "p2", "Écran de suivi de commande", "in_progress", "high", ["u2"], -4, 9, ["front"]),
    task("t9", "p2", "Notifications push", "todo", "low", ["u4"], 8, 20, ["back"]),
    task("t10", "p2", "Publication sur les stores", "todo", "medium", ["u1"], 40, 55),
    task("t11", "p2", "Authentification biométrique", "todo", "high", ["u4"], 10, 18, ["back"]),
    task("t12", "p3", "Plan de communication", "done", "medium", ["u5"], -9, -4),
    task("t13", "p3", "Création des visuels", "in_progress", "medium", ["u3", "u5"], -5, 6, ["design"]),
    task("t14", "p3", "Planning des publications", "todo", "low", ["u5"], 3, 15),
    task("t15", "p4", "Choisir le design du portfolio", "done", "low", ["u1"], -14, -10),
    task("t16", "p4", "Développer la page projets", "in_progress", "high", ["u1"], -6, 3, ["front"]),
    task("t17", "p4", "Rédiger les études de cas", "todo", "medium", ["u1"], 2, 10),
    task("t18", "p4", "Mise en ligne", "todo", "medium", ["u1"], 11, 14),
  ]);

  // ── Commentaires ──────────────────────────────────────────────
  const comment = (t: string, author: string, content: string, created: number) =>
    ({ taskId: oid(t), author: oid(author), content, createdAt: day(created) });
  await Comment.insertMany([
    comment("t3", "u3", "J’ai mis à jour la maquette du catalogue, vous pouvez attaquer l’intégration.", -3),
    comment("t3", "u2", "Parfait, je commence par la grille de produits.", -2),
    comment("t4", "u1", "Attention, cette tâche est en retard. Besoin d’aide ?", -1),
  ]);

  // ── Notifications (pour le compte démo) ───────────────────────
  const notif = (
    type: NotificationType, title: string, message: string, read: boolean, link: string, created: number,
  ) => ({ userId: oid("u1"), type, title, message, read, link, createdAt: day(created) });
  await Notification.insertMany([
    notif("deadline", "Tâche en retard", "« API panier et commandes » devait être terminée hier.", false, `/app/tasks/${oid("t4")}`, -0.04),
    notif("comment", "Nouveau commentaire", "Youssef a répondu sur « Page catalogue produits ».", false, `/app/tasks/${oid("t3")}`, -0.2),
    notif("task_assigned", "Tâche assignée", "Omar vous a assigné « Tests et recette ».", false, `/app/tasks/${oid("t6")}`, -0.6),
    notif("member_joined", "Nouveau membre", "Nadia Berrada a rejoint le workspace Agence Atlas.", true, "/app/team", -2),
    notif("deadline", "Échéance proche", "« Développer la page projets » est à rendre dans 3 jours.", true, `/app/tasks/${oid("t16")}`, -3),
    notif("comment", "Nouveau commentaire", "Lina a commenté « Page catalogue produits ».", true, `/app/tasks/${oid("t3")}`, -4),
  ]);

  const counts = await Promise.all(
    [User, Workspace, Project, Task, Comment, Notification].map(async (m) => `${m.modelName}: ${await m.countDocuments()}`),
  );
  console.log(`✅ Seed terminé (${env.NODE_ENV})\n   ${counts.join(" · ")}`);
  console.log(`\n🔑 Compte démo : demo@taskflow.com / ${DEMO_PASSWORD}`);
  console.log(`   (les autres comptes ont le même mot de passe)`);
}

seed()
  .catch((err) => {
    console.error("❌ Seed échoué :", err.message);
    process.exitCode = 1;
  })
  .finally(disconnectDb);
