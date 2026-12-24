import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { Notification } from "../models/index.js";
import { HttpError } from "../utils/httpError.js";
import { toObjectId } from "../utils/objectId.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const list = await Notification.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(100);
  res.json(list);
});

// Déclaré avant "/:id/read" par lisibilité (les deux chemins ne se chevauchent pas).
router.patch("/read-all", async (req, res) => {
  await Notification.updateMany({ userId: req.userId, read: false }, { read: true });
  res.status(204).end();
});

router.patch("/:id/read", async (req, res) => {
  const n = await Notification.findOneAndUpdate(
    { _id: toObjectId(req.params.id), userId: req.userId },
    { read: true },
    { returnDocument: "after" },
  );
  if (!n) throw HttpError.notFound("Notification introuvable");
  res.json(n);
});

router.delete("/:id", async (req, res) => {
  const n = await Notification.findOneAndDelete({ _id: toObjectId(req.params.id), userId: req.userId });
  if (!n) throw HttpError.notFound("Notification introuvable");
  res.status(204).end();
});

export default router;
