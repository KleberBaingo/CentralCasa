import { addMonths, endOfMonth, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { addDaysISO, isISODate, weekDays, weekStart } from "./week";

/** Navegação de semana: dias, título e links anterior/próxima. */
export function weekNav(base: string, semana: string | undefined, today: string, view = "semana") {
  const start = weekStart(isISODate(semana) ? semana : today);
  const days = weekDays(start);
  const a = parseISO(days[0]);
  const b = parseISO(days[6]);
  const label =
    a.getMonth() === b.getMonth()
      ? `${format(a, "d")} a ${format(b, "d 'de' MMMM", { locale: ptBR })}`
      : `${format(a, "d 'de' MMM", { locale: ptBR })} a ${format(b, "d 'de' MMM", { locale: ptBR })}`;
  return {
    key: `w-${start}`,
    days,
    label,
    prevHref: `${base}?view=${view}&semana=${addDaysISO(start, -7)}`,
    nextHref: `${base}?view=${view}&semana=${addDaysISO(start, 7)}`,
    todayHref: `${base}?view=${view}`,
  };
}

/** Navegação de mês: grade completa (segunda a domingo), título e links. */
export function monthNav(base: string, mes: string | undefined, today: string, view: string) {
  const month = mes && /^\d{4}-\d{2}$/.test(mes) ? mes : today.slice(0, 7);
  const first = `${month}-01`;
  const last = format(endOfMonth(parseISO(first)), "yyyy-MM-dd");
  const gridEnd = addDaysISO(weekStart(last), 6);
  const days: string[] = [];
  for (let d = weekStart(first); d <= gridEnd; d = addDaysISO(d, 1)) days.push(d);
  const shift = (n: number) => format(addMonths(parseISO(first), n), "yyyy-MM");
  return {
    key: `m-${month}`,
    days,
    month,
    label: format(parseISO(first), "MMMM 'de' yyyy", { locale: ptBR }),
    prevHref: `${base}?view=${view}&mes=${shift(-1)}`,
    nextHref: `${base}?view=${view}&mes=${shift(1)}`,
    todayHref: `${base}?view=${view}`,
  };
}
