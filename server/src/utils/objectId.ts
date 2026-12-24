import { Types } from "mongoose";
import { z } from "zod";
import { HttpError } from "./httpError.js";

export const isId = (v: unknown): v is string =>
  typeof v === "string" && /^[a-f0-9]{24}$/i.test(v);

export function toObjectId(v: unknown, label = "Identifiant"): Types.ObjectId {
  if (!isId(v)) throw HttpError.badRequest(`${label} invalide`);
  return new Types.ObjectId(v);
}

// Schéma zod pour un id Mongo reçu dans un body.
export const idSchema = z.string().regex(/^[a-f0-9]{24}$/i, "Identifiant invalide");
