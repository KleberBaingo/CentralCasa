import { addDays, addMonths, addYears, differenceInCalendarDays, format, parseISO } from "date-fns";
import { and, asc, eq, gte, isNotNull, isNull, lt, lte, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { campaigns, contentItems, events, tasks } from "@/db/schema";
import { brl } from "@/features/content/types";
import { APP_TIMEZONE } from "@/lib/dates";
import { utcToZoned, zonedToUtc } from "@/lib/tz";
import { addDaysISO } from "@/lib/week";
import { getScheduledContent } from "@/features/content/queries";
import {
  DEFAULT_EVENT_COLOR,
  isEventRepeat,
  type Deadline,
  type EventOccurrence,
  type EventRepeat,
  type EventSeries,
} from "./types";

const iso = (d: Date) => format(d, "yyyy-MM-dd");

function stepDate(start: string, repeat: EventRepeat, n: number): string {
  const d = parseISO(start);
  switch (repeat) {
    case "daily":
      return iso(addDays(d, n));
    case "weekly":
      return iso(addDays(d, 7 * n));
    case "monthly":
      return iso(addMonths(d, n));
    case "yearly":
      return iso(addYears(d, n));
  }
}

export function toSeries(row: typeof events.$inferSelect, tz = APP_TIMEZONE): EventSeries {
  const s = utcToZoned(row.startsAt, tz);
  const end = row.endsAt ?? new Date(row.startsAt.getTime() + 60 * 60 * 1000);
  const e = utcToZoned(end, tz);
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    location: row.location,
    color: row.color ?? DEFAULT_EVENT_COLOR,
    allDay: row.allDay,
    startDate: s.date,
    startTime: s.time,
    endDate: e.date,
    endTime: e.time,
    repeat: isEventRepeat(row.recurrence) ? row.recurrence : null,
  };
}

/** Gera as ocorrências de um compromisso dentro de [from, to] (datas locais, inclusivas). */
export function occurrencesOf(series: EventSeries, from: string, to: string): EventOccurrence[] {
  const span = Math.max(0, differenceInCalendarDays(parseISO(series.endDate), parseISO(series.startDate)));
  const startMin = toMin(series.startTime);
  const endMin = toMin(series.endTime);
  const out: EventOccurrence[] = [];

  const starts: string[] = [];
  if (!series.repeat) starts.push(series.startDate);
  else {
    for (let n = 0; n < 1000; n++) {
      const d = stepDate(series.startDate, series.repeat, n);
      if (d > to) break;
      if (addDaysISO(d, span) >= from) starts.push(d);
    }
  }

  for (const occStart of starts) {
    for (let k = 0; k <= span; k++) {
      const day = addDaysISO(occStart, k);
      if (day < from || day > to) continue;
      let sMin = 0;
      let eMin = 24 * 60;
      if (!series.allDay) {
        if (k === 0) sMin = startMin;
        if (k === span) eMin = span === 0 ? Math.max(endMin, startMin + 15) : endMin;
        if (span > 0 && k === span && endMin === 0) continue; // termina exatamente à meia-noite
      }
      out.push({
        key: `${series.id}:${day}`,
        date: day,
        startTime: series.allDay ? "" : minToTime(sMin),
        endTime: series.allDay ? "" : minToTime(Math.min(eMin, 24 * 60 - 1)),
        startMin: sMin,
        endMin: eMin,
        continues: span > 0,
        series,
      });
    }
  }
  return out;
}

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const minToTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export async function getAgenda(userId: string, from: string, to: string) {
  const fromUtc = zonedToUtc(from, "00:00", APP_TIMEZONE);
  const toUtc = zonedToUtc(addDaysISO(to, 1), "00:00", APP_TIMEZONE);

  const [eventRows, taskRows, posts, dueRows, payRows] = await Promise.all([
    db
      .select()
      .from(events)
      .where(
        and(
          eq(events.userId, userId),
          lt(events.startsAt, toUtc),
          or(
            isNotNull(events.recurrence),
            sql`coalesce(${events.endsAt}, ${events.startsAt}) >= ${fromUtc.toISOString()}::timestamptz`,
          ),
        ),
      )
      .orderBy(asc(events.startsAt)),
    db
      .select({ id: tasks.id, title: tasks.title, date: tasks.date, period: tasks.period, status: tasks.status })
      .from(tasks)
      .where(and(eq(tasks.userId, userId), gte(tasks.date, from), lte(tasks.date, to)))
      .orderBy(asc(tasks.date), asc(tasks.position)),
    getScheduledContent(userId, from, to),
    db
      .select({ id: contentItems.id, title: contentItems.title, date: contentItems.dueDate })
      .from(contentItems)
      .where(and(eq(contentItems.userId, userId), gte(contentItems.dueDate, from), lte(contentItems.dueDate, to), ne(contentItems.stage, "published"))),
    db
      .select({ id: campaigns.id, name: campaigns.name, brand: campaigns.brand, fee: campaigns.feeCents, date: campaigns.paymentDue })
      .from(campaigns)
      .where(and(eq(campaigns.userId, userId), gte(campaigns.paymentDue, from), lte(campaigns.paymentDue, to), isNull(campaigns.paidAt))),
  ]);

  const occurrences = eventRows
    .flatMap((row) => occurrencesOf(toSeries(row), from, to))
    .sort((a, b) => (a.date === b.date ? a.startMin - b.startMin : a.date < b.date ? -1 : 1));

  const deadlines: Deadline[] = [
    ...taskRows.map((t) => ({
      id: t.id,
      kind: "task" as const,
      title: t.title,
      date: t.date!,
      period: t.period,
      done: t.status === "done",
      href: `/tarefas?semana=${t.date}`,
    })),
    ...dueRows.map((c) => ({
      id: c.id,
      kind: "content" as const,
      title: c.title,
      date: c.date!,
      period: "any" as const,
      done: false,
      href: "/conteudo?view=resumo",
    })),
    ...payRows.map((p) => ({
      id: p.id,
      kind: "payment" as const,
      title: `${p.brand || p.name}${p.fee ? ` · ${brl(p.fee)}` : ""}`,
      date: p.date!,
      period: "any" as const,
      done: false,
      href: "/conteudo?view=campanhas",
    })),
  ];

  return { occurrences, deadlines, posts };
}
