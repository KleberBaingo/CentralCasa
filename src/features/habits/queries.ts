import { and, asc, eq, gte, inArray } from "drizzle-orm";
import { db } from "@/db";
import { habitLogs, habits } from "@/db/schema";
import { APP_TIMEZONE } from "@/lib/dates";
import { utcToZoned } from "@/lib/tz";
import { addDaysISO } from "@/lib/week";
import { bestStreak, currentStreak, rate30 } from "./stats";
import type { HabitDTO } from "./types";

/** Hábitos ativos com histórico de ~1 ano (suficiente para sequência e mês). */
export async function getHabits(userId: string, today: string): Promise<HabitDTO[]> {
  const rows = await db
    .select()
    .from(habits)
    .where(and(eq(habits.userId, userId), eq(habits.archived, false)))
    .orderBy(asc(habits.createdAt));
  if (!rows.length) return [];

  const from = addDaysISO(today, -400);
  const logs = await db
    .select({ habitId: habitLogs.habitId, date: habitLogs.date, count: habitLogs.count })
    .from(habitLogs)
    .where(and(inArray(habitLogs.habitId, rows.map((r) => r.id)), gte(habitLogs.date, from)));

  const byHabit = new Map<string, Record<string, number>>();
  for (const l of logs) {
    if (!byHabit.has(l.habitId)) byHabit.set(l.habitId, {});
    byHabit.get(l.habitId)![l.date] = l.count;
  }

  return rows.map((r) => {
    const map = byHabit.get(r.id) ?? {};
    // Considera a data de criação, mas também registros anteriores (ex.: marcou dias passados).
    const firstLog = Object.keys(map).sort()[0];
    const created = utcToZoned(r.createdAt, APP_TIMEZONE).date;
    const createdDate = firstLog && firstLog < created ? firstLog : created;
    const h = { daysOfWeek: r.daysOfWeek, targetPerDay: r.targetPerDay, createdDate };
    return {
      id: r.id,
      name: r.name,
      icon: r.icon,
      color: r.color,
      daysOfWeek: r.daysOfWeek,
      targetPerDay: r.targetPerDay,
      logs: map,
      streak: currentStreak(h, map, today),
      best: bestStreak(h, map, today, from),
      rate30: rate30(h, map, today),
    };
  });
}
