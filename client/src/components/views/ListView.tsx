import { useState } from "react";
import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { ArrowDown, ArrowUp, ArrowUpDown, Plus, Search } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Spinner from "@/components/ui/Spinner";
import TaskFormModal from "@/components/tasks/TaskFormModal";
import { useTasks } from "@/hooks/useTasks";
import { useProjectMembers } from "@/hooks/useProjectMembers";
import { priorityLabels, priorityTones, statusColors, statusLabels } from "@/lib/labels";
import { statusOrder } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import type { Project, Task } from "@/types";

type SortKey = "title" | "status" | "priority" | "dueDate";
const priorityRank = { low: 0, medium: 1, high: 2, urgent: 3 } as const;

const compare = (a: Task, b: Task, key: SortKey) => {
  switch (key) {
    case "title":
      return a.title.localeCompare(b.title, "fr");
    case "status":
      return statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status);
    case "priority":
      return priorityRank[a.priority] - priorityRank[b.priority];
    case "dueDate":
      return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
  }
};

export default function ListView({ project }: { project: Project }) {
  const tasks = useTasks();
  const members = useProjectMembers(project.id);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [assignee, setAssignee] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "dueDate", dir: 1 });
  const [formOpen, setFormOpen] = useState(false);

  if (tasks.isPending) {
    return <div className="flex justify-center py-16"><Spinner className="h-6 w-6 text-indigo-600" /></div>;
  }
  if (tasks.isError) return <p className="py-16 text-center text-red-500">Impossible de charger les tâches.</p>;

  const users = new Map(members.map((u) => [u.id, u]));
  const rows = tasks.data
    .filter((t) => t.projectId === project.id)
    .filter(
      (t) =>
        t.title.toLowerCase().includes(search.toLowerCase()) &&
        (!status || t.status === status) &&
        (!priority || t.priority === priority) &&
        (!assignee || t.assigneeIds.includes(assignee)),
    )
    .sort((a, b) => compare(a, b, sort.key) * sort.dir);

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));

  const Th = ({ k, label }: { k: SortKey; label: string }) => {
    const Icon = sort.key !== k ? ArrowUpDown : sort.dir === 1 ? ArrowUp : ArrowDown;
    return (
      <th className="px-4 py-3 text-left">
        <button type="button" onClick={() => toggleSort(k)} className="inline-flex items-center gap-1.5 font-medium hover:text-slate-900 dark:hover:text-white">
          {label} <Icon size={13} className={sort.key === k ? "text-indigo-600" : "text-slate-400"} />
        </button>
      </th>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{rows.length} tâche{rows.length > 1 ? "s" : ""}</p>
        <Button onClick={() => setFormOpen(true)}><Plus size={16} /> Nouvelle tâche</Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une tâche…"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <Select aria-label="Statut" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(statusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
        <Select aria-label="Priorité" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="">Toutes les priorités</option>
          {Object.entries(priorityLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
        <Select aria-label="Assigné" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="">Tous les membres</option>
          {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Select>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
          <p className="font-medium">Aucune tâche ne correspond</p>
          <p className="mt-1 text-sm text-slate-500">Modifiez vos filtres ou créez une tâche.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
              <tr>
                <Th k="title" label="Tâche" />
                <Th k="status" label="Statut" />
                <Th k="priority" label="Priorité" />
                <th className="px-4 py-3 text-left font-medium">Assignés</th>
                <Th k="dueDate" label="Échéance" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((t) => {
                const overdue = t.status !== "done" && !!t.dueDate && new Date(t.dueDate).getTime() < Date.now();
                return (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/60">
                    <td className="px-4 py-3">
                      <Link to={`/app/tasks/${t.id}`} className="font-medium hover:text-indigo-600">{t.title}</Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: statusColors[t.status] }} />
                        {statusLabels[t.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3"><Badge tone={priorityTones[t.priority]}>{priorityLabels[t.priority]}</Badge></td>
                    <td className="px-4 py-3">
                      <div className="flex -space-x-2">
                        {t.assigneeIds.map((id) => users.get(id)).filter((u) => !!u).map((u) => (
                          <Avatar key={u!.id} name={u!.name} size={24} className="ring-2 ring-white dark:ring-slate-950" />
                        ))}
                      </div>
                    </td>
                    <td className={cn("px-4 py-3", overdue && "font-medium text-red-500")}>
                      {t.dueDate ? format(parseISO(t.dueDate), "d MMM yyyy", { locale: fr }) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <TaskFormModal open={formOpen} onClose={() => setFormOpen(false)} projectId={project.id} />
    </div>
  );
}
