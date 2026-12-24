import type { RequestHandler } from "express";
import { userIdFromToken } from "../services/session.js";
import { HttpError } from "../utils/httpError.js";

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  const userId = await userIdFromToken(token);
  if (!userId) throw HttpError.unauthorized("Session expirée, veuillez vous reconnecter");

  req.userId = userId;
  next();
};
