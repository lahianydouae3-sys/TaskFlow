import { model, Schema, type InferSchemaType } from "mongoose";
import { NOTIFICATION_TYPES } from "./constants.js";
import { jsonTransform } from "./plugins.js";

const notificationSchema = new Schema(
  {
    // Destinataire : jamais exposé au front (chaque utilisateur ne voit que les siennes).
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, maxlength: 120 },
    message: { type: String, required: true, maxlength: 400 },
    read: { type: Boolean, default: false },
    link: { type: String },
    // Évite d'envoyer deux fois le même rappel (ex. échéance d'une tâche).
    dedupeKey: { type: String },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ dedupeKey: 1 }, { unique: true, sparse: true });

jsonTransform(notificationSchema, ["userId", "dedupeKey"]);

export type NotificationDoc = InferSchemaType<typeof notificationSchema>;
export const Notification = model("Notification", notificationSchema);
