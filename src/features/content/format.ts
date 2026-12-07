import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

/** "qua, 9/12 · 19:45" — funciona no servidor e no navegador. */
export function scheduleLabel(date: string, time: string | null) {
  return `${format(parseISO(date), "EEE, d/MM", { locale: ptBR })}${time ? ` · ${time}` : ""}`;
}
