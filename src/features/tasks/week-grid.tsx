"use client";

import { useState } from "react";
import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Clock3, Moon, Plus, Sun, SunMedium } from "lucide-react";
import { DraggableCard, DropZone } from "./dnd-parts";
import { PERIODS, sectionKey, type Period, type TaskDTO } from "./types";
import type { TaskCardProps } from "./tasks-view";

const PERIOD_STYLE: Record<Period, { icon: React.ReactNode; color: string }> = {
  any: { icon: <Clock3 className="size-3" />, color: "text-ink-soft" },
  morning: { icon: <SunMedium className="size-3" />, color: "text-[#c26a12]" },
  afternoon: { icon: <Sun className="size-3" />, color: "text-[#c26a12]" },
  night: { icon: <Moon className="size-3" />, color: "text-[#5b58c4]" },
};

export function WeekGrid({
  days,
  today,
  tasks,
  isDragging,
  cardProps,
  onCreate,
  onQuickAdd,
}: {
  days: string[];
  today: string;
  tasks: TaskDTO[];
  isDragging: boolean;
  cardProps: (t: TaskDTO) => TaskCardProps;
  onCreate: (date: string, period: Period) => void;
  onQuickAdd: (title: string, date: string, period: Period) => void;
}) {
  const bySection = new Map<string, TaskDTO[]>();
  for (const t of tasks) {
    if (!t.date || t.date < days[0] || t.date > days[6]) continue;
    const k = sectionKey(t.date, t.period);
    if (!bySection.has(k)) bySection.set(k, []);
    bySection.get(k)!.push(t);
  }
  for (const list of bySection.values()) list.sort((a, b) => a.position - b.position);

  return (
    <div
      className="-mx-4 flex h-[calc(100dvh-245px)] min-h-[460px] snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:h-[calc(100dvh-210px)] md:min-h-[560px] md:px-0
        [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-ink-soft/40"
    >
      {days.map((day) => {
        const isToday = day === today;
        const count = PERIODS.reduce((n, p) => n + (bySection.get(sectionKey(day, p.id))?.length ?? 0), 0);
        const weekday = format(parseISO(day), "EEEE", { locale: ptBR }).replace("-feira", "");
        return (
          <section
            key={day}
            data-today={isToday || undefined}
            className={clsx(
              "flex h-full w-[82vw] shrink-0 snap-start flex-col rounded-[20px] border sm:w-[250px]",
              isToday ? "border-terracotta/60 bg-[#fbf6ec]" : "border-line/80 bg-card",
            )}
          >
            <header className="flex items-center gap-1.5 px-3.5 pb-2 pt-3">
              <h3 className={clsx("text-[13px] font-bold capitalize", isToday && "text-terracotta-deep")}>{weekday}</h3>
              <span className="font-mono text-[10px] text-ink-soft">{format(parseISO(day), "dd/MM")}</span>
              {count > 0 && <span className="font-mono text-[10px] text-ink-soft">{count}</span>}
              <button
                onClick={() => onCreate(day, "any")}
                className="ml-auto rounded-md p-1 text-ink-soft hover:bg-card-strong hover:text-ink"
                aria-label={`Nova tarefa em ${weekday}`}
              >
                <Plus className="size-3.5" />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2 [scrollbar-width:thin]">
              <div className="flex min-h-full flex-col gap-2">
                {PERIODS.map((p) => {
                  const key = sectionKey(day, p.id);
                  const list = bySection.get(key) ?? [];
                  if (p.id === "any" && list.length === 0 && !isDragging) return null;
                  return (
                    <Section
                      key={key}
                      dropId={`sec:${key}`}
                      period={p.id}
                      label={p.label}
                      grow={p.id !== "any"}
                      onQuickAdd={(title) => onQuickAdd(title, day, p.id)}
                    >
                      {list.map((t) => (
                        <DraggableCard key={t.id} {...cardProps(t)} />
                      ))}
                    </Section>
                  );
                })}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Section({
  dropId,
  period,
  label,
  grow,
  onQuickAdd,
  children,
}: {
  dropId: string;
  period: Period;
  label: string;
  grow: boolean;
  onQuickAdd: (title: string) => void;
  children: React.ReactNode[];
}) {
  const [adding, setAdding] = useState(false);
  const [value, setValue] = useState("");
  const style = PERIOD_STYLE[period];

  function submit() {
    const v = value.trim();
    if (v) onQuickAdd(v);
    setValue("");
  }

  return (
    <DropZone
      id={dropId}
      className={clsx(
        "group/section flex flex-col rounded-[16px] border border-line/50 bg-paper/45 p-2",
        grow && "min-h-[150px] flex-[1_0_auto]",
      )}
    >
      <div className="flex items-center justify-between px-1 pb-1.5">
        <p className={clsx("flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider", style.color)}>
          {style.icon} {label}
        </p>
        <button
          onClick={() => setAdding(true)}
          className="rounded-md p-0.5 text-ink-soft opacity-0 transition hover:bg-card hover:text-ink group-hover/section:opacity-100 max-md:opacity-60"
          aria-label={`Adicionar em ${label}`}
        >
          <Plus className="size-3" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2">
        {children}
        {children.length === 0 && !adding && (
          <p className="grid flex-1 place-items-center py-4 text-[11px] text-ink-soft/70">Arraste para cá</p>
        )}
      </div>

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
          className="mt-2 w-full rounded-xl border border-terracotta/50 bg-paper px-3 py-2 text-xs outline-none"
        />
      )}
    </DropZone>
  );
}
