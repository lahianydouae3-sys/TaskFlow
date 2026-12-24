import { useEffect, useRef, useState } from "react";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import KanbanColumn from "./KanbanColumn";
import { CardView } from "./KanbanCard";
import { statusOrder } from "@/lib/tasks";
import type { Task, TaskStatus, User } from "@/types";

type Columns = Record<TaskStatus, string[]>;

const build = (tasks: Task[]): Columns => {
  const cols = { todo: [], in_progress: [], in_review: [], done: [] } as Columns;
  [...tasks]
    .sort((a, b) => a.order - b.order)
    .forEach((t) => cols[t.status].push(t.id));
  return cols;
};

export default function KanbanBoard({
  tasks,
  members,
  onMove,
  onAdd,
}: {
  tasks: Task[];
  members: User[];
  onMove: (id: string, status: TaskStatus, index: number) => void;
  onAdd: (status: TaskStatus) => void;
}) {
  const [columns, setColumns] = useState<Columns>(() => build(tasks));
  const [activeId, setActiveId] = useState<string | null>(null);
  const draggingRef = useRef(false);

  // On resynchronise depuis les données sauf pendant un glisser-déposer.
  useEffect(() => {
    if (!draggingRef.current) setColumns(build(tasks));
  }, [tasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const byId = new Map(tasks.map((t) => [t.id, t]));
  const users = new Map(members.map((u) => [u.id, u]));

  const findContainer = (id: string): TaskStatus | undefined =>
    id in columns
      ? (id as TaskStatus)
      : statusOrder.find((s) => columns[s].includes(id));

  const onDragStart = (e: DragStartEvent) => {
    draggingRef.current = true;
    setActiveId(String(e.active.id));
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    const from = findContainer(String(active.id));
    const to = findContainer(String(over.id));
    if (!from || !to || from === to) return;

    setColumns((prev) => {
      const overItems = prev[to];
      const overIndex = overItems.indexOf(String(over.id));
      let index: number;
      if (String(over.id) in prev) {
        index = overItems.length;
      } else {
        const below =
          !!active.rect.current.translated &&
          active.rect.current.translated.top > over.rect.top + over.rect.height;
        index = overIndex >= 0 ? overIndex + (below ? 1 : 0) : overItems.length;
      }
      return {
        ...prev,
        [from]: prev[from].filter((id) => id !== String(active.id)),
        [to]: [...prev[to].slice(0, index), String(active.id), ...prev[to].slice(index)],
      };
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const id = String(active.id);
    const from = findContainer(id);
    const to = over ? findContainer(String(over.id)) : undefined;

    if (from && to) {
      let next = columns;
      const activeIndex = columns[to].indexOf(id);
      const overIndex = columns[to].indexOf(String(over!.id));
      if (from === to && overIndex !== -1 && activeIndex !== overIndex) {
        next = { ...columns, [to]: arrayMove(columns[to], activeIndex, overIndex) };
        setColumns(next);
      }
      const finalIndex = next[to].indexOf(id);

      const original = byId.get(id);
      const originalIndex = original ? build(tasks)[original.status].indexOf(id) : -1;
      if (original && (original.status !== to || originalIndex !== finalIndex)) {
        onMove(id, to, finalIndex);
      }
    }
    draggingRef.current = false;
    setActiveId(null);
  };

  const onDragCancel = () => {
    draggingRef.current = false;
    setActiveId(null);
    setColumns(build(tasks));
  };

  const activeTask = activeId ? byId.get(activeId) : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div className="flex gap-4 overflow-x-auto pb-4">
        {statusOrder.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={columns[status].map((id) => byId.get(id)).filter((t): t is Task => !!t)}
            users={users}
            onAdd={onAdd}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask ? <CardView task={activeTask} users={users} overlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
