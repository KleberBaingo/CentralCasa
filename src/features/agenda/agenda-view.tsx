"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { DndContext, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { moveEvent } from "./actions";
import { EventDialog, type EventDialogState } from "./event-dialog";
import { MonthView } from "./month-view";
import type { ContentDTO } from "@/features/content/types";
import { POST_COLOR, type Deadline, type EventOccurrence } from "./types";
import { WeekView } from "./week-view";

type Props = {
  view: "mes" | "semana";
  days: string[];
  month?: string;
  label: string;
  prevHref: string;
  nextHref: string;
  todayHref: string;
  today: string;
  nowMin: number;
  occurrences: EventOccurrence[];
  deadlines: Deadline[];
  posts: ContentDTO[];
  openNew?: boolean;
};

export function AgendaView(props: Props) {
  const { view, days, today } = props;
  const [occurrences, setOccurrences] = useState(props.occurrences);
  const [dialog, setDialog] = useState<EventDialogState>(props.openNew ? { mode: "create", date: today } : null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [, start] = useTransition();

  useEffect(() => setOccurrences(props.occurrences), [props.occurrences]);
  useEffect(() => {
    document.querySelector("[data-today]")?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
  );

  function onDragEnd(e: DragEndEvent) {
    setDragKey(null);
    if (!e.over) return;
    const [, id, fromDate] = String(e.active.id).split(":");
    const toDate = String(e.over.id).replace("day:", "");
    const delta = differenceInCalendarDays(parseISO(toDate), parseISO(fromDate));
    if (!delta) return;
    setOccurrences((list) => list.map((o) => (o.series.id === id && o.date === fromDate ? { ...o, date: toDate, key: `${id}:${toDate}` } : o)));
    start(() => moveEvent(id, delta));
  }

  const dragging = dragKey ? occurrences.find((o) => `ev:${o.series.id}:${o.date}` === dragKey) : null;
  const defaultDate = today >= days[0] && today <= days[days.length - 1] ? today : days[0];

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex rounded-[10px] border border-line bg-card p-0.5 text-[13px]">
          <Tab href="/agenda?view=mes" active={view === "mes"}>
            Mês
          </Tab>
          <Tab href="/agenda?view=semana" active={view === "semana"}>
            Semana
          </Tab>
        </div>
        <div className="flex items-center gap-2">
          <Arrow href={props.prevHref} label="Anterior">
            <ChevronLeft className="size-4" />
          </Arrow>
          <Link href={props.todayHref} title="Voltar para hoje" className="min-w-36 text-center font-serif text-[22px] first-letter:uppercase">
            {props.label}
          </Link>
          <Arrow href={props.nextHref} label="Próximo">
            <ChevronRight className="size-4" />
          </Arrow>
        </div>
        <button
          onClick={() => setDialog({ mode: "create", date: defaultDate })}
          aria-label="Compromisso"
          className="ml-auto flex items-center gap-2 rounded-full border border-dashed border-terracotta/60 py-1.5 pl-1.5 pr-1.5 text-[13px] hover:bg-card sm:pr-4"
        >
          <span className="grid size-6 place-items-center rounded-full bg-card-strong">
            <Plus className="size-3.5" />
          </span>
          <span className="max-sm:hidden">Compromisso</span>
        </button>
      </div>

      <div className="mb-3 flex gap-4 text-[11px] text-ink-soft">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-[#5b58c4]" /> Agenda
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-terracotta" /> Prazos das tarefas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: POST_COLOR }} /> Posts
        </span>
      </div>

      <DndContext
        sensors={sensors}
        onDragStart={(e) => setDragKey(String(e.active.id))}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragKey(null)}
      >
        {view === "mes" ? (
          <MonthView
            days={days}
            month={props.month!}
            today={today}
            occurrences={occurrences}
            deadlines={props.deadlines}
            posts={props.posts}
            onOpen={(series) => setDialog({ mode: "edit", series })}
            onCreate={(date) => setDialog({ mode: "create", date })}
          />
        ) : (
          <WeekView
            days={days}
            today={today}
            nowMin={props.nowMin}
            occurrences={occurrences}
            deadlines={props.deadlines}
            posts={props.posts}
            onOpen={(series) => setDialog({ mode: "edit", series })}
            onCreate={(date, startTime, allDay) => setDialog({ mode: "create", date, startTime, allDay })}
          />
        )}
        <DragOverlay dropAnimation={null}>
          {dragging ? (
            <div className="w-40 truncate rounded-md bg-paper px-2 py-1 text-[11px] shadow-lg ring-2 ring-terracotta/40">
              {dragging.series.title}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <EventDialog state={dialog} onClose={() => setDialog(null)} />
    </>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={clsx("rounded-[8px] px-3.5 py-1 transition", active ? "bg-forest font-semibold text-paper" : "hover:bg-card-strong")}>
      {children}
    </Link>
  );
}

function Arrow({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <Link href={href} aria-label={label} className="grid size-7 place-items-center rounded-full border border-line bg-card hover:border-terracotta">
      {children}
    </Link>
  );
}
