import type { ErrorRequestHandler, RequestHandler } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { isProd } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";

export const notFound: RequestHandler = (req, _res, next) => {
  next(HttpError.notFound(`Route introuvable : ${req.method} ${req.originalUrl}`));
};

// Le front lit toujours `message` : tous les chemins d'erreur renvoient { message }.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message, errors: err.errors });
    return;
  }

  if (err instanceof ZodError) {
    const errors: Record<string, string> = {};
    for (const issue of err.issues) errors[issue.path.join(".")] ??= issue.message;
    res.status(400).json({ message: "Données invalides", errors });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ message: "Identifiant invalide" });
    return;
  }

  // Doublon sur un index unique (ex. e-mail) — filet de sécurité contre les courses.
  if (typeof err === "object" && err !== null && "code" in err && err.code === 11000) {
    res.status(409).json({ message: "Cet enregistrement existe déjà" });
    return;
  }

  // JSON mal formé (body-parser)
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ message: "JSON invalide" });
    return;
  }

  console.error(err);
  res.status(500).json({
    message: isProd ? "Erreur interne du serveur" : String(err?.message ?? err),
  });
};
