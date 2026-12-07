"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { events } from "@/db/schema";
import { APP_TIMEZONE } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { zonedToUtc } from "@/lib/tz";
import { isISODate } from "@/lib/week";
import { EVENT_COLORS, isEventRepeat, type EventRepeat } from "./types";

export type EventInput = {
  title: string;
  allDay: boolean;
  startDate: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
  location?: string | null;
  description?: string | null;
  color?: string;
  repeat?: EventRepeat | null;
};

const isTime = (v: unknown): v is string => typeof v === "string" && /^\d{2}:\d{2}$/.test(v);

function toValues(input: EventInput) {
  const title = typeof input.title === "string" ? input.title.trim().slice(0, 200) : "";
  if (!title) throw new Error("Dê um título ao compromisso");
  if (!isISODate(input.startDate)) throw new Error("Data inválida");
  const endDate = isISODate(input.endDate) && input.endDate >= input.startDate ? input.endDate : input.startDate;

  let startsAt: Date;
  let endsAt: Date;
  if (input.allDay) {
    startsAt = zonedToUtc(input.startDate, "00:00", APP_TIMEZONE);
    endsAt = zonedToUtc(endDate, "00:00", APP_TIMEZONE); // dia final, inclusivo
  } else {
    const startTime = isTime(input.startTime) ? input.startTime : "09:00";
    startsAt = zonedToUtc(input.startDate, startTime, APP_TIMEZONE);
    endsAt = isTime(input.endTime) ? zonedToUtc(endDate, input.endTime, APP_TIMEZONE) : startsAt;
    if (endsAt <= startsAt) endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);
  }

  return {
    title,
    allDay: Boolean(input.allDay),
    startsAt,
    endsAt,
    location: input.location?.trim() || null,
    description: input.description?.trim() || null,
    color: EVENT_COLORS.includes(input.color ?? "") ? input.color! : EVENT_COLORS[0],
    recurrence: isEventRepeat(input.repeat) ? input.repeat : null,
  };
}

function refresh() {
  revalidatePath("/", "layout");
}

export async function createEvent(input: EventInput) {
  const user = await requireUser();
  await db.insert(events).values({ userId: user.id, ...toValues(input) });
  refresh();
}

export async function updateEvent(id: string, input: EventInput) {
  const user = await requireUser();
  const res = await db
    .update(events)
    .set(toValues(input))
    .where(and(eq(events.id, id), eq(events.userId, user.id)))
    .returning({ id: events.id });
  if (!res.length) throw new Error("Compromisso não encontrado");
  refresh();
}

/** Muda só o dia (arrastar no calendário), mantendo horário e duração. */
export async function moveEvent(id: string, deltaDays: number) {
  const user = await requireUser();
  const [row] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, id), eq(events.userId, user.id)));
  if (!row || !Number.isInteger(deltaDays) || deltaDays === 0) return;
  const shift = (d: Date) => new Date(d.getTime() + deltaDays * 86_400_000);
  await db
    .update(events)
    .set({ startsAt: shift(row.startsAt), endsAt: row.endsAt ? shift(row.endsAt) : null })
    .where(eq(events.id, id));
  refresh();
}

export async function deleteEvent(id: string) {
  const user = await requireUser();
  await db.delete(events).where(and(eq(events.id, id), eq(events.userId, user.id)));
  refresh();
}
