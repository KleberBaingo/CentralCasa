"use client";

import { useEffect, useTransition } from "react";
import { ArrowRight, X } from "lucide-react";
import { moveTask, rescheduleOverdueToToday } from "./actions";
import { Chip, dueLabel } from "./task-card";
import type { ProjectDTO, TaskDTO } from "./types";

export function PendingDrawer({
  open,
  onClose,
  overdue,
  inbox,
  today,
  projectById,
  onOpen,
}: {
  open: boolean;
  onClose: () => void;
  overdue: TaskDTO[];
  inbox: TaskDTO[];
  today: string;
  projectById: Map<string, ProjectDTO>;
  onOpen: (t: TaskDTO) => void;
}) {
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const Item = ({ t }: { t: TaskDTO }) => {
    const project = t.projectId ? projectById.get(t.projectId) : undefined;
    return (
      <li className="flex items-center gap-2 rounded-xl border border-line/70 bg-[#f9f4ea] p-2.5">
        <button onClick={() => onOpen(t)} className="min-w-0 flex-1 text-left">
          <p className="truncate text-[13px] font-semibold">{t.title}</p>
          <div className="mt-1 flex items-center gap-2">
            {t.date && <Chip tone="danger">{dueLabel(t.date, today)}</Chip>}
            {project && (
              <span className="flex items-center gap-1 text-[11px] text-ink-soft">
                <span className="size-1.5 rounded-full" style={{ background: project.color }} />
                {project.name}
              </span>
            )}
          </div>
        </button>
        <button
          disabled={pending}
          onClick={() => start(() => moveTask(t.id, today, t.period, 999))}
          className="flex shrink-0 items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold hover:border-terracotta hover:text-terracotta-deep"
        >
          Hoje <ArrowRight className="size-3" />
        </button>
      </li>
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-ink/25 backdrop-blur-[2px]" onMouseDown={onClose}>
      <aside
        onMouseDown={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-sm flex-col overflow-y-auto border-l border-line bg-paper p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-3xl">Pendências</h2>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-card" aria-label="Fechar">
            <X className="size-4" />
          </button>
        </div>

        <div className="mb-2 flex items-center justify-between">
          <p className="label !text-danger">Atrasadas · {overdue.length}</p>
          {overdue.length > 1 && (
            <button
              disabled={pending}
              onClick={() => start(() => rescheduleOverdueToToday().then(() => {}))}
              className="text-[11px] font-semibold text-terracotta-deep hover:underline disabled:opacity-50"
            >
              Mover todas para hoje
            </button>
          )}
        </div>
        {overdue.length ? (
          <ul className="mb-6 space-y-2">
            {overdue.map((t) => (
              <Item key={t.id} t={t} />
            ))}
          </ul>
        ) : (
          <p className="mb-6 text-sm text-ink-soft">Nada atrasado. 🌱</p>
        )}

        <p className="label mb-2">Sem data · {inbox.length}</p>
        {inbox.length ? (
          <ul className="space-y-2">
            {inbox.map((t) => (
              <Item key={t.id} t={t} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-soft">Nenhuma tarefa sem data.</p>
        )}
      </aside>
    </div>
  );
}
