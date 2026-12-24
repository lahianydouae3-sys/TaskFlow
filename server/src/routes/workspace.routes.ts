import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { Comment, Project, Task, User, Workspace } from "../models/index.js";
import {
  CAN_MANAGE,
  OWNER_ONLY,
  loadWorkspace,
} from "../services/access.js";
import { notify, notifyMany } from "../services/notify.js";
import {
  emitToUser,
  emitToWorkspace,
  joinWorkspaceRoom,
  leaveWorkspaceRoom,
} from "../services/realtime.js";
import { HttpError } from "../utils/httpError.js";
import { toObjectId } from "../utils/objectId.js";

const router = Router();
router.use(requireAuth);

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide");
const workspaceSchema = z.object({
  name: z.string().trim().min(2, "Au moins 2 caractères").max(60, "60 caractères maximum"),
  description: z.string().trim().max(300, "300 caractères maximum").optional(),
  color: color.default("#6366f1"),
});
const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Adresse e-mail invalide")),
  role: z.enum(["admin", "member", "viewer"]).default("member"),
});
const roleSchema = z.object({ role: z.enum(["admin", "member", "viewer"]) });

router.get("/", async (req, res) => {
  const list = await Workspace.find({ "members.user": req.userId })
    .populate("members.user")
    .sort({ createdAt: -1 });
  res.json(list);
});

router.post("/", async (req, res) => {
  const body = workspaceSchema.parse(req.body);
  const ws = await Workspace.create({
    ...body,
    description: body.description || undefined,
    ownerId: req.userId,
    members: [{ user: req.userId, role: "owner" }],
  });
  await ws.populate("members.user");
  joinWorkspaceRoom(req.userId, ws.id);
  res.status(201).json(ws);
});

router.put("/:id", async (req, res) => {
  const body = workspaceSchema.parse(req.body);
  const { workspace } = await loadWorkspace(req.params.id, req.userId, CAN_MANAGE);
  workspace.name = body.name;
  workspace.color = body.color;
  workspace.set("description", body.description || undefined);
  await workspace.save();
  await workspace.populate("members.user");
  emitToWorkspace(workspace.id, "workspace:changed", { actorId: req.userId });
  res.json(workspace);
});

router.delete("/:id", async (req, res) => {
  const { workspace } = await loadWorkspace(req.params.id, req.userId, OWNER_ONLY);
  // Suppression en cascade : projets → tâches → commentaires.
  const projectIds = await Project.find({ workspaceId: workspace._id }).distinct("_id");
  const taskIds = await Task.find({ projectId: { $in: projectIds } }).distinct("_id");
  await Comment.deleteMany({ taskId: { $in: taskIds } });
  await Task.deleteMany({ projectId: { $in: projectIds } });
  await Project.deleteMany({ workspaceId: workspace._id });
  await workspace.deleteOne();
  emitToWorkspace(workspace.id, "workspace:changed", { actorId: req.userId });
  for (const m of workspace.members) leaveWorkspaceRoom(m.user, workspace.id);
  res.status(204).end();
});

// ── Membres ─────────────────────────────────────────────────────

// Ajoute un utilisateur existant (par e-mail). Pas d'invitation par e-mail pour l'instant.
router.post("/:id/members", async (req, res) => {
  const body = inviteSchema.parse(req.body);
  const { workspace } = await loadWorkspace(req.params.id, req.userId, CAN_MANAGE);

  const user = await User.findOne({ email: body.email });
  if (!user) {
    throw HttpError.notFound("Aucun compte avec cet e-mail. La personne doit d’abord s’inscrire.");
  }
  if (workspace.members.some((m) => String(m.user) === user.id)) {
    throw HttpError.conflict("Cette personne est déjà membre du workspace");
  }

  const existing = workspace.members.map((m) => m.user);
  workspace.members.push({ user: user._id, role: body.role });
  await workspace.save();
  await workspace.populate("members.user");

  const link = "/app/team";
  await Promise.all([
    notify(user._id, {
      type: "member_joined",
      title: "Nouveau workspace",
      message: `Vous avez été ajouté au workspace « ${workspace.name} ».`,
      link,
    }),
    notifyMany(existing, req.userId, {
      type: "member_joined",
      title: "Nouveau membre",
      message: `${user.name} a rejoint le workspace ${workspace.name}.`,
      link,
    }),
  ]);

  joinWorkspaceRoom(user.id, workspace.id);
  emitToUser(user.id, "workspace:changed", { actorId: req.userId });
  emitToWorkspace(workspace.id, "workspace:changed", { actorId: req.userId });
  res.status(201).json(workspace);
});

router.patch("/:id/members/:userId", async (req, res) => {
  const { role } = roleSchema.parse(req.body);
  const { workspace } = await loadWorkspace(req.params.id, req.userId, CAN_MANAGE);
  const target = workspace.members.find((m) => String(m.user) === req.params.userId);
  if (!target) throw HttpError.notFound("Membre introuvable");
  if (target.role === "owner") throw HttpError.forbidden("Le rôle du propriétaire ne peut pas être modifié");
  target.role = role;
  await workspace.save();
  await workspace.populate("members.user");
  emitToWorkspace(workspace.id, "workspace:changed", { actorId: req.userId });
  res.json(workspace);
});

// Retirer un membre (admin/owner) ou quitter le workspace (soi-même).
router.delete("/:id/members/:userId", async (req, res) => {
  const targetId = toObjectId(req.params.userId, "Utilisateur");
  const leaving = targetId.equals(req.userId);
  const { workspace } = await loadWorkspace(
    req.params.id,
    req.userId,
    leaving ? ["owner", "admin", "member", "viewer"] : CAN_MANAGE,
  );
  const target = workspace.members.find((m) => targetId.equals(m.user));
  if (!target) throw HttpError.notFound("Membre introuvable");
  if (target.role === "owner") throw HttpError.forbidden("Le propriétaire ne peut pas quitter le workspace");

  workspace.set("members", workspace.members.filter((m) => !targetId.equals(m.user)));
  await workspace.save();

  // Il ne doit plus apparaître comme membre de projet ni comme assigné.
  const projectIds = await Project.find({ workspaceId: workspace._id }).distinct("_id");
  await Project.updateMany({ workspaceId: workspace._id }, { $pull: { memberIds: targetId } });
  await Task.updateMany({ projectId: { $in: projectIds } }, { $pull: { assigneeIds: targetId } });

  leaveWorkspaceRoom(targetId, workspace.id);
  emitToUser(targetId, "workspace:changed", { actorId: req.userId });
  emitToWorkspace(workspace.id, "workspace:changed", { actorId: req.userId });
  res.status(204).end();
});

export default router;
