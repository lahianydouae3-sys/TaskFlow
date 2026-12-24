import { Router } from "express";
import auth from "./auth.routes.js";
import health from "./health.routes.js";
import notifications from "./notification.routes.js";
import projects from "./project.routes.js";
import search from "./search.routes.js";
import tasks from "./task.routes.js";
import workspaces from "./workspace.routes.js";

const router = Router();

router.use("/health", health);
router.use("/auth", auth);
router.use("/workspaces", workspaces);
router.use("/projects", projects);
router.use("/tasks", tasks);
router.use("/notifications", notifications);

router.use("/search", search);

export default router;
