import type { Project, Task } from "@/types";

export default function ProgressChart({
  projects,
  tasks,
}: {
  projects: Project[];
  tasks: Task[];
}) {
  return (
    <ul className="space-y-5">
      {projects.map((p) => {
        const list = tasks.filter((t) => t.projectId === p.id);
        const done = list.filter((t) => t.status === "done").length;
        const pct = list.length ? Math.round((done / list.length) * 100) : 0;
        return (
          <li key={p.id}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-medium">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                {p.name}
              </span>
              <span className="text-slate-500">
                {done}/{list.length} · {pct}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full"
                style={{ width: `${pct}%`, background: p.color }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
