"use client";

import Link from "next/link";
import clsx from "clsx";
import { CheckCircle2, Circle, MapPin, Repeat } from "lucide-react";
import { PlatformChip } from "@/features/content/content-card";
import type { ContentDTO } from "@/features/content/types";
import { POST_COLOR, type Deadline, type EventOccurrence, type EventSeries } from "./types";

const PERIOD_LABEL = { any: "qualquer hora", morning: "manhã", afternoon: "tarde", night: "noite" } as const;

/** Lista de um dia (usada no celular e no painel do dia). */
export function DayList({
  occurrences,
  deadlines,
  posts = [],
  onOpen,
  empty = "Nada marcado.",
}: {
  occurrences: EventOccurrence[];
  deadlines: Deadline[];
  posts?: ContentDTO[];
  onOpen: (s: EventSeries) => void;
  empty?: string;
}) {
  if (!occurrences.length && !deadlines.length && !posts.length) return <p className="py-2 text-sm text-ink-soft">{empty}</p>;
  return (
    <ul className="space-y-2">
      {occurrences.map((o) => (
        <li key={o.key}>
          <button
            onClick={() => onOpen(o.series)}
            className="flex w-full items-stretch gap-3 rounded-xl border border-line/70 bg-[#f9f4ea] p-3 text-left hover:border-terracotta/40"
          >
            <span className="w-1 shrink-0 rounded-full" style={{ background: o.series.color }} />
            <span className="w-14 shrink-0 whitespace-nowrap font-mono text-[11px] leading-5 text-ink-soft">
              {o.series.allDay ? "dia todo" : o.startTime}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-[13.5px] font-semibold">
                <span className="truncate">{o.series.title}</span>
                {o.series.repeat && <Repeat className="size-3 shrink-0 text-ink-soft" />}
              </span>
              {!o.series.allDay && (
                <span className="block text-[11px] text-ink-soft">
                  {o.startTime} – {o.endTime}
                </span>
              )}
              {o.series.location && (
                <span className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-ink-soft">
                  <MapPin className="size-3 shrink-0" />
                  {o.series.location}
                </span>
              )}
            </span>
          </button>
        </li>
      ))}
      {posts.map((p) => (
        <li key={p.id}>
          <Link
            href={`/conteudo?view=calendario&mes=${p.scheduledDate!.slice(0, 7)}`}
            className="flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[13px] hover:bg-card"
            style={{ borderColor: `${POST_COLOR}88`, background: `${POST_COLOR}10` }}
          >
            <span className="w-12 shrink-0 font-mono text-[11px] text-ink-soft">{p.scheduledTime}</span>
            <span className={clsx("min-w-0 flex-1 truncate", p.stage === "published" && "text-ink-soft line-through")}>{p.title}</span>
            <PlatformChip platform={p.platform} />
          </Link>
        </li>
      ))}
      {deadlines.map((d) => (
        <li key={d.id}>
          <Link
            href={`/tarefas?semana=${d.date}`}
            className="flex items-center gap-3 rounded-xl border border-dashed border-terracotta/40 px-3 py-2.5 text-[13px] hover:bg-card"
          >
            {d.done ? (
              <CheckCircle2 className="size-4 shrink-0 text-terracotta" />
            ) : (
              <Circle className="size-4 shrink-0 text-terracotta" />
            )}
            <span className={clsx("min-w-0 flex-1 truncate", d.done && "text-ink-soft line-through")}>{d.title}</span>
            <span className="font-mono text-[10px] uppercase text-terracotta-deep">{PERIOD_LABEL[d.period]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
