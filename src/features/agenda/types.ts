export type EventRepeat = "daily" | "weekly" | "monthly" | "yearly";

export const EVENT_REPEATS: { id: EventRepeat; label: string }[] = [
  { id: "daily", label: "Todo dia" },
  { id: "weekly", label: "Toda semana" },
  { id: "monthly", label: "Todo mês" },
  { id: "yearly", label: "Todo ano" },
];

export const EVENT_COLORS = ["#5b58c4", "#3f5234", "#c8843a", "#b44a3a", "#c56a92", "#4f8a8b"];
export const DEFAULT_EVENT_COLOR = EVENT_COLORS[0];

/** Dados da série (o compromisso original), em horário local — usados para editar. */
export type EventSeries = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  color: string;
  allDay: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  repeat: EventRepeat | null;
};

/** Uma ocorrência visível no calendário (um compromisso repetido gera várias). */
export type EventOccurrence = {
  key: string;
  /** Dia local "YYYY-MM-DD" em que aparece. */
  date: string;
  startTime: string;
  endTime: string;
  /** Minutos desde 00:00 (para posicionar na grade da semana). */
  startMin: number;
  endMin: number;
  /** Compromisso de vários dias: este pedaço continua no dia seguinte / veio do anterior. */
  continues: boolean;
  series: EventSeries;
};

/** Prazo que aparece na agenda: tarefa, entrega de conteúdo ou pagamento de publi a receber. */
export type Deadline = {
  id: string;
  kind: "task" | "content" | "payment";
  title: string;
  date: string;
  period: "any" | "morning" | "afternoon" | "night";
  done: boolean;
  /** Para onde levar ao tocar. */
  href: string;
};

/** Texto curto à direita do prazo. */
export const deadlineTag = (d: Deadline) =>
  d.kind === "content" ? "entrega" : d.kind === "payment" ? "receber" : { any: "qualquer hora", morning: "manhã", afternoon: "tarde", night: "noite" }[d.period];

export const deadlineIcon = (d: Deadline) => (d.kind === "payment" ? "$" : d.kind === "content" ? "⚑" : "○");

export const isEventRepeat = (v: unknown): v is EventRepeat => EVENT_REPEATS.some((r) => r.id === v);

/** Cor das bolinhas/itens de posts agendados (módulo Conteúdo). */
export const POST_COLOR = "#d9a037";
