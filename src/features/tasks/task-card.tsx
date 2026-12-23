"use client";

import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, Check, ListChecks, Repeat } from "lucide-react";
import { MemberAvatar } from "@/components/members";
import type { ProjectDTO, TaskDTO } from "./types";

export function dueLabel(date: string, today: string) {
  const diff = Math.round((parseISO(today).getTime() - parseISO(date).getTime()) / 86_400_000);
  if (diff === 1) return "ontem";
  if (diff === 0) return "hoje";
  if (diff === -1) return "amanhã";
  return format(parseISO(date), "d 'de' MMM.", { locale: ptBR });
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
        "rounded-[14px] border border-line/70 bg-[#f9f4ea] p-3 transition",
        done ? "bg-[#f3ede2]" : "shadow-[0_1px_2px_rgba(58,46,36,0.06)] hover:border-terracotta/40",
        dragging && "rotate-[1.5deg] shadow-xl ring-2 ring-terracotta/40",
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
            "mt-[1px] grid size-[17px] shrink-0 place-items-center rounded-full border-[1.5px] transition",
            done ? "border-terracotta bg-terracotta text-paper" : "border-ink-soft/50 hover:border-terracotta",
          )}
        >
          {done && <Check className="size-2.5" strokeWidth={3.5} />}
        </button>

        <button type="button" onClick={onOpen} className="min-w-0 flex-1 cursor-pointer text-left">
          <p
            className={clsx(
              "text-[12.5px] font-semibold leading-snug",
              done && "text-ink-soft line-through decoration-ink-soft/60",
            )}
          >
            {task.title}
          </p>
          {task.notes && (
            <p className={clsx("mt-1 line-clamp-2 text-[11px] leading-snug text-ink-soft", done && "opacity-70")}>
              {task.notes}
            </p>
          )}

          {task.checklistTotal > 0 && (
            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-ink-soft">
              <ListChecks className="size-3" />
              {task.checklistDone} de {task.checklistTotal}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {overdue && (
              <Chip tone="danger">
                <CalendarDays className="size-2.5" /> {dueLabel(task.date!, today)}
              </Chip>
            )}
            {done ? (
              <Chip tone="done">
                <Check className="size-2.5" strokeWidth={3} /> concluído
              </Chip>
            ) : task.status === "doing" ? (
              <Chip tone="doing">◐ fazendo</Chip>
            ) : (
              <Chip tone="todo">○ falta fazer</Chip>
            )}
            {task.recurrence && (
              <Chip tone="done">
                <Repeat className="size-2.5" />
              </Chip>
            )}
          </div>

          {(project || task.assigneeId) && (
            <div className={clsx("mt-2 flex items-center gap-1.5 text-[11px] text-ink-soft", done && "opacity-70")}>
              {project && (
                <>
                  <span className="size-1.5 rounded-full" style={{ background: project.color }} />
                  <span className="min-w-0 flex-1 truncate">{project.name}</span>
                </>
              )}
              <span className="ml-auto">
                <MemberAvatar id={task.assigneeId} />
              </span>
            </div>
          )}
        </button>
      </div>
    </div>
  );
}

export function Chip({ children, tone }: { children: React.ReactNode; tone: "danger" | "doing" | "todo" | "done" }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-[6px] border px-1.5 py-[3px] font-mono text-[9.5px] font-medium uppercase leading-none tracking-wide",
        tone === "danger" && "border-[#e7b9ad] bg-[#f6e1da] text-[#b03a26]",
        tone === "doing" && "border-[#c9c8ee] bg-[#e9e8f8] text-[#4f4bb8]",
        tone === "todo" && "border-[#ecc79d] bg-[#fbeedc] text-[#c26a12]",
        tone === "done" && "border-line bg-card text-ink-soft",
      )}
    >
      {children}
    </span>
  );
}
