import type { Recurrence } from "@/lib/week";

export type Period = "any" | "morning" | "afternoon" | "night";
export type TaskStatus = "todo" | "doing" | "done";

export type TaskDTO = {
  id: string;
  title: string;
  notes: string | null;
  status: TaskStatus;
  /** "YYYY-MM-DD" ou null (sem data). */
  date: string | null;
  period: Period;
  position: number;
  projectId: string | null;
  assigneeId: string | null;
  recurrence: Recurrence | null;
  checklistDone: number;
  checklistTotal: number;
};

export type ProjectDTO = { id: string; name: string; color: string };

export type ChecklistItemDTO = { id: string; text: string; done: boolean };

export const PERIODS: { id: Period; label: string; icon: string }[] = [
  { id: "any", label: "Qualquer hora", icon: "◷" },
  { id: "morning", label: "Manhã", icon: "☀" },
  { id: "afternoon", label: "Tarde", icon: "☼" },
  { id: "night", label: "Noite", icon: "☾" },
];

export const STATUSES: { id: TaskStatus; label: string }[] = [
  { id: "todo", label: "Falta fazer" },
  { id: "doing", label: "Fazendo" },
  { id: "done", label: "Concluída" },
];

export const PROJECT_COLORS = ["#c8843a", "#3f5234", "#b44a3a", "#6b6fb5", "#c56a92", "#4f8a8b", "#8a6d3b"];

/** Chave de uma "caixinha" do quadro: dia + período. Sem data = "inbox". */
export const sectionKey = (date: string | null, period: Period) => `${date ?? "inbox"}|${period}`;

export function parseSectionKey(key: string): { date: string | null; period: Period } {
  const [d, p] = key.split("|");
  return { date: d === "inbox" ? null : d, period: p as Period };
}
