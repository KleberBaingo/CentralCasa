"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { createTask, moveTask, setTaskStatus } from "./actions";
import { TaskCard } from "./task-card";
import { TaskDialog, type DialogState } from "./task-dialog";
import { PERIODS, parseSectionKey, sectionKey, type Period, type ProjectDTO, type TaskDTO } from "./types";

type Props = {
  weekStart: string;
  days: string[];
  today: string;
  prevWeek: string;
  nextWeek: string;
  tasks: TaskDTO[];
  projects: ProjectDTO[];
  openNew?: boolean;
};

export function WeekBoard(props: Props) {
  const { days, today, projects } = props;
  const [tasks, setTasks] = useState(props.tasks);
  const [dialog, setDialog] = useState<DialogState>(props.openNew ? { mode: "create", date: today, period: "any" } : null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [, start] = useTransition();

  // Quando o servidor manda dados novos (após salvar), sincroniza.
  useEffect(() => setTasks(props.tasks), [props.tasks]);

  // No celular, abre o quadro já rolado até o dia de hoje.
  useEffect(() => {
    document.querySelector("[data-today]")?.scrollIntoView({ inline: "start", block: "nearest" });
  }, []);

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const bySection = useMemo(() => {
    const map = new Map<string, TaskDTO[]>();
    for (const t of tasks) {
      if (t.date && t.date < days[0]) continue; // atrasadas de semanas anteriores ficam na coluna própria
      const k = sectionKey(t.date, t.period);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(t);
    }
    for (const list of map.values()) list.sort((a, b) => a.position - b.position);
    return map;
  }, [tasks, days]);

  const overdue = tasks
    .filter((t) => t.date && t.date < days[0] && t.status !== "done")
    .sort((a, b) => (a.date! < b.date! ? -1 : 1));
  const inbox = tasks.filter((t) => t.date === null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );

  function toggle(task: TaskDTO) {
    const status = task.status === "done" ? "todo" : "done";
    setTasks((l) => l.map((t) => (t.id === task.id ? { ...t, status } : t)));
    start(() => setTaskStatus(task.id, status));
  }

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id).replace("drag:", ""));
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    if (!e.over) return;
    const id = String(e.active.id).replace("drag:", "");
    const overId = String(e.over.id);
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    let target: { date: string | null; period: Period };
    let index: number;
    if (overId.startsWith("sec:")) {
      target = parseSectionKey(overId.slice(4));
      index = (bySection.get(overId.slice(4)) ?? []).filter((t) => t.id !== id).length;
    } else {
      const other = tasks.find((t) => t.id === overId.replace("task:", ""));
      if (!other || other.id === id) return;
      target = { date: other.date, period: other.period };
      index = (bySection.get(sectionKey(other.date, other.period)) ?? [])
        .filter((t) => t.id !== id)
        .findIndex((t) => t.id === other.id);
    }

    // Atualização otimista: reordena localmente antes do servidor responder.
    setTasks((list) => {
      const key = sectionKey(target.date, target.period);
      const siblings = list
        .filter((t) => t.id !== id && sectionKey(t.date, t.period) === key)
        .sort((a, b) => a.position - b.position);
      siblings.splice(index, 0, { ...task, ...target });
      const positions = new Map(siblings.map((t, i) => [t.id, i]));
      return list.map((t) =>
        t.id === id
          ? { ...t, ...target, position: positions.get(id)! }
          : positions.has(t.id)
            ? { ...t, position: positions.get(t.id)! }
            : t,
      );
    });
    start(() => moveTask(id, target.date, target.period, index));
  }

  const active = activeId ? tasks.find((t) => t.id === activeId) : null;
  const rangeLabel = `${format(parseISO(days[0]), "d", { locale: ptBR })} a ${format(parseISO(days[6]), "d 'de' MMMM", { locale: ptBR })}`;

  const cardProps = (t: TaskDTO) => ({
    task: t,
    project: t.projectId ? projectById.get(t.projectId) : undefined,
    today,
    onToggle: () => toggle(t),
    onOpen: () => setDialog({ mode: "edit", task: t }),
  });

  return (
    <>
      {/* Barra da semana */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Link href="/tarefas?semana=hoje" className="rounded-full bg-forest px-4 py-1.5 text-xs font-semibold text-paper">
          Hoje
        </Link>
        <Link href={`/tarefas?semana=${props.prevWeek}`} className="rounded-full p-1.5 hover:bg-card" aria-label="Semana anterior">
          <ChevronLeft className="size-4" />
        </Link>
        <h2 className="font-serif text-2xl">{rangeLabel}</h2>
        <Link href={`/tarefas?semana=${props.nextWeek}`} className="rounded-full p-1.5 hover:bg-card" aria-label="Próxima semana">
          <ChevronRight className="size-4" />
        </Link>
        <button
          onClick={() => setDialog({ mode: "create", date: today >= days[0] && today <= days[6] ? today : null, period: "any" })}
          className="ml-auto flex items-center gap-1.5 rounded-full border border-dashed border-terracotta/60 px-4 py-1.5 text-sm hover:bg-card"
        >
          <Plus className="size-4" /> Nova tarefa
        </button>
      </div>

      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:px-0">
          {/* Coluna de pendências */}
          <Column title="Pendências" subtitle={`${overdue.length + inbox.length}`}>
            {overdue.length > 0 && (
              <Section title="Atrasadas" icon="!" tone="danger">
                {overdue.map((t) => (
                  <DraggableCard key={t.id} {...cardProps(t)} />
                ))}
              </Section>
            )}
            <Section
              title="Sem data"
              icon="◌"
              droppableKey={sectionKey(null, "any")}
              onQuickAdd={(title) => start(() => createTask({ title, date: null, period: "any" }).then(() => {}))}
            >
              {inbox.map((t) => (
                <DraggableCard key={t.id} {...cardProps(t)} />
              ))}
            </Section>
          </Column>

          {days.map((day) => {
            const isToday = day === today;
            const count = PERIODS.reduce((n, p) => n + (bySection.get(sectionKey(day, p.id))?.length ?? 0), 0);
            return (
              <Column
                key={day}
                highlight={isToday}
                title={format(parseISO(day), "EEEE", { locale: ptBR }).replace("-feira", "")}
                subtitle={`${format(parseISO(day), "dd/MM")}${count ? ` · ${count}` : ""}`}
              >
                {PERIODS.map((p) => {
                  const key = sectionKey(day, p.id);
                  const list = bySection.get(key) ?? [];
                  return (
                    <Section
                      key={key}
                      title={p.label}
                      icon={p.icon}
                      droppableKey={key}
                      compact={p.id === "any" && list.length === 0}
                      onQuickAdd={(title) => start(() => createTask({ title, date: day, period: p.id }).then(() => {}))}
                    >
                      {list.map((t) => (
                        <DraggableCard key={t.id} {...cardProps(t)} />
                      ))}
                    </Section>
                  );
                })}
              </Column>
            );
          })}
        </div>

        <DragOverlay dropAnimation={null}>{active ? <TaskCard {...cardProps(active)} dragging /> : null}</DragOverlay>
      </DndContext>

      <TaskDialog state={dialog} projects={projects} onClose={() => setDialog(null)} />
    </>
  );
}

/* ───────────── peças do quadro ───────────── */

function Column({
  title,
  subtitle,
  highlight,
  children,
}: {
  title: string;
  subtitle?: string;
  highlight?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      data-today={highlight || undefined}
      className={clsx(
        "flex w-[82vw] shrink-0 snap-start flex-col gap-3 rounded-[var(--radius-card)] border p-3 sm:w-72",
        highlight ? "border-terracotta/70 bg-terracotta/5" : "border-line bg-card",
      )}
    >
      <header className="flex items-baseline gap-2 px-1">
        <h3 className={clsx("font-semibold capitalize", highlight && "text-terracotta-deep")}>{title}</h3>
        {subtitle && <span className="label">{subtitle}</span>}
      </header>
      {children}
    </section>
  );
}

function Section({
  title,
  icon,
  tone,
  droppableKey,
  compact,
  onQuickAdd,
  children,
}: {
  title: string;
  icon: string;
  tone?: "danger";
  droppableKey?: string;
  compact?: boolean;
  onQuickAdd?: (title: string) => void;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `sec:${droppableKey ?? title}`, disabled: !droppableKey });
  const [adding, setAdding] = useState(false);
  const [value, setValue] = useState("");

  function submit() {
    const v = value.trim();
    if (v && onQuickAdd) onQuickAdd(v);
    setValue("");
  }

  return (
    <div
      ref={setNodeRef}
      className={clsx(
        "rounded-2xl border border-line/70 bg-paper/50 p-2 transition",
        isOver && "border-terracotta bg-terracotta/10",
        compact && !adding && "py-1.5",
      )}
    >
      <div className="flex items-center justify-between px-1">
        <p className={clsx("label flex items-center gap-1.5", tone === "danger" ? "!text-danger" : "!text-terracotta-deep")}>
          <span aria-hidden>{icon}</span> {title}
        </p>
        {onQuickAdd && (
          <button
            onClick={() => setAdding(true)}
            className="rounded-md p-0.5 text-ink-soft hover:bg-card hover:text-ink"
            aria-label={`Adicionar em ${title}`}
          >
            <Plus className="size-3.5" />
          </button>
        )}
      </div>

      <div className="mt-2 flex flex-col gap-2 empty:mt-0">{children}</div>

      {adding && (
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
            if (e.key === "Escape") setAdding(false);
          }}
          onBlur={() => {
            submit();
            setAdding(false);
          }}
          placeholder="Nova tarefa (Enter)"
          className="mt-2 w-full rounded-xl border border-terracotta/50 bg-paper px-3 py-2 text-sm outline-none"
        />
      )}
    </div>
  );
}

function DraggableCard(props: React.ComponentProps<typeof TaskCard>) {
  const id = props.task.id;
  const drag = useDraggable({ id: `drag:${id}` });
  const drop = useDroppable({ id: `task:${id}` });
  return (
    <div
      ref={(node) => {
        drag.setNodeRef(node);
        drop.setNodeRef(node);
      }}
      {...drag.attributes}
      {...drag.listeners}
      className={clsx(
        "touch-manipulation",
        drag.isDragging && "opacity-30",
        drop.isOver && !drag.isDragging && "border-t-2 border-terracotta pt-1",
      )}
    >
      <TaskCard {...props} />
    </div>
  );
}
