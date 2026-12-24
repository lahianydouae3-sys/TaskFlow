import { model, Schema, type InferSchemaType } from "mongoose";
import { PROJECT_STATUSES } from "./constants.js";
import { jsonTransform } from "./plugins.js";

const projectSchema = new Schema(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500 },
    color: { type: String, default: "#6366f1" },
    status: { type: String, enum: PROJECT_STATUSES, default: "active" },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    memberIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true },
);

projectSchema.index({ memberIds: 1 });

jsonTransform(projectSchema);

export type ProjectDoc = InferSchemaType<typeof projectSchema>;
export const Project = model("Project", projectSchema);
