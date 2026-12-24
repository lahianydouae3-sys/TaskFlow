import { model, Schema, type InferSchemaType } from "mongoose";
import { TASK_PRIORITIES, TASK_STATUSES } from "./constants.js";
import { jsonTransform } from "./plugins.js";

const subtaskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    done: { type: Boolean, default: false },
  },
  // Pas de timestamps sur les sous-tâches ; l'`id` vient du _id auto.
  {},
);
jsonTransform(subtaskSchema);

const taskSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 5000 },
    status: { type: String, enum: TASK_STATUSES, default: "todo" },
    priority: { type: String, enum: TASK_PRIORITIES, default: "medium" },
    assigneeIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
    labels: [{ type: String, trim: true, maxlength: 30 }],
    startDate: { type: Date },
    dueDate: { type: Date },
    order: { type: Number, default: 0 },
    subtasks: { type: [subtaskSchema], default: [] },
  },
  { timestamps: true },
);

// Colonnes du Kanban : tâches d'un projet par statut, triées.
taskSchema.index({ projectId: 1, status: 1, order: 1 });
// "Mes tâches" (dashboard, équipe)
taskSchema.index({ assigneeIds: 1 });

jsonTransform(taskSchema);

export type TaskDoc = InferSchemaType<typeof taskSchema>;
export const Task = model("Task", taskSchema);
