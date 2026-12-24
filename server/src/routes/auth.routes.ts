import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { env } from "../config/env.js";
import { User } from "../models/index.js";
import { deleteAccount } from "../services/account.js";
import { sendPasswordReset } from "../services/mail.js";
import { disconnectUser } from "../services/realtime.js";
import { HttpError } from "../utils/httpError.js";
import { signToken } from "../utils/jwt.js";

const router = Router();
const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

const BCRYPT_COST = 12;
// Hash factice : on compare toujours, même si l'e-mail n'existe pas, pour ne pas
// révéler (par le temps de réponse) quels comptes existent.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_COST);

const email = z.string().trim().toLowerCase().pipe(z.email("Adresse e-mail invalide"));
const newPassword = z
  .string()
  .min(8, "Au moins 8 caractères")
  .max(72, "72 caractères maximum")
  .regex(/[A-Z]/, "Au moins une majuscule")
  .regex(/[0-9]/, "Au moins un chiffre");

const registerSchema = z.object({
  name: z.string().trim().min(2, "Au moins 2 caractères").max(60, "60 caractères maximum"),
  email,
  password: newPassword,
});
const loginSchema = z.object({ email, password: z.string().min(1, "Mot de passe requis") });
const profileSchema = z.object({
  name: z.string().trim().min(2, "Au moins 2 caractères").max(60, "60 caractères maximum"),
  jobTitle: z.string().trim().max(80, "80 caractères maximum").optional(),
});
const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Mot de passe actuel requis"),
  newPassword,
});

router.post("/register", authLimiter, async (req, res) => {
  const body = registerSchema.parse(req.body);
  if (await User.exists({ email: body.email })) {
    throw HttpError.conflict("Un compte existe déjà avec cet e-mail");
  }
  const passwordHash = await bcrypt.hash(body.password, BCRYPT_COST);
  const user = await User.create({ name: body.name, email: body.email, passwordHash });
  res.status(201).json({ user, token: signToken(user.id) });
});

router.post("/login", authLimiter, async (req, res) => {
  const body = loginSchema.parse(req.body);
  const user = await User.findOne({ email: body.email }).select("+passwordHash +tokenVersion");
  const ok = await bcrypt.compare(body.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw HttpError.unauthorized("E-mail ou mot de passe incorrect");
  res.json({ user, token: signToken(user.id, user.tokenVersion) });
});

// Réponse identique que le compte existe ou non (pas d'énumération de comptes).
router.post("/forgot-password", authLimiter, async (req, res) => {
  const { email: address } = z.object({ email }).parse(req.body);
  const user = await User.findOne({ email: address });
  if (user) {
    const token = randomBytes(32).toString("hex");
    user.set({ resetTokenHash: sha256(token), resetTokenExpires: new Date(Date.now() + 3_600_000) });
    await user.save();
    const link = `${env.CLIENT_URL[0]!.replace(/\/$/, "")}/reset-password?token=${token}`;
    // Sans `await` : le temps de réponse ne doit pas révéler que le compte existe.
    void sendPasswordReset(user.email, link).catch((err) => console.error("E-mail :", err.message));
  }
  res.json({ message: "Si ce compte existe, un e-mail de réinitialisation a été envoyé." });
});

router.post("/reset-password", authLimiter, async (req, res) => {
  const body = z.object({ token: z.string().min(1), password: newPassword }).parse(req.body);
  const passwordHash = await bcrypt.hash(body.password, BCRYPT_COST);
  // Usage unique : le token est effacé dans la même opération.
  const user = await User.findOneAndUpdate(
    { resetTokenHash: sha256(body.token), resetTokenExpires: { $gt: new Date() } },
    { $set: { passwordHash }, $unset: { resetTokenHash: 1, resetTokenExpires: 1 }, $inc: { tokenVersion: 1 } },
  );
  if (!user) throw HttpError.badRequest("Lien invalide ou expiré, refaites une demande");
  disconnectUser(user.id);
  res.json({ message: "Mot de passe réinitialisé" });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw HttpError.unauthorized("Compte introuvable");
  res.json(user);
});

router.patch("/me", requireAuth, async (req, res) => {
  const body = profileSchema.parse(req.body);
  const user = await User.findById(req.userId);
  if (!user) throw HttpError.unauthorized("Compte introuvable");
  user.name = body.name;
  user.set("jobTitle", body.jobTitle || undefined);
  await user.save();
  res.json(user);
});

// 400 (et non 401) si le mot de passe actuel est faux : un 401 déconnecterait l'utilisateur côté front.
router.patch("/password", requireAuth, async (req, res) => {
  const body = passwordSchema.parse(req.body);
  const user = await User.findById(req.userId).select("+passwordHash +tokenVersion");
  if (!user) throw HttpError.unauthorized("Compte introuvable");
  if (!(await bcrypt.compare(body.currentPassword, user.passwordHash))) {
    throw HttpError.badRequest("Le mot de passe actuel est incorrect");
  }
  user.passwordHash = await bcrypt.hash(body.newPassword, BCRYPT_COST);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  disconnectUser(user.id);
  // Nouveau token pour la session courante ; les autres sont déconnectées.
  res.json({ message: "Mot de passe modifié", token: signToken(user.id, user.tokenVersion) });
});

router.patch("/preferences", requireAuth, async (req, res) => {
  const body = z
    .object({ assigned: z.boolean(), comments: z.boolean(), deadlines: z.boolean(), members: z.boolean() })
    .parse(req.body);
  const user = await User.findByIdAndUpdate(req.userId, { notificationPrefs: body }, { returnDocument: "after" });
  res.json(user);
});

router.delete("/me", requireAuth, async (req, res) => {
  await deleteAccount(req.userId);
  res.status(204).end();
});

export default router;
