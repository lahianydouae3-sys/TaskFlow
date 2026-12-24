import { Task } from "../models/index.js";
import { notify } from "./notify.js";

const HOUR = 3_600_000;

// Rappels : tâche non terminée, assignée, en retard ou à rendre dans moins de 48 h.
// La clé de dédoublonnage garantit un seul rappel par tâche/personne/étape.
export async function runDeadlineCheck(now = new Date()): Promise<number> {
  const horizon = new Date(now.getTime() + 48 * HOUR);
  const tasks = await Task.find({
    status: { $ne: "done" },
    dueDate: { $ne: null, $lte: horizon },
    "assigneeIds.0": { $exists: true },
  }).limit(1000);

  let created = 0;
  for (const task of tasks) {
    const due = task.dueDate!;
    const late = due < now;
    const days = Math.max(0, Math.ceil((due.getTime() - now.getTime()) / (24 * HOUR)));
    const when = days <= 0 ? "aujourd’hui" : days === 1 ? "demain" : `dans ${days} jours`;

    for (const userId of task.assigneeIds) {
      const n = await notify(userId, {
        type: "deadline",
        title: late ? "Tâche en retard" : "Échéance proche",
        message: late
          ? `« ${task.title} » devait être terminée.`
          : `« ${task.title} » est à rendre ${when}.`,
        link: `/app/tasks/${task.id}`,
        dedupeKey: `deadline:${task.id}:${userId}:${late ? "late" : "soon"}`,
      });
      if (n) created++;
    }
  }
  return created;
}

export function startDeadlineJob() {
  const run = () =>
    runDeadlineCheck()
      .then((n) => n && console.log(`⏰ ${n} rappel(s) d'échéance envoyé(s)`))
      .catch((err) => console.error("Rappels d'échéance :", err));
  run();
  setInterval(run, HOUR).unref();
}
