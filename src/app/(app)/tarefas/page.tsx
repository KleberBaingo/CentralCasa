import { addMonths, endOfMonth, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PageHeader } from "@/components/page-header";
import { getTaskBoard } from "@/features/tasks/queries";
import { TasksView } from "@/features/tasks/tasks-view";
import { todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { addDaysISO, isISODate, weekDays, weekStart } from "@/lib/week";

export const dynamic = "force-dynamic";

type Search = { view?: string; semana?: string; mes?: string; nova?: string };

export default async function TarefasPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayISO();

  const { key, ...nav } =
    params.view === "calendario" ? monthNav(params.mes, today) : weekNav(params.semana, today);

  const { tasks, projects } = await getTaskBoard(user.id, nav.days[0], nav.days[nav.days.length - 1], today);

  return (
    <>
      <PageHeader title="Tarefas" subtitle="A semana e o calendário" crumb="Tarefas" />
      <TasksView key={key} today={today} tasks={tasks} projects={projects} openNew={params.nova === "1"} {...nav} />
    </>
  );
}

function weekNav(semana: string | undefined, today: string) {
  const start = weekStart(isISODate(semana) ? semana : today);
  const days = weekDays(start);
  const a = parseISO(days[0]);
  const b = parseISO(days[6]);
  const label =
    a.getMonth() === b.getMonth()
      ? `${format(a, "d")} a ${format(b, "d 'de' MMMM", { locale: ptBR })}`
      : `${format(a, "d 'de' MMM", { locale: ptBR })} a ${format(b, "d 'de' MMM", { locale: ptBR })}`;
  return {
    view: "semana" as const,
    key: `w-${start}`,
    days,
    label,
    prevHref: `/tarefas?view=semana&semana=${addDaysISO(start, -7)}`,
    nextHref: `/tarefas?view=semana&semana=${addDaysISO(start, 7)}`,
    todayHref: "/tarefas?view=semana",
  };
}

function monthNav(mes: string | undefined, today: string) {
  const month = mes && /^\d{4}-\d{2}$/.test(mes) ? mes : today.slice(0, 7);
  const first = `${month}-01`;
  const last = format(endOfMonth(parseISO(first)), "yyyy-MM-dd");
  const gridStart = weekStart(first);
  const gridEnd = addDaysISO(weekStart(last), 6);
  const days: string[] = [];
  for (let d = gridStart; d <= gridEnd; d = addDaysISO(d, 1)) days.push(d);
  const shift = (n: number) => format(addMonths(parseISO(first), n), "yyyy-MM");
  return {
    view: "calendario" as const,
    key: `m-${month}`,
    days,
    month,
    label: format(parseISO(first), "MMMM 'de' yyyy", { locale: ptBR }),
    prevHref: `/tarefas?view=calendario&mes=${shift(-1)}`,
    nextHref: `/tarefas?view=calendario&mes=${shift(1)}`,
    todayHref: "/tarefas?view=calendario",
  };
}
