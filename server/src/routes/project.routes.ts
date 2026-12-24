import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { Comment, Project, Task } from "../models/index.js";
import {
  CAN_MANAGE,
  assertAllMembers,
  loadProject,
  requireRole,
  workspaceIdsOf,
} from "../services/access.js";
import { emitToWorkspace } from "../services/realtime.js";
import { idSchema } from "../utils/objectId.js";

const router = Router();
router.use(requireAuth);

const projectSchema = z
  .object({
    workspaceId: idSchema,
    name: z.string().trim().min(2, "Au moins 2 caractères").max(80, "80 caractères maximum"),
    description: z.string().trim().max(500, "500 caractères maximum").optional(),
    status: z.enum(["active", "on_hold", "completed", "archived"]).default("active"),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide").default("#6366f1"),
    startDate: z.coerce.date({ error: "Date de début invalide" }),
    endDate: z.coerce.date({ error: "Date de fin invalide" }),
    memberIds: z.array(idSchema).default([]),
  })
  .refine((v) => v.endDate >= v.startDate, {
    path: ["endDate"],
    message: "La fin doit être après le début",
  });

router.get("/", async (req, res) => {
  const workspaceIds = await workspaceIdsOf(req.userId);
  const projects = await Project.find({ workspaceId: { $in: workspaceIds } }).sort({ createdAt: -1 });
  res.json(projects);
});

router.post("/", async (req, res) => {
  const body = projectSchema.parse(req.body);
  await requireRole(body.workspaceId, req.userId, CAN_MANAGE);
  const memberIds = [...new Set(body.memberIds)];
  await assertAllMembers(body.workspaceId, memberIds, "Membre du projet");

  const project = await Project.create({
    ...body,
    description: body.description || undefined,
    memberIds,
  });
  emitToWorkspace(project.workspaceId, "project:changed", { actorId: req.userId, projectId: project.id });
  res.status(201).json(project);
});

router.put("/:id", async (req, res) => {
  const body = projectSchema.parse(req.body);
  const { project } = await loadProject(req.params.id, req.userId, CAN_MANAGE);
  const memberIds = [...new Set(body.memberIds)];
  await assertAllMembers(project.workspaceId, memberIds, "Membre du projet");

  // Le projet ne change pas de workspace : `workspaceId` du body est ignoré.
  project.set({
    name: body.name,
    status: body.status,
    color: body.color,
    startDate: body.startDate,
    endDate: body.endDate,
    description: body.description || undefined,
    memberIds,
  });
  await project.save();
  emitToWorkspace(project.workspaceId, "project:changed", { actorId: req.userId, projectId: project.id });
  res.json(project);
});

router.delete("/:id", async (req, res) => {
  const { project } = await loadProject(req.params.id, req.userId, CAN_MANAGE);
  const taskIds = await Task.find({ projectId: project._id }).distinct("_id");
  await Comment.deleteMany({ taskId: { $in: taskIds } });
  await Task.deleteMany({ projectId: project._id });
  await project.deleteOne();
  emitToWorkspace(project.workspaceId, "project:changed", { actorId: req.userId, projectId: project.id });
  emitToWorkspace(project.workspaceId, "task:changed", { actorId: req.userId, projectId: project.id });
  res.status(204).end();
});

export default router;
