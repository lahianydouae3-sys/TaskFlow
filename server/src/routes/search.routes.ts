import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { Project, Task, Workspace } from "../models/index.js";

const router = Router();
router.use(requireAuth);

// Insensible à la casse et aux accents.
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

router.get("/", async (req, res) => {
  const q = norm(z.string().trim().max(100).parse(req.query.q ?? ""));
  if (q.length < 2) {
    res.json({ projects: [], tasks: [], members: [] });
    return;
  }
  const has = (...values: unknown[]) => values.some((v) => typeof v === "string" && norm(v).includes(q));

  // Recherche limitée aux workspaces dont l'utilisateur est membre.
  const workspaces = await Workspace.find({ "members.user": req.userId }).populate("members.user");
  const projects = await Project.find({ workspaceId: { $in: workspaces.map((w) => w._id) } });
  const tasks = await Task.find({ projectId: { $in: projects.map((p) => p._id) } });

  res.json({
    projects: projects.filter((p) => has(p.name, p.description)).slice(0, 50),
    tasks: tasks.filter((t) => has(t.title, t.description, t.labels.join(" "))).slice(0, 50),
    members: workspaces
      .flatMap((w) =>
        w.members.map((m) => {
          const user = m.user as unknown as { name?: string; email?: string; jobTitle?: string };
          return { user, role: m.role, workspaceId: w.id, workspaceName: w.name };
        }),
      )
      .filter((m) => has(m.user.name, m.user.email, m.user.jobTitle))
      .slice(0, 50),
  });
});

export default router;
