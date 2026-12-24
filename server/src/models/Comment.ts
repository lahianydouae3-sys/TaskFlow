import { model, Schema, type InferSchemaType } from "mongoose";
import { jsonTransform } from "./plugins.js";

const commentSchema = new Schema(
  {
    taskId: { type: Schema.Types.ObjectId, ref: "Task", required: true },
    // Peuplé en objet User côté API (le front attend `author: User`).
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  },
  { timestamps: true },
);

commentSchema.index({ taskId: 1, createdAt: 1 });

jsonTransform(commentSchema);

export type CommentDoc = InferSchemaType<typeof commentSchema>;
export const Comment = model("Comment", commentSchema);
