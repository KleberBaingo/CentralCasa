/**
 * Conversões de fuso horário sem bibliotecas extras.
 * O banco guarda instantes em UTC (timestamptz); a interface trabalha com data/hora locais (APP_TIMEZONE).
 */

function parts(at: Date, timeZone: string) {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return { y: get("year"), m: get("month"), d: get("day"), h: get("hour"), min: get("minute"), s: get("second") };
}

/** Diferença (em minutos) entre o horário local do fuso e UTC naquele instante. */
export function tzOffsetMinutes(at: Date, timeZone: string): number {
  const p = parts(at, timeZone);
  const asUTC = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return Math.round((asUTC - at.getTime()) / 60000);
}

/** "2026-12-06" + "14:30" no fuso → instante UTC. */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const guess = new Date(`${date}T${time}:00Z`);
  const off = tzOffsetMinutes(guess, timeZone);
  let result = new Date(guess.getTime() - off * 60000);
  const off2 = tzOffsetMinutes(result, timeZone);
  if (off2 !== off) result = new Date(guess.getTime() - off2 * 60000);
  return result;
}

/** Instante UTC → data/hora no fuso. */
export function utcToZoned(at: Date, timeZone: string) {
  const p = parts(at, timeZone);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${p.y}-${pad(p.m)}-${pad(p.d)}`,
    time: `${pad(p.h)}:${pad(p.min)}`,
    minutes: p.h * 60 + p.min,
  };
}
