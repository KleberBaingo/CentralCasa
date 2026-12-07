"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { createTask, moveTask, setTaskStatus } from "./actions";
import { MonthGrid } from "./month-grid";
import { PendingDrawer } from "./pending-drawer";
import { TaskCard } from "./task-card";
import { TaskDialog, type DialogState } from "./task-dialog";
import { parseSectionKey, sectionKey, type Period, type ProjectDTO, type TaskDTO } from "./types";
import { WeekGrid } from "./week-grid";

export type TaskCardProps = React.ComponentProps<typeof TaskCard>;

type Props = {
  view: "semana" | "calendario";
  /** Dias visíveis (7 na semana; 35–42 no mês). */
  days: string[];
  /** "YYYY-MM" quando view = calendario. */
  month?: string;
  label: string;
  prevHref: string;
  nextHref: string;
  todayHref: string;
  today: string;
  tasks: TaskDTO[];
  projects: ProjectDTO[];
  openNew?: boolean;
};

export function TasksView(props: Props) {
  const { days, today, projects, view } = props;
  const [tasks, setTasks] = useState(props.tasks);
  const [dialog, setDialog] = useState<DialogState>(
    props.openNew ? { mode: "create", date: today, period: "any" } : null,
  );
  const [pendingOpen, setPendingOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [, start] = useTransition();

  useEffect(() => setTasks(props.tasks), [props.tasks]);
  useEffect(() => {
    document.querySelector("[data-today]")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, []);

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const overdue = tasks
    .filter((t) => t.date && t.date < today && t.status !== "done")
    .sort((a, b) => (a.date! < b.date! ? -1 : 1));
  const inbox = tasks.filter((t) => t.date === null);
  const pendingCount = overdue.length + inbox.length;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const openTask = (t: TaskDTO) => {
    setPendingOpen(false);
    setDialog({ mode: "edit", task: t });
  };

  function toggle(task: TaskDTO) {
    const status = task.status === "done" ? "todo" : "done";
    setTasks((l) => l.map((t) => (t.id === task.id ? { ...t, status } : t)));
    start(() => setTaskStatus(task.id, status));
  }

  const cardProps = (t: TaskDTO): TaskCardProps => ({
    task: t,
    project: t.projectId ? projectById.get(t.projectId) : undefined,
    today,
    onToggle: () => toggle(t),
    onOpen: () => openTask(t),
  });

  function sectionList(date: string | null, period: Period, excludeId: string) {
    const key = sectionKey(date, period);
    return tasks
      .filter((t) => t.id !== excludeId && sectionKey(t.date, t.period) === key)
      .sort((a, b) => a.position - b.position);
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
      index = sectionList(target.date, target.period, id).length;
    } else if (overId.startsWith("day:")) {
      // Calendário: muda só o dia, mantém o período.
      target = { date: overId.slice(4), period: task.period };
      if (target.date === task.date) return;
      index = sectionList(target.date, target.period, id).length;
    } else {
      const other = tasks.find((t) => t.id === overId.replace("task:", ""));
      if (!other || other.id === id) return;
      target = { date: other.date, period: other.period };
      index = sectionList(other.date, other.period, id).findIndex((t) => t.id === other.id);
    }

    const siblings = sectionList(target.date, target.period, id);
    siblings.splice(index, 0, { ...task, ...target });
    const positions = new Map(siblings.map((t, i) => [t.id, i]));
    setTasks((list) =>
      list.map((t) =>
        t.id === id
          ? { ...t, ...target, position: positions.get(id)! }
          : positions.has(t.id)
            ? { ...t, position: positions.get(t.id)! }
            : t,
      ),
    );
    start(() => moveTask(id, target.date, target.period, index));
  }

  const active = activeId ? tasks.find((t) => t.id === activeId) : null;
  const defaultDate = today >= days[0] && today <= days[days.length - 1] ? today : days[0];

  return (
    <>
      {/* Barra de ferramentas */}
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex rounded-[10px] border border-line bg-card p-0.5 text-[13px]">
          <ViewTab href="/tarefas?view=semana" active={view === "semana"}>
            Semana
          </ViewTab>
          <ViewTab href="/tarefas?view=calendario" active={view === "calendario"}>
            Calendário
          </ViewTab>
        </div>

        <div className="flex items-center gap-2">
          <NavArrow href={props.prevHref} label="Anterior">
            <ChevronLeft className="size-4" />
          </NavArrow>
          <Link href={props.todayHref} title="Voltar para hoje" className="min-w-40 text-center font-serif text-[22px] first-letter:uppercase">
            {props.label}
          </Link>
          <NavArrow href={props.nextHref} label="Próximo">
            <ChevronRight className="size-4" />
          </NavArrow>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {pendingCount > 0 && (
            <button
              onClick={() => setPendingOpen(true)}
              className="flex items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-2 text-[13px] hover:border-terracotta"
            >
              {overdue.length > 0 && <span className="size-2 rounded-full bg-danger" />}
              Pendências
              <span className="rounded-md bg-terracotta/85 px-1.5 text-[11px] font-semibold text-paper">{pendingCount}</span>
            </button>
          )}
          <button
            onClick={() => setDialog({ mode: "create", date: defaultDate, period: "any" })}
            aria-label="Nova tarefa"
            className="flex items-center gap-2 rounded-full border border-dashed border-terracotta/60 py-1.5 pl-1.5 pr-1.5 text-[13px] hover:bg-card sm:pr-4"
          >
            <span className="grid size-6 place-items-center rounded-full bg-card-strong">
              <Plus className="size-3.5" />
            </span>
            <span className="max-sm:hidden">Nova tarefa</span>
          </button>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        onDragStart={(e) => setActiveId(String(e.active.id).replace("drag:", ""))}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        {view === "semana" ? (
          <WeekGrid
            days={days}
            today={today}
            tasks={tasks}
            isDragging={activeId !== null}
            cardProps={cardProps}
            onCreate={(date, period) => setDialog({ mode: "create", date, period })}
            onQuickAdd={(title, date, period) => start(() => createTask({ title, date, period }).then(() => {}))}
          />
        ) : (
          <MonthGrid
            days={days}
            month={props.month!}
            today={today}
            tasks={tasks}
            projectById={projectById}
            onOpen={openTask}
            onCreate={(date) => setDialog({ mode: "create", date, period: "any" })}
          />
        )}
        <DragOverlay dropAnimation={null}>
          {active ? (
            view === "semana" ? (
              <div className="w-[230px]">
                <TaskCard {...cardProps(active)} dragging />
              </div>
            ) : (
              <div className="w-40 truncate rounded-md bg-paper px-2 py-1 text-[11px] shadow-lg ring-2 ring-terracotta/40">
                {active.title}
              </div>
            )
          ) : null}
        </DragOverlay>
      </DndContext>

      <PendingDrawer
        open={pendingOpen}
        onClose={() => setPendingOpen(false)}
        overdue={overdue}
        inbox={inbox}
        today={today}
        projectById={projectById}
        onOpen={openTask}
      />
      <TaskDialog state={dialog} projects={projects} onClose={() => setDialog(null)} />
    </>
  );
}

function ViewTab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={clsx(
        "rounded-[8px] px-3.5 py-1 transition",
        active ? "bg-forest font-semibold text-paper" : "text-ink hover:bg-card-strong",
      )}
    >
      {children}
    </Link>
  );
}

function NavArrow({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="grid size-7 place-items-center rounded-full border border-line bg-card hover:border-terracotta"
    >
      {children}
    </Link>
  );
}
