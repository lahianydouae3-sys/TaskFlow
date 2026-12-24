import { model, Schema, type InferSchemaType } from "mongoose";
import { jsonTransform } from "./plugins.js";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select:false → jamais renvoyé sauf demande explicite (.select("+passwordHash"))
    passwordHash: { type: String, required: true, select: false },
    avatarUrl: { type: String },
    jobTitle: { type: String, trim: true, maxlength: 80 },
    notificationPrefs: {
      assigned: { type: Boolean, default: true },
      comments: { type: Boolean, default: true },
      deadlines: { type: Boolean, default: true },
      members: { type: Boolean, default: true },
    },
    // Incrémenté à chaque changement de mot de passe : invalide les anciens tokens.
    tokenVersion: { type: Number, default: 0, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true },
);

jsonTransform(userSchema, ["passwordHash", "tokenVersion", "resetTokenHash", "resetTokenExpires"]);

export type UserDoc = InferSchemaType<typeof userSchema>;
export const User = model("User", userSchema);
