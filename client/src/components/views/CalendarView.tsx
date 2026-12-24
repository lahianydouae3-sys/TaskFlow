import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { fr } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { useTasks } from "@/hooks/useTasks";
import { statusColors } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";

const weekdays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MAX_CHIPS = 3;

export default function CalendarView({ project }: { project: Project }) {
  const tasks = useTasks();
  const navigate = useNavigate();
  const [month, setMonth] = useState(() => new Date());

  if (tasks.isPending) {
    return <div className="flex justify-center py-16"><Spinner className="h-6 w-6 text-indigo-600" /></div>;
  }
  if (tasks.isError) return <p className="py-16 text-center text-red-500">Impossible de charger les tâches.</p>;

  const list = tasks.data.filter((t) => t.projectId === project.id);
  const dated = list.filter((t) => t.dueDate);
  const undated = list.length - dated.length;

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });

  const title = format(month, "MMMM yyyy", { locale: fr });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold capitalize">{title}</h2>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setMonth(new Date())}>Aujourd’hui</Button>
          <Button variant="secondary" size="sm" aria-label="Mois précédent" onClick={() => setMonth((m) => subMonths(m, 1))}><ChevronLeft size={16} /></Button>
          <Button variant="secondary" size="sm" aria-label="Mois suivant" onClick={() => setMonth((m) => addMonths(m, 1))}><ChevronRight size={16} /></Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="min-w-[720px]">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
            {weekdays.map((d) => <div key={d} className="px-3 py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const items = dated.filter((t) => isSameDay(parseISO(t.dueDate!), day));
              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "min-h-28 border-b border-r border-slate-100 p-2 dark:border-slate-800",
                    !isSameMonth(day, month) && "bg-slate-50/70 text-slate-400 dark:bg-slate-900/40",
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs",
                      isToday(day) && "bg-indigo-600 font-semibold text-white",
                    )}
                  >
                    {format(day, "d")}
                  </span>
                  <div className="mt-1 space-y-1">
                    {items.slice(0, MAX_CHIPS).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => navigate(`/app/tasks/${t.id}`)}
                        title={t.title}
                        style={{ borderLeftColor: statusColors[t.status] }}
                        className="block w-full truncate rounded border-l-4 bg-slate-100 px-1.5 py-0.5 text-left text-xs text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                      >
                        {t.title}
                      </button>
                    ))}
                    {items.length > MAX_CHIPS && (
                      <p className="px-1 text-xs text-slate-500">+{items.length - MAX_CHIPS} autre{items.length - MAX_CHIPS > 1 ? "s" : ""}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Les tâches apparaissent à leur date d’échéance.
        {undated > 0 && ` ${undated} tâche${undated > 1 ? "s" : ""} sans échéance ne ${undated > 1 ? "sont" : "est"} pas affichée${undated > 1 ? "s" : ""}.`}
      </p>
    </div>
  );
}
