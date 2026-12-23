"use client";

import { useEffect, useRef } from "react";
import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Plus } from "lucide-react";
import { DayList } from "./day-list";
import { groupBy } from "./month-view";
import type { ContentDTO } from "@/features/content/types";
import { POST_COLOR, deadlineIcon, deadlineTag, type Deadline, type EventOccurrence, type EventSeries } from "./types";

const HOUR = 48; // px por hora
const HOURS = Array.from({ length: 24 }, (_, h) => h);

export function WeekView({
  days,
  today,
  nowMin,
  occurrences,
  deadlines,
  posts,
  onOpen,
  onCreate,
}: {
  days: string[];
  today: string;
  nowMin: number;
  occurrences: EventOccurrence[];
  deadlines: Deadline[];
  posts: ContentDTO[];
  onOpen: (s: EventSeries) => void;
  onCreate: (date: string, startTime?: string, allDay?: boolean) => void;
}) {
  const occByDay = groupBy(occurrences, (o) => o.date);
  const dlByDay = groupBy(deadlines, (d) => d.date);
  const postByDay = groupBy(posts, (p) => p.scheduledDate!);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Começa mostrando a partir das 7h.
    scroller.current?.scrollTo({ top: 7 * HOUR - 8 });
  }, []);

  return (
    <>
      {/* ───── Celular: lista por dia ───── */}
      <div className="space-y-5 md:hidden">
        {days.map((day) => (
          <section key={day} data-today={day === today || undefined}>
            <div className="mb-2 flex items-center justify-between">
              <h3 className={clsx("text-sm font-bold capitalize", day === today && "text-terracotta-deep")}>
                {format(parseISO(day), "EEEE", { locale: ptBR }).replace("-feira", "")}{" "}
                <span className="font-mono text-[11px] font-normal text-ink-soft">{format(parseISO(day), "dd/MM")}</span>
              </h3>
              <button onClick={() => onCreate(day)} className="rounded-md p-1 text-ink-soft hover:bg-card" aria-label="Novo compromisso">
                <Plus className="size-4" />
              </button>
            </div>
            <DayList occurrences={occByDay.get(day) ?? []} deadlines={dlByDay.get(day) ?? []} posts={postByDay.get(day) ?? []} onOpen={onOpen} empty="Livre." />
          </section>
        ))}
      </div>

      {/* ───── Computador: grade de horários ───── */}
      <div className="overflow-hidden rounded-[20px] border border-line/80 bg-card max-md:hidden">
        {/* Cabeçalho dos dias + linha "dia inteiro" */}
        <div className="grid grid-cols-[52px_repeat(7,1fr)] border-b border-line/70">
          <div />
          {days.map((day) => {
            const isToday = day === today;
            const allDay = (occByDay.get(day) ?? []).filter((o) => o.series.allDay);
            const dl = dlByDay.get(day) ?? [];
            return (
              <div key={day} className="min-w-0 border-l border-line/60 p-1.5">
                <button onClick={() => onCreate(day, undefined, true)} className="mb-1 flex w-full items-baseline gap-1.5 text-left">
                  <span className={clsx("text-[12px] font-bold capitalize", isToday && "text-terracotta-deep")}>
                    {format(parseISO(day), "EEE", { locale: ptBR }).replace(".", "")}
                  </span>
                  <span
                    className={clsx(
                      "grid size-6 place-items-center rounded-full font-mono text-[11px]",
                      isToday && "bg-terracotta font-bold text-paper",
                    )}
                  >
                    {format(parseISO(day), "d")}
                  </span>
                </button>
                <div className="flex min-h-5 flex-col gap-0.5">
                  {allDay.map((o) => (
                    <button
                      key={o.key}
                      onClick={() => onOpen(o.series)}
                      className="truncate rounded px-1.5 py-0.5 text-left text-[10.5px] font-semibold text-paper"
                      style={{ background: o.series.color }}
                    >
                      {o.series.title}
                    </button>
                  ))}
                  {(postByDay.get(day) ?? []).map((p) => (
                    <a
                      key={p.id}
                      href={`/conteudo?view=calendario&mes=${day.slice(0, 7)}`}
                      className="truncate rounded px-1.5 py-0.5 text-[10px]"
                      style={{ background: `${POST_COLOR}30` }}
                    >
                      <span className="font-mono text-[9px] text-ink-soft">{p.scheduledTime}</span> {p.title}
                    </a>
                  ))}
                  {dl.slice(0, Math.max(0, 3 - allDay.length)).map((d) => (
                    <a
                      key={d.id}
                      href={d.href}
                      className={clsx(
                        "truncate rounded border border-dashed border-terracotta/50 px-1.5 py-0.5 text-[10px] text-terracotta-deep hover:bg-paper",
                        d.done && "line-through opacity-60",
                      )}
                    >
                      {deadlineIcon(d)} {d.title}
                    </a>
                  ))}
                  {allDay.length + dl.length > 3 && allDay.length < 3 && (
                    <a href={`/tarefas?semana=${day}`} className="px-1.5 text-[10px] text-ink-soft hover:underline">
                      +{allDay.length + dl.length - 3} prazos
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Grade com horários */}
        <div ref={scroller} className="h-[calc(100dvh-330px)] min-h-[420px] overflow-y-auto [scrollbar-width:thin]">
          <div className="relative grid grid-cols-[52px_repeat(7,1fr)]" style={{ height: 24 * HOUR }}>
            <div className="relative">
              {HOURS.map((h) => (
                <span key={h} className="absolute right-2 -translate-y-1/2 font-mono text-[10px] text-ink-soft" style={{ top: h * HOUR }}>
                  {h > 0 ? `${String(h).padStart(2, "0")}:00` : ""}
                </span>
              ))}
            </div>
            {days.map((day) => (
              <DayColumn
                key={day}
                isToday={day === today}
                nowMin={nowMin}
                occurrences={(occByDay.get(day) ?? []).filter((o) => !o.series.allDay)}
                onOpen={onOpen}
                onCreateAt={(time) => onCreate(day, time)}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function DayColumn({
  isToday,
  nowMin,
  occurrences,
  onOpen,
  onCreateAt,
}: {
  isToday: boolean;
  nowMin: number;
  occurrences: EventOccurrence[];
  onOpen: (s: EventSeries) => void;
  onCreateAt: (time: string) => void;
}) {
  const laid = layout(occurrences);
  return (
    <div
      className={clsx("relative border-l border-line/60", isToday && "bg-terracotta/[0.04]")}
      onClick={(e) => {
        const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
        const hour = Math.min(23, Math.max(0, Math.floor(y / HOUR)));
        onCreateAt(`${String(hour).padStart(2, "0")}:00`);
      }}
    >
      {HOURS.map((h) => (
        <div key={h} className="absolute inset-x-0 border-t border-line/50" style={{ top: h * HOUR }} />
      ))}
      {isToday && (
        <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: (nowMin / 60) * HOUR }}>
          <span className="-ml-1 size-2 rounded-full bg-danger" />
          <span className="h-px flex-1 bg-danger" />
        </div>
      )}
      {laid.map(({ occ, lane, lanes }) => {
        const top = (occ.startMin / 60) * HOUR;
        const height = Math.max(20, ((occ.endMin - occ.startMin) / 60) * HOUR - 2);
        return (
          <button
            key={occ.key}
            onClick={(e) => {
              e.stopPropagation();
              onOpen(occ.series);
            }}
            className="absolute overflow-hidden rounded-lg border-l-[3px] px-1.5 py-1 text-left shadow-sm transition hover:z-20 hover:shadow-md"
            style={{
              top,
              height,
              left: `calc(${(lane / lanes) * 100}% + 2px)`,
              width: `calc(${100 / lanes}% - 4px)`,
              borderLeftColor: occ.series.color,
              background: `color-mix(in srgb, ${occ.series.color} 14%, #faf5ec)`,
            }}
          >
            <p className="truncate text-[11px] font-semibold leading-tight">{occ.series.title}</p>
            {height > 30 && (
              <p className="truncate font-mono text-[9.5px] text-ink-soft">
                {occ.startTime}–{occ.endTime}
              </p>
            )}
            {height > 52 && occ.series.location && <p className="truncate text-[10px] text-ink-soft">{occ.series.location}</p>}
          </button>
        );
      })}
    </div>
  );
}

/** Distribui compromissos que se sobrepõem lado a lado. */
function layout(list: EventOccurrence[]) {
  const sorted = [...list].sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);
  const result: { occ: EventOccurrence; lane: number; lanes: number }[] = [];
  let cluster: { occ: EventOccurrence; lane: number }[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const lanes = Math.max(1, ...cluster.map((c) => c.lane + 1));
    cluster.forEach((c) => result.push({ ...c, lanes }));
    cluster = [];
  };
  for (const occ of sorted) {
    if (occ.startMin >= clusterEnd) flush();
    const used = new Set(cluster.filter((c) => c.occ.endMin > occ.startMin).map((c) => c.lane));
    let lane = 0;
    while (used.has(lane)) lane++;
    cluster.push({ occ, lane });
    clusterEnd = Math.max(clusterEnd, occ.endMin);
  }
  flush();
  return result;
}
