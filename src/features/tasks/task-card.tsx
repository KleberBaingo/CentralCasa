"use client";

import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, ListChecks, Repeat } from "lucide-react";
import type { ProjectDTO, TaskDTO } from "./types";

export function dueLabel(date: string, today: string) {
  const d = parseISO(date);
  const diff = Math.round((parseISO(today).getTime() - d.getTime()) / 86_400_000);
  if (diff === 1) return "ontem";
  if (diff === 0) return "hoje";
  return format(d, "d 'de' MMM", { locale: ptBR });
}

export function TaskCard({
  task,
  project,
  today,
  onToggle,
  onOpen,
  dragging,
}: {
  task: TaskDTO;
  project?: ProjectDTO;
  today: string;
  onToggle: () => void;
  onOpen: () => void;
  dragging?: boolean;
}) {
  const done = task.status === "done";
  const overdue = !done && task.date !== null && task.date < today;

  return (
    <div
      className={clsx(
        "group rounded-xl border border-line bg-paper p-3 text-left shadow-sm transition",
        done && "opacity-60",
        dragging && "rotate-1 shadow-lg ring-2 ring-terracotta/40",
      )}
    >
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          aria-label={done ? "Marcar como não feita" : "Concluir tarefa"}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className={clsx(
            "mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border transition",
            done ? "border-terracotta bg-terracotta text-paper" : "border-ink-soft/60 hover:border-terracotta",
          )}
        >
          {done && <Check className="size-3" strokeWidth={3} />}
        </button>

        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <p className={clsx("text-[13px] font-semibold leading-snug", done && "line-through")}>{task.title}</p>
          {task.notes && <p className="mt-0.5 line-clamp-2 text-xs text-ink-soft">{task.notes}</p>}

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {task.checklistTotal > 0 && (
              <Chip>
                <ListChecks className="size-3" /> {task.checklistDone} de {task.checklistTotal}
              </Chip>
            )}
            {overdue && <Chip tone="danger">{dueLabel(task.date!, today)}</Chip>}
            {!done && task.status === "doing" && <Chip tone="doing">◐ fazendo</Chip>}
            {!done && task.status === "todo" && overdue && <Chip tone="warn">○ falta fazer</Chip>}
            {task.recurrence && (
              <Chip>
                <Repeat className="size-3" />
              </Chip>
            )}
          </div>

          {project && (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-soft">
              <span className="size-2 rounded-full" style={{ background: project.color }} />
              {project.name}
            </p>
          )}
        </button>
      </div>
    </div>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone?: "danger" | "doing" | "warn" }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide",
        tone === "danger" && "border-danger/30 bg-danger/10 text-danger",
        tone === "doing" && "border-indigo-300 bg-indigo-50 text-indigo-700",
        tone === "warn" && "border-terracotta/30 bg-terracotta/10 text-terracotta-deep",
        !tone && "border-line bg-card text-ink-soft",
      )}
    >
      {children}
    </span>
  );
}
