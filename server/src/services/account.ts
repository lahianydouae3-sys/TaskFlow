import { Comment, Notification, Project, Task, User, Workspace } from "../models/index.js";
import { HttpError } from "../utils/httpError.js";
import { disconnectUser, emitToWorkspace } from "./realtime.js";

export async function deleteAccount(userId: string): Promise<void> {
  const owned = await Workspace.find({ ownerId: userId });
  // On ne supprime jamais le travail des autres sans qu'on le demande explicitement.
  const shared = owned.find((w) => w.members.length > 1);
  if (shared) {
    throw HttpError.badRequest(
      `Retirez d’abord les membres de « ${shared.name} » ou supprimez ce workspace.`,
    );
  }

  const projectIds = await Project.find({ workspaceId: { $in: owned.map((w) => w._id) } }).distinct("_id");
  const taskIds = await Task.find({ projectId: { $in: projectIds } }).distinct("_id");
  await Comment.deleteMany({ $or: [{ taskId: { $in: taskIds } }, { author: userId }] });
  await Task.deleteMany({ _id: { $in: taskIds } });
  await Project.deleteMany({ _id: { $in: projectIds } });
  await Workspace.deleteMany({ ownerId: userId });

  const joined = await Workspace.find({ "members.user": userId }).distinct("_id");
  await Workspace.updateMany({ _id: { $in: joined } }, { $pull: { members: { user: userId } } });
  await Project.updateMany({ memberIds: userId }, { $pull: { memberIds: userId } });
  await Task.updateMany({ assigneeIds: userId }, { $pull: { assigneeIds: userId } });
  await Notification.deleteMany({ userId });
  await User.deleteOne({ _id: userId });

  disconnectUser(userId);
  for (const id of joined) emitToWorkspace(id, "workspace:changed", { actorId: userId });
}
