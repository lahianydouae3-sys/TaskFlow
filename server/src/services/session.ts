import { User } from "../models/index.js";
import { verifyToken } from "../utils/jwt.js";

/** Id de l'utilisateur si le token est valide, non révoqué et le compte existe toujours. */
export async function userIdFromToken(token: unknown): Promise<string | null> {
  const payload = typeof token === "string" ? verifyToken(token) : null;
  if (!payload) return null;
  const user = await User.findById(payload.userId).select("+tokenVersion").lean();
  return user && (user.tokenVersion ?? 0) === payload.version ? payload.userId : null;
}
