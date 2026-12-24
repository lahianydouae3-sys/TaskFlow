import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import {
  Comment,
  Project,
  Task,
  TASK_PRIORITIES,
  TASK_STATUSES,
  User,
  type TaskStatus,
} from "../models/index.js";
import {
  ALL_ROLES,
  CAN_EDIT,
  assertAllMembers,
  loadProject,
  loadTask,
  workspaceIdsOf,
} from "../services/access.js";
import { notifyMany } from "../services/notify.js";
import { emitToWorkspace } from "../services/realtime.js";
import { idSchema, isId, toObjectId } from "../utils/objectId.js";

const router = Router();
router.use(requireAuth);

// "" et null veulent dire « pas de date » ; une chaîne vide ne doit pas devenir 1970.
const optDate = z.preprocess(
  (v) => (v === "" ? null : v),
  z.coerce.date({ error: "Date invalide" }).nullable().optional(),
);
const title = z.string().trim().min(1, "Titre requis").max(200, "200 caractères maximum");
const description = z.string().trim().max(5000, "5000 caractères maximum");
const labels = z.array(z.string().trim().min(1).max(30)).max(20);
const subtask = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1).max(200),
  done: z.boolean().default(false),
});

const createSchema = z.object({
  projectId: idSchema,
  title,
  description: description.nullable().optional(),
  status: z.enum(TASK_STATUSES).default("todo"),
  priority: z.enum(TASK_PRIORITIES).default("medium"),
  assigneeIds: z.array(idSchema).default([]),
  labels: labels.default([]),
  startDate: optDate,
  dueDate: optDate,
});

// Pas de `.default()` ici : sur un PATCH, un champ absent ne doit rien modifier.
const patchSchema = z.object({
  title: title.optional(),
  description: description.nullable().optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  assigneeIds: z.array(idSchema).optional(),
  labels: labels.optional(),
  startDate: optDate,
  dueDate: optDate,
  subtasks: z.array(subtask).max(100).optional(),
});

const moveSchema = z.object({
  status: z.enum(TASK_STATUSES),
  index: z.number().int().min(0),
});

const nextOrder = async (projectId: Types.ObjectId, status: TaskStatus) => {
  const last = await Task.findOne({ projectId, status }).sort({ order: -1 }).select("order").lean();
  return last ? last.order + 1 : 0;
};

const renumber = async (projectId: Types.ObjectId, status: TaskStatus) => {
  const column = await Task.find({ projectId, status }).sort({ order: 1 }).select("_id").lean();
  if (column.length === 0) return;
  await Task.bulkWrite(
    column.map((t, order) => ({ updateOne: { filter: { _id: t._id }, update: { $set: { order } } } })),
  );
};

const changed = (workspaceId: Types.ObjectId, actorId: string, projectId: Types.ObjectId, taskId: string) =>
  emitToWorkspace(workspaceId, "task:changed", { actorId, projectId: String(projectId), taskId });

const taskLink = (id: string) => `/app/tasks/${id}`;

// ── Tâches ──────────────────────────────────────────────────────

router.get("/", async (req, res) => {
  const workspaceIds = await workspaceIdsOf(req.userId);
  const filter: Record<string, unknown> = {
    workspaceId: { $in: workspaceIds },
  };
  if (typeof req.query.projectId === "string") {
    filter._id = toObjectId(req.query.projectId, "Projet");
  }
  const projectIds = await Project.find(filter).distinct("_id");
  const tasks = await Task.find({ projectId: { $in: projectIds } }).sort({ order: 1, createdAt: 1 });
  res.json(tasks);
});

router.post("/", async (req, res) => {
  const body = createSchema.parse(req.body);
  const { project } = await loadProject(body.projectId, req.userId, CAN_EDIT);
  const assigneeIds = [...new Set(body.assigneeIds)];
  await assertAllMembers(project.workspaceId, assigneeIds, "Assigné");

  const task = await Task.create({
    ...body,
    description: body.description || undefined,
    startDate: body.startDate ?? undefined,
    dueDate: body.dueDate ?? undefined,
    assigneeIds,
    order: await nextOrder(project._id, body.status),
  });

  const actor = await User.findById(req.userId).select("name");
  await notifyMany(assigneeIds, req.userId, {
    type: "task_assigned",
    title: "Tâche assignée",
    message: `${actor?.name ?? "Quelqu’un"} vous a assigné « ${task.title} ».`,
    link: taskLink(task.id),
  });

  changed(project.workspaceId, req.userId, project._id, task.id);
  res.status(201).json(task);
});

router.get("/:id", async (req, res) => {
  const { task } = await loadTask(req.params.id, req.userId, ALL_ROLES);
  res.json(task);
});

router.patch("/:id", async (req, res) => {
  const body = patchSchema.parse(req.body);
  const { task, project } = await loadTask(req.params.id, req.userId, CAN_EDIT);

  if (body.title !== undefined) task.title = body.title;
  if (body.priority !== undefined) task.priority = body.priority;
  if (body.labels !== undefined) task.set("labels", body.labels);
  if (body.description !== undefined) task.set("description", body.description || undefined);
  if (body.startDate !== undefined) task.set("startDate", body.startDate ?? undefined);
  if (body.dueDate !== undefined) task.set("dueDate", body.dueDate ?? undefined);

  // Changement de colonne par formulaire : la tâche va en bas de la nouvelle colonne.
  const oldStatus = task.status;
  if (body.status !== undefined && body.status !== oldStatus) {
    task.status = body.status;
    task.order = await nextOrder(task.projectId, body.status);
  }

  // Les sous-tâches créées côté front ont un id temporaire (« s1734… ») : on ne garde
  // que les ObjectId valides, les autres reçoivent un vrai id.
  if (body.subtasks !== undefined) {
    task.set(
      "subtasks",
      body.subtasks.map((s) => ({
        _id: s.id && isId(s.id) ? new Types.ObjectId(s.id) : new Types.ObjectId(),
        title: s.title,
        done: s.done,
      })),
    );
  }

  let added: string[] = [];
  if (body.assigneeIds !== undefined) {
    const next = [...new Set(body.assigneeIds)];
    await assertAllMembers(project.workspaceId, next, "Assigné");
    const before = new Set(task.assigneeIds.map(String));
    added = next.filter((id) => !before.has(id));
    task.set("assigneeIds", next);
  }

  await task.save();
  if (task.status !== oldStatus) await renumber(task.projectId, oldStatus);

  if (added.length) {
    const actor = await User.findById(req.userId).select("name");
    await notifyMany(added, req.userId, {
      type: "task_assigned",
      title: "Tâche assignée",
      message: `${actor?.name ?? "Quelqu’un"} vous a assigné « ${task.title} ».`,
      link: taskLink(task.id),
    });
  }

  changed(project.workspaceId, req.userId, project._id, task.id);
  res.json(task);
});

// Kanban : place la tâche dans une colonne à une position donnée et renumérote.
router.patch("/:id/move", async (req, res) => {
  const { status, index } = moveSchema.parse(req.body);
  const { task, project } = await loadTask(req.params.id, req.userId, CAN_EDIT);
  const oldStatus = task.status;

  const others = await Task.find({ projectId: task.projectId, status, _id: { $ne: task._id } })
    .sort({ order: 1 })
    .select("_id")
    .lean();
  const ids = others.map((t) => t._id);
  ids.splice(Math.min(index, ids.length), 0, task._id);

  await Task.bulkWrite(
    ids.map((id, order) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: id.equals(task._id) ? { status, order } : { order } },
      },
    })),
  );
  if (status !== oldStatus) await renumber(task.projectId, oldStatus);

  changed(project.workspaceId, req.userId, project._id, task.id);
  res.status(204).end();
});

router.delete("/:id", async (req, res) => {
  const { task, project } = await loadTask(req.params.id, req.userId, CAN_EDIT);
  await Comment.deleteMany({ taskId: task._id });
  await task.deleteOne();
  await renumber(task.projectId, task.status);
  changed(project.workspaceId, req.userId, project._id, task.id);
  res.status(204).end();
});

// ── Commentaires ────────────────────────────────────────────────

router.get("/:id/comments", async (req, res) => {
  const { task } = await loadTask(req.params.id, req.userId, ALL_ROLES);
  const comments = await Comment.find({ taskId: task._id }).sort({ createdAt: 1 }).populate("author");
  res.json(comments);
});

router.post("/:id/comments", async (req, res) => {
  const { content } = z
    .object({ content: z.string().trim().min(1, "Commentaire vide").max(2000, "2000 caractères maximum") })
    .parse(req.body);
  const { task, project } = await loadTask(req.params.id, req.userId, CAN_EDIT);

  const comment = await Comment.create({ taskId: task._id, author: req.userId, content });
  await comment.populate("author");

  const author = comment.author as unknown as { name: string };
  await notifyMany(task.assigneeIds, req.userId, {
    type: "comment",
    title: "Nouveau commentaire",
    message: `${author.name} a commenté « ${task.title} ».`,
    link: taskLink(task.id),
  });

  emitToWorkspace(project.workspaceId, "comment:created", {
    actorId: req.userId,
    taskId: task.id,
  });
  res.status(201).json(comment);
});

export default router;
