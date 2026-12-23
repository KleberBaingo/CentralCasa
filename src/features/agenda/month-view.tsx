"use client";

import { useState } from "react";
import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Plus } from "lucide-react";
import { useDraggable } from "@dnd-kit/core";
import { DropZone } from "@/features/tasks/dnd-parts";
import { DayList } from "./day-list";
import type { ContentDTO } from "@/features/content/types";
import { POST_COLOR, deadlineIcon, deadlineTag, type Deadline, type EventOccurrence, type EventSeries } from "./types";

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const MAX_VISIBLE = 4;

export function MonthView({
  days,
  month,
  today,
  occurrences,
  deadlines,
  posts,
  onOpen,
  onCreate,
}: {
  days: string[];
  month: string;
  today: string;
  occurrences: EventOccurrence[];
  deadlines: Deadline[];
  posts: ContentDTO[];
  onOpen: (s: EventSeries) => void;
  onCreate: (date: string) => void;
}) {
  const [selected, setSelected] = useState(today.startsWith(month) ? today : `${month}-01`);
  const occByDay = groupBy(occurrences, (o) => o.date);
  const dlByDay = groupBy(deadlines, (d) => d.date);
  const postByDay = groupBy(posts, (p) => p.scheduledDate!);

  return (
    <div>
      <div className="overflow-hidden rounded-[20px] border border-line/80 bg-card">
        <div className="grid grid-cols-7 border-b border-line/70">
          {WEEKDAYS.map((d) => (
            <p key={d} className="label px-1 py-2 text-center md:px-3 md:text-left">
              <span className="md:hidden">{d[0]}</span>
              <span className="max-md:hidden">{d}</span>
            </p>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day, i) => {
            const occ = occByDay.get(day) ?? [];
            const dl = dlByDay.get(day) ?? [];
            const inMonth = day.startsWith(month);
            const isToday = day === today;
            const ps = postByDay.get(day) ?? [];
            const items = occ.length + dl.length + ps.length;
            return (
              <DropZone
                key={day}
                id={`day:${day}`}
                overClassName="bg-terracotta/10 ring-2 ring-inset ring-terracotta/50"
                className={clsx(
                  "group/day relative border-line/60 md:min-h-[122px] md:p-1.5",
                  i % 7 !== 6 && "border-r",
                  i < days.length - 7 && "border-b",
                  !inMonth && "bg-paper/40",
                  selected === day && "max-md:bg-paper",
                )}
              >
                {/* Celular: célula compacta com bolinhas */}
                <button
                  onClick={() => setSelected(day)}
                  className="flex h-14 w-full flex-col items-center justify-center gap-1 md:hidden"
                >
                  <span
                    className={clsx(
                      "grid size-7 place-items-center rounded-full font-mono text-xs",
                      isToday && "bg-terracotta font-bold text-paper",
                      !isToday && selected === day && "ring-1 ring-terracotta",
                      !inMonth && !isToday && "text-ink-soft/50",
                    )}
                  >
                    {format(parseISO(day), "d")}
                  </span>
                  <span className="flex h-1.5 gap-0.5">
                    {occ.slice(0, 3).map((o) => (
                      <span key={o.key} className="size-1.5 rounded-full" style={{ background: o.series.color }} />
                    ))}
                    {dl.length > 0 && <span className="size-1.5 rounded-full bg-terracotta" />}
                    {ps.length > 0 && <span className="size-1.5 rounded-full" style={{ background: POST_COLOR }} />}
                  </span>
                </button>

                {/* Computador: célula com os itens */}
                <div className="max-md:hidden">
                  <div className="mb-1 flex items-center justify-between">
                    <span
                      className={clsx(
                        "grid size-6 place-items-center rounded-full font-mono text-[11px]",
                        isToday && "bg-terracotta font-bold text-paper",
                        !inMonth && !isToday && "text-ink-soft/50",
                      )}
                    >
                      {format(parseISO(day), "d")}
                    </span>
                    <button
                      onClick={() => onCreate(day)}
                      className="rounded p-0.5 text-ink-soft opacity-0 hover:bg-card-strong group-hover/day:opacity-100"
                      aria-label="Novo compromisso neste dia"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-col gap-1">
                    {occ.slice(0, MAX_VISIBLE).map((o) => (
                      <EventPill key={o.key} occ={o} onOpen={() => onOpen(o.series)} />
                    ))}
                    {ps.slice(0, Math.max(0, MAX_VISIBLE - occ.length)).map((p) => (
                      <a
                        key={p.id}
                        href={`/conteudo?view=calendario&mes=${month}`}
                        className="truncate rounded-md px-1.5 py-0.5 text-[10.5px] hover:brightness-95"
                        style={{ background: `${POST_COLOR}30` }}
                      >
                        <span className="font-mono text-[9.5px] text-ink-soft">{p.scheduledTime}</span> {p.title}
                      </a>
                    ))}
                    {dl.slice(0, Math.max(0, MAX_VISIBLE - occ.length - ps.length)).map((d) => (
                      <a
                        key={d.id}
                        href={d.href}
                        className={clsx(
                          "truncate rounded-md border border-dashed border-terracotta/50 px-1.5 py-0.5 text-[10.5px] text-terracotta-deep hover:bg-paper",
                          d.done && "line-through opacity-60",
                        )}
                      >
                        {deadlineIcon(d)} {d.title}
                      </a>
                    ))}
                    {items > MAX_VISIBLE && (
                      <button onClick={() => setSelected(day)} className="px-1.5 text-left text-[10px] text-ink-soft hover:underline">
                        +{items - MAX_VISIBLE} mais
                      </button>
                    )}
                  </div>
                </div>
              </DropZone>
            );
          })}
        </div>
      </div>

      {/* Painel do dia selecionado (celular, ou "+ mais" no computador) */}
      <section className="mt-4 md:mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-serif text-2xl first-letter:uppercase">
            {format(parseISO(selected), "EEEE, d 'de' MMMM", { locale: ptBR })}
          </h3>
          <button
            onClick={() => onCreate(selected)}
            className="flex items-center gap-1 rounded-full border border-dashed border-terracotta/60 px-3 py-1.5 text-xs hover:bg-card"
          >
            <Plus className="size-3.5" /> Compromisso
          </button>
        </div>
        <DayList occurrences={occByDay.get(selected) ?? []} deadlines={dlByDay.get(selected) ?? []} posts={postByDay.get(selected) ?? []} onOpen={onOpen} />
      </section>
    </div>
  );
}

function EventPill({ occ, onOpen }: { occ: EventOccurrence; onOpen: () => void }) {
  const draggable = !occ.continues;
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `ev:${occ.series.id}:${occ.date}`,
    disabled: !draggable,
  });
  const allDay = occ.series.allDay;
  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onOpen}
      className={clsx(
        "flex w-full touch-manipulation items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-left text-[10.5px]",
        allDay ? "font-semibold text-paper" : "bg-paper hover:bg-[#fbf6ec]",
        isDragging && "opacity-30",
      )}
      style={allDay ? { background: occ.series.color } : undefined}
    >
      {!allDay && <span className="size-1.5 shrink-0 rounded-full" style={{ background: occ.series.color }} />}
      {!allDay && <span className="shrink-0 font-mono text-[9.5px] text-ink-soft">{occ.startTime}</span>}
      <span className="truncate">{occ.series.title}</span>
    </button>
  );
}

export function groupBy<T>(list: T[], key: (t: T) => string) {
  const m = new Map<string, T[]>();
  for (const item of list) {
    const k = key(item);
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(item);
  }
  return m;
}
