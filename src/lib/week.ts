import { addDays, addMonths, format, isValid, parseISO, startOfWeek } from "date-fns";

/** Trabalhamos com datas como texto "YYYY-MM-DD" (mesmo formato da coluna `date` do banco). */
export type ISODate = string;

const toISO = (d: Date): ISODate => format(d, "yyyy-MM-dd");

export function isISODate(v: unknown): v is ISODate {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && isValid(parseISO(v));
}

/** Segunda-feira da semana que contém `iso`. */
export function weekStart(iso: ISODate): ISODate {
  return toISO(startOfWeek(parseISO(iso), { weekStartsOn: 1 }));
}

export function addDaysISO(iso: ISODate, days: number): ISODate {
  return toISO(addDays(parseISO(iso), days));
}

export function weekDays(start: ISODate): ISODate[] {
  return Array.from({ length: 7 }, (_, i) => addDaysISO(start, i));
}

export type Recurrence = "daily" | "weekdays" | "weekly" | "monthly";

export const RECURRENCES: { id: Recurrence; label: string }[] = [
  { id: "daily", label: "Todo dia" },
  { id: "weekdays", label: "Dias úteis (seg–sex)" },
  { id: "weekly", label: "Toda semana" },
  { id: "monthly", label: "Todo mês" },
];

export function isRecurrence(v: unknown): v is Recurrence {
  return RECURRENCES.some((r) => r.id === v);
}

/** Próxima data de uma tarefa que se repete. */
export function nextOccurrence(iso: ISODate, rule: Recurrence): ISODate {
  const d = parseISO(iso);
  switch (rule) {
    case "daily":
      return toISO(addDays(d, 1));
    case "weekly":
      return toISO(addDays(d, 7));
    case "monthly":
      return toISO(addMonths(d, 1));
    case "weekdays": {
      let n = addDays(d, 1);
      while (n.getDay() === 0 || n.getDay() === 6) n = addDays(n, 1);
      return toISO(n);
    }
  }
}
