"use client";

import Link from "next/link";
import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { useDraggable } from "@dnd-kit/core";
import { DropZone } from "./dnd-parts";
import type { ProjectDTO, TaskDTO } from "./types";

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const MAX_VISIBLE = 4;

export function MonthGrid({
  days,
  month,
  today,
  tasks,
  projectById,
  onOpen,
  onCreate,
}: {
  days: string[];
  /** "YYYY-MM" do mês exibido (dias fora dele ficam apagados). */
  month: string;
  today: string;
  tasks: TaskDTO[];
  projectById: Map<string, ProjectDTO>;
  onOpen: (t: TaskDTO) => void;
  onCreate: (date: string) => void;
}) {
  const byDay = new Map<string, TaskDTO[]>();
  for (const t of tasks) {
    if (!t.date) continue;
    if (!byDay.has(t.date)) byDay.set(t.date, []);
    byDay.get(t.date)!.push(t);
  }
  const periodOrder = { any: 0, morning: 1, afternoon: 2, night: 3 };
  for (const list of byDay.values())
    list.sort((a, b) => periodOrder[a.period] - periodOrder[b.period] || a.position - b.position);

  return (
    <div className="overflow-x-auto pb-3">
      <div className="min-w-[720px] overflow-hidden rounded-[20px] border border-line/80 bg-card">
        <div className="grid grid-cols-7 border-b border-line/70">
          {WEEKDAYS.map((d) => (
            <p key={d} className="label px-3 py-2">
              {d}
            </p>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day, i) => {
            const list = byDay.get(day) ?? [];
            const inMonth = day.startsWith(month);
            const isToday = day === today;
            return (
              <DropZone
                key={day}
                id={`day:${day}`}
                overClassName="bg-terracotta/10 ring-2 ring-inset ring-terracotta/50"
                className={clsx(
                  "group/day min-h-[118px] border-line/60 p-1.5",
                  i % 7 !== 6 && "border-r",
                  i < days.length - 7 && "border-b",
                  !inMonth && "bg-paper/40",
                )}
              >
                <div className="mb-1 flex items-center justify-between">
                  <Link
                    href={`/tarefas?semana=${day}`}
                    title="Ver semana"
                    className={clsx(
                      "grid size-6 place-items-center rounded-full font-mono text-[11px] hover:bg-card-strong",
                      isToday && "bg-terracotta font-bold text-paper hover:bg-terracotta-deep",
                      !inMonth && !isToday && "text-ink-soft/50",
                    )}
                  >
                    {format(parseISO(day), "d")}
                  </Link>
                  <button
                    onClick={() => onCreate(day)}
                    className="rounded px-1 text-xs text-ink-soft opacity-0 hover:bg-card-strong group-hover/day:opacity-100"
                    aria-label="Nova tarefa neste dia"
                  >
                    +
                  </button>
                </div>
                <div className="flex flex-col gap-1">
                  {list.slice(0, MAX_VISIBLE).map((t) => (
                    <Pill
                      key={t.id}
                      task={t}
                      color={t.projectId ? projectById.get(t.projectId)?.color : undefined}
                      overdue={t.status !== "done" && day < today}
                      onOpen={() => onOpen(t)}
                    />
                  ))}
                  {list.length > MAX_VISIBLE && (
                    <Link href={`/tarefas?semana=${day}`} className="px-1.5 text-[10px] text-ink-soft hover:underline">
                      +{list.length - MAX_VISIBLE} mais
                    </Link>
                  )}
                </div>
              </DropZone>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Pill({
  task,
  color,
  overdue,
  onOpen,
}: {
  task: TaskDTO;
  color?: string;
  overdue: boolean;
  onOpen: () => void;
}) {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: `drag:${task.id}` });
  const done = task.status === "done";
  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onOpen}
      className={clsx(
        "flex w-full touch-manipulation items-center gap-1.5 truncate rounded-md border-l-[3px] bg-paper px-1.5 py-1 text-left text-[11px] shadow-sm hover:bg-[#fbf6ec]",
        done && "text-ink-soft line-through opacity-70",
        overdue && "text-danger",
        isDragging && "opacity-30",
      )}
      style={{ borderLeftColor: color ?? (task.status === "doing" ? "#5b58c4" : "#dfd2b8") }}
    >
      <span className="truncate">{task.title}</span>
    </button>
  );
}
