import { CalendarDays, Clapperboard, Flame, House, ListChecks, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

// Para adicionar um módulo novo (ex.: Financeiro), basta incluir uma linha aqui.
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Início", icon: House },
  { href: "/tarefas", label: "Tarefas", icon: ListChecks },
  { href: "/habitos", label: "Hábitos", icon: Flame },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/conteudo", label: "Conteúdo", icon: Clapperboard },
];
