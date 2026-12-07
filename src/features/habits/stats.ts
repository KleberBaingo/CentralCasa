import { addDaysISO } from "@/lib/week";
import { isScheduled } from "./types";

type HabitLike = { daysOfWeek: number[]; targetPerDay: number; createdDate: string };

const done = (logs: Record<string, number>, d: string, target: number) => (logs[d] ?? 0) >= target;

/**
 * Sequência atual: dias previstos seguidos cumpridos, contando para trás a partir de hoje.
 * Se hoje ainda não foi cumprido, começa de ontem (o dia ainda não acabou).
 */
export function currentStreak(h: HabitLike, logs: Record<string, number>, today: string): number {
  let d = done(logs, today, h.targetPerDay) || !isScheduled(h, today) ? today : addDaysISO(today, -1);
  let streak = 0;
  for (let i = 0; i < 800 && d >= h.createdDate; i++) {
    if (isScheduled(h, d)) {
      if (!done(logs, d, h.targetPerDay)) break;
      streak++;
    }
    d = addDaysISO(d, -1);
  }
  return streak;
}

/** Maior sequência no histórico carregado. */
export function bestStreak(h: HabitLike, logs: Record<string, number>, today: string, from: string): number {
  let best = 0;
  let run = 0;
  const start = from > h.createdDate ? from : h.createdDate;
  for (let d = start; d <= today; d = addDaysISO(d, 1)) {
    if (!isScheduled(h, d)) continue;
    if (done(logs, d, h.targetPerDay)) best = Math.max(best, ++run);
    else if (d !== today) run = 0;
  }
  return best;
}

/** % cumprido nos últimos 30 dias (só dias previstos, desde a criação). */
export function rate30(h: HabitLike, logs: Record<string, number>, today: string): number {
  let planned = 0;
  let ok = 0;
  for (let i = 0; i < 30; i++) {
    const d = addDaysISO(today, -i);
    if (d < h.createdDate) break;
    if (!isScheduled(h, d)) continue;
    if (d === today && !done(logs, d, h.targetPerDay)) continue; // hoje ainda está em aberto
    planned++;
    if (done(logs, d, h.targetPerDay)) ok++;
  }
  return planned ? Math.round((ok / planned) * 100) : 0;
}
