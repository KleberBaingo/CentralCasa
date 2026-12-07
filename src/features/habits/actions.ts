"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { habitLogs, habits } from "@/db/schema";
import { todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { isISODate } from "@/lib/week";
import { HABIT_COLORS, HABIT_ICONS } from "./types";

export type HabitInput = {
  name: string;
  icon: string;
  color: string;
  daysOfWeek: number[];
  targetPerDay: number;
};

function clean(input: HabitInput) {
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 80) : "";
  if (!name) throw new Error("Dê um nome ao hábito");
  const days = [...new Set((input.daysOfWeek ?? []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
  if (!days.length) throw new Error("Escolha pelo menos um dia da semana");
  return {
    name,
    icon: HABIT_ICONS.includes(input.icon) ? input.icon : HABIT_ICONS[0],
    color: HABIT_COLORS.includes(input.color) ? input.color : HABIT_COLORS[0],
    daysOfWeek: days,
    targetPerDay: Math.min(50, Math.max(1, Math.round(Number(input.targetPerDay) || 1))),
  };
}

function refresh() {
  revalidatePath("/", "layout");
}

async function own(userId: string, id: string) {
  const [h] = await db
    .select({ id: habits.id, target: habits.targetPerDay })
    .from(habits)
    .where(and(eq(habits.id, id), eq(habits.userId, userId)));
  if (!h) throw new Error("Hábito não encontrado");
  return h;
}

export async function createHabit(input: HabitInput) {
  const user = await requireUser();
  await db.insert(habits).values({ userId: user.id, ...clean(input) });
  refresh();
}

export async function updateHabit(id: string, input: HabitInput) {
  const user = await requireUser();
  await own(user.id, id);
  await db.update(habits).set(clean(input)).where(eq(habits.id, id));
  refresh();
}

export async function archiveHabit(id: string) {
  const user = await requireUser();
  await own(user.id, id);
  await db.update(habits).set({ archived: true }).where(eq(habits.id, id));
  refresh();
}

export async function deleteHabit(id: string) {
  const user = await requireUser();
  await own(user.id, id);
  await db.delete(habits).where(eq(habits.id, id));
  refresh();
}

/** Define quantas vezes o hábito foi feito num dia (0 apaga o registro). Não aceita datas futuras. */
export async function setHabitCount(id: string, date: string, count: number) {
  const user = await requireUser();
  const h = await own(user.id, id);
  if (!isISODate(date) || date > todayISO()) throw new Error("Data inválida");
  const value = Math.min(h.target * 3, Math.max(0, Math.round(count)));

  if (value === 0) {
    await db.delete(habitLogs).where(and(eq(habitLogs.habitId, id), eq(habitLogs.date, date)));
  } else {
    await db
      .insert(habitLogs)
      .values({ habitId: id, date, count: value })
      .onConflictDoUpdate({ target: [habitLogs.habitId, habitLogs.date], set: { count: value } });
  }
  refresh();
}
