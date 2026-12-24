import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export function signToken(userId: string, version = 0): string {
  return jwt.sign({ v: version }, env.JWT_SECRET, {
    subject: userId,
    algorithm: "HS256",
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

/** Renvoie l'id et la version si le token est valide, sinon null. */
export function verifyToken(token: string): { userId: string; version: number } | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof payload !== "object" || !payload.sub) return null;
    return { userId: String(payload.sub), version: Number(payload.v ?? 0) };
  } catch {
    return null;
  }
}
