export const APP_TIMEZONE = process.env.APP_TIMEZONE ?? "America/Sao_Paulo";

/** Data de hoje no fuso do app, no formato YYYY-MM-DD (o mesmo das colunas `date`). */
export function todayISO(timeZone = APP_TIMEZONE): string {
  // en-CA formata como 2026-12-06
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());
}

export function greeting(timeZone = APP_TIMEZONE): string {
  const hour = Number(
    new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hour12: false, timeZone }).format(new Date()),
  );
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

export function longDate(timeZone = APP_TIMEZONE): string {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  }).format(new Date());
}

/** Início e fim do dia de hoje (no fuso do app) como instantes UTC — útil para filtrar eventos. */
export function todayRange(timeZone = APP_TIMEZONE): { start: Date; end: Date } {
  const iso = todayISO(timeZone);
  const offset = tzOffsetMinutes(timeZone);
  const start = new Date(`${iso}T00:00:00Z`);
  start.setUTCMinutes(start.getUTCMinutes() - offset);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

function tzOffsetMinutes(timeZone: string): number {
  const now = new Date();
  const local = new Date(now.toLocaleString("en-US", { timeZone }));
  const utc = new Date(now.toLocaleString("en-US", { timeZone: "UTC" }));
  return Math.round((local.getTime() - utc.getTime()) / 60000);
}
