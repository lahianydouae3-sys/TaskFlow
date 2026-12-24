import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  format,
  isWeekend,
  max,
  min,
  parseISO,
  startOfDay,
} from "date-fns";
import { fr } from "date-fns/locale";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { useTasks } from "@/hooks/useTasks";
import { statusColors, statusLabels } from "@/lib/labels";
import { statusOrder } from "@/lib/tasks";
import type { Project, Task } from "@/types";

const DAY_W = 32;
const LABEL_W = 224;

interface Row {
  task: Task;
  start: Date;
  end: Date;
}

export default function GanttView({ project }: { project: Project }) {
  const tasks = useTasks();
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);

  const rows: Row[] = (tasks.data ?? [])
    .filter((t) => t.projectId === project.id && (t.startDate || t.dueDate))
    .map((t) => {
      const start = startOfDay(parseISO((t.startDate ?? t.dueDate)!));
      const end = startOfDay(parseISO((t.dueDate ?? t.startDate)!));
      return { task: t, start: min([start, end]), end: max([start, end]) };
    })
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const today = startOfDay(new Date());
  const hasRows = rows.length > 0;
  const rangeStart = hasRows
    ? addDays(min([...rows.map((r) => r.start), startOfDay(parseISO(project.startDate))]), -2)
    : today;
  const rangeEnd = hasRows
    ? addDays(max([...rows.map((r) => r.end), startOfDay(parseISO(project.endDate))]), 2)
    : today;

  const todayOffset = differenceInCalendarDays(today, rangeStart);

  // Début de la première tâche encore active : point de départ du scroll initial.
  const active = rows.filter((r) => r.task.status !== "done").map((r) => r.start);
  const firstActiveOffset = active.length
    ? differenceInCalendarDays(min(active), rangeStart)
    : todayOffset;

  useEffect(() => {
    if (scrollRef.current && hasRows) {
      scrollRef.current.scrollLeft = Math.max(
        0,
        Math.min(todayOffset * DAY_W - 300, firstActiveOffset * DAY_W - 40),
      );
    }
  }, [hasRows, todayOffset, firstActiveOffset]);

  const jumpToToday = () =>
    scrollRef.current?.scrollTo({ left: Math.max(0, todayOffset * DAY_W - 300), behavior: "smooth" });

  if (tasks.isPending) {
    return <div className="flex justify-center py-16"><Spinner className="h-6 w-6 text-indigo-600" /></div>;
  }
  if (tasks.isError) return <p className="py-16 text-center text-red-500">Impossible de charger les tâches.</p>;

  const total = tasks.data.filter((t) => t.projectId === project.id).length;
  if (!hasRows) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
        <p className="font-medium">Aucune tâche planifiée</p>
        <p className="mt-1 text-sm text-slate-500">Ajoutez une date de début ou d’échéance à vos tâches pour les voir ici.</p>
      </div>
    );
  }

  const days = eachDayOfInterval({ start: rangeStart, end: rangeEnd });
  const timelineW = days.length * DAY_W;

  // Regroupe les jours par mois pour la ligne d'en-tête.
  const months: { label: string; count: number }[] = [];
  days.forEach((d) => {
    const label = format(d, "MMMM yyyy", { locale: fr });
    const last = months[months.length - 1];
    if (last && last.label === label) last.count += 1;
    else months.push({ label, count: 1 });
  });

  const gridBg = {
    backgroundImage: "linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px)",
    backgroundSize: `${DAY_W}px 100%`,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
        {statusOrder.map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: statusColors[s] }} />
            {statusLabels[s]}
          </span>
        ))}
        <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-red-500" /> Aujourd’hui</span>
        <Button variant="secondary" size="sm" className="ml-auto" onClick={jumpToToday}>Aller à aujourd’hui</Button>
      </div>

      <div ref={scrollRef} className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="relative" style={{ width: LABEL_W + timelineW }}>
          {/* En-tête */}
          <div className="flex border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
            <div
              className="sticky left-0 z-20 flex shrink-0 items-end bg-slate-50 px-4 pb-2 text-xs font-medium text-slate-500 dark:bg-slate-900"
              style={{ width: LABEL_W }}
            >
              Tâche
            </div>
            <div style={{ width: timelineW }}>
              <div className="flex">
                {months.map((m) => (
                  <div key={m.label} style={{ width: m.count * DAY_W }} className="border-l border-slate-200 px-2 py-1 text-xs font-medium capitalize dark:border-slate-800">
                    <span className="sticky block truncate" style={{ left: LABEL_W + 8, maxWidth: m.count * DAY_W - 16 }}>
                      {m.label}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex">
                {days.map((d) => (
                  <div
                    key={d.toISOString()}
                    style={{ width: DAY_W }}
                    className={`py-1 text-center text-[11px] ${isWeekend(d) ? "bg-slate-100 text-slate-400 dark:bg-slate-800/60" : "text-slate-500"}`}
                  >
                    {format(d, "d")}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Lignes */}
          {rows.map(({ task, start, end }) => {
            const left = differenceInCalendarDays(start, rangeStart) * DAY_W;
            const width = (differenceInCalendarDays(end, start) + 1) * DAY_W;
            return (
              <div key={task.id} className="flex border-b border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => navigate(`/app/tasks/${task.id}`)}
                  title={task.title}
                  className="sticky left-0 z-10 shrink-0 truncate bg-white px-4 py-3 text-left text-sm hover:text-indigo-600 dark:bg-slate-950"
                  style={{ width: LABEL_W }}
                >
                  {task.title}
                </button>
                <div className="relative h-11" style={{ width: timelineW, ...gridBg }}>
                  <button
                    type="button"
                    onClick={() => navigate(`/app/tasks/${task.id}`)}
                    title={`${task.title} · ${statusLabels[task.status]}`}
                    className="absolute top-2 flex h-7 items-center rounded-md px-2 text-left text-xs font-medium text-white shadow-sm hover:brightness-110"
                    style={{ left, width, background: statusColors[task.status] }}
                  >
                    <span className="sticky truncate" style={{ left: LABEL_W + 8, maxWidth: width - 16 }}>
                      {width > 90 ? task.title : ""}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}

          {/* Ligne "aujourd'hui" */}
          {todayOffset >= 0 && todayOffset < days.length && (
            <div
              className="pointer-events-none absolute bottom-0 top-0 z-[5] w-0.5 bg-red-500"
              style={{ left: LABEL_W + todayOffset * DAY_W + DAY_W / 2 }}
            />
          )}
        </div>
      </div>

      {rows.length < total && (
        <p className="text-xs text-slate-500">
          {total - rows.length} tâche{total - rows.length > 1 ? "s" : ""} sans date ne {total - rows.length > 1 ? "sont" : "est"} pas affichée{total - rows.length > 1 ? "s" : ""}.
        </p>
      )}
    </div>
  );
}
