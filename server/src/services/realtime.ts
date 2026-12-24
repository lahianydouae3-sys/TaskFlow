import type { Server as HttpServer } from "node:http";
import type { Types } from "mongoose";
import { Server } from "socket.io";
import { env } from "../config/env.js";
import { userIdFromToken } from "./session.js";
import { workspaceIdsOf } from "./access.js";

let io: Server | null = null;
type Id = Types.ObjectId | string;

const userRoom = (id: Id) => `user:${id}`;
const wsRoom = (id: Id) => `ws:${id}`;

export function initRealtime(server: HttpServer) {
  io = new Server(server, { cors: { origin: env.CLIENT_URL, credentials: true } });

  // Authentification par JWT, envoyé dans `auth.token` à la connexion.
  io.use(async (socket, next) => {
    const userId = await userIdFromToken(socket.handshake.auth?.token).catch(() => null);
    if (!userId) return next(new Error("unauthorized"));
    socket.data.userId = userId;
    next();
  });

  io.on("connection", async (socket) => {
    const userId = socket.data.userId as string;
    socket.join(userRoom(userId));
    const workspaces = await workspaceIdsOf(userId);
    socket.join(workspaces.map(wsRoom));
  });

  return io;
}

export function closeRealtime() {
  io?.close();
  io = null;
}

// Les helpers ne font rien si Socket.io n'est pas initialisé (scripts, seed…).
export const emitToUser = (userId: Id, event: string, payload: object) => {
  io?.to(userRoom(userId)).emit(event, payload);
};

export const emitToWorkspace = (workspaceId: Id, event: string, payload: object) => {
  io?.to(wsRoom(workspaceId)).emit(event, payload);
};

export const disconnectUser = (userId: Id) => {
  io?.in(userRoom(userId)).disconnectSockets(true);
};

export const joinWorkspaceRoom = (userId: Id, workspaceId: Id) => {
  io?.in(userRoom(userId)).socketsJoin(wsRoom(workspaceId));
};

export const leaveWorkspaceRoom = (userId: Id, workspaceId: Id) => {
  io?.in(userRoom(userId)).socketsLeave(wsRoom(workspaceId));
};
