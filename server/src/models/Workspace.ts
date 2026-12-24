import { model, Schema, type InferSchemaType } from "mongoose";
import { ROLES } from "./constants.js";
import { jsonTransform } from "./plugins.js";

const memberSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ROLES, default: "member", required: true },
  },
  { _id: false },
);

const workspaceSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 300 },
    color: { type: String, default: "#6366f1" },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    members: { type: [memberSchema], default: [] },
  },
  { timestamps: true },
);

// "Les workspaces dont je suis membre"
workspaceSchema.index({ "members.user": 1 });

jsonTransform(workspaceSchema);

export type WorkspaceDoc = InferSchemaType<typeof workspaceSchema>;
export const Workspace = model("Workspace", workspaceSchema);
