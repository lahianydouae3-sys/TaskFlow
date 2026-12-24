import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { statusColors, statusLabels } from "@/lib/labels";
import type { Task, TaskStatus } from "@/types";

const order: TaskStatus[] = ["todo", "in_progress", "in_review", "done"];

export default function TasksByStatusChart({ tasks }: { tasks: Task[] }) {
  const data = order.map((s) => ({
    key: s,
    name: statusLabels[s],
    value: tasks.filter((t) => t.status === s).length,
  }));

  return (
    <div>
      <div className="relative">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={58}
              outerRadius={85}
              paddingAngle={2}
              stroke="none"
            >
              {data.map((d) => (
                <Cell key={d.key} fill={statusColors[d.key]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold">{tasks.length}</span>
          <span className="text-xs text-slate-500">tâches</span>
        </div>
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-2 text-sm">
        {data.map((d) => (
          <li key={d.key} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: statusColors[d.key] }}
            />
            <span className="text-slate-600 dark:text-slate-400">{d.name}</span>
            <span className="ml-auto font-medium">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
