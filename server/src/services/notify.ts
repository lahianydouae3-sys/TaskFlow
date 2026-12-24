import type { Types } from "mongoose";
import { Notification, User, type NotificationType } from "../models/index.js";
import { emitToUser } from "./realtime.js";

type Id = Types.ObjectId | string;

interface NotifyInput {
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  dedupeKey?: string;
}

const PREF = {
  task_assigned: "assigned",
  comment: "comments",
  deadline: "deadlines",
  member_joined: "members",
} as const;

/** Crée une notification et la pousse en temps réel. Renvoie null si doublon ou désactivée. */
export async function notify(userId: Id, input: NotifyInput) {
  const user = await User.findById(userId).select("notificationPrefs").lean();
  if (user?.notificationPrefs?.[PREF[input.type]] === false) return null;
  try {
    const n = await Notification.create({ userId, ...input });
    emitToUser(userId, "notification:new", n.toJSON());
    return n;
  } catch (err) {
    if (typeof err === "object" && err && "code" in err && err.code === 11000) return null;
    throw err;
  }
}

/** Notifie plusieurs personnes (sans doublons, en excluant l'auteur de l'action). */
export async function notifyMany(userIds: Id[], exceptUserId: Id, input: NotifyInput) {
  const targets = [...new Set(userIds.map(String))].filter((id) => id !== String(exceptUserId));
  await Promise.all(targets.map((id) => notify(id, input)));
}
