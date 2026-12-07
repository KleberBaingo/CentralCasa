export type HabitDTO = {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** 0 = domingo … 6 = sábado */
  daysOfWeek: number[];
  targetPerDay: number;
  /** Contagem por dia "YYYY-MM-DD" → vezes feitas. */
  logs: Record<string, number>;
  streak: number;
  best: number;
  /** % de dias cumpridos (entre os dias previstos) nos últimos 30 dias. */
  rate30: number;
};

export const HABIT_ICONS = ["💧", "🏃", "📚", "🧘", "🥗", "💊", "😴", "✍️", "🧹", "🌱", "🎸", "🦷", "💪", "🙏", "📵", "🐶", "🧴", "🚶", "☕", "💰"];
export const HABIT_COLORS = ["#3f5234", "#c8843a", "#5b58c4", "#4f8a8b", "#c56a92", "#b44a3a"];

export const WEEKDAY_SHORT = ["D", "S", "T", "Q", "Q", "S", "S"];
export const WEEKDAY_NAMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function weekdayOf(iso: string) {
  // Meio-dia evita qualquer efeito de fuso na conversão.
  return new Date(`${iso}T12:00:00Z`).getUTCDay();
}

export const isScheduled = (h: Pick<HabitDTO, "daysOfWeek">, iso: string) => h.daysOfWeek.includes(weekdayOf(iso));
