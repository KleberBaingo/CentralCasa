import { PageHeader } from "@/components/page-header";
import { getTaskBoard } from "@/features/tasks/queries";
import { TasksView } from "@/features/tasks/tasks-view";
import { monthNav, weekNav } from "@/lib/calendar-nav";
import { todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

type Search = { view?: string; semana?: string; mes?: string; nova?: string };

export default async function TarefasPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayISO();

  const { key, ...nav } =
    params.view === "calendario"
      ? { view: "calendario" as const, ...monthNav("/tarefas", params.mes, today, "calendario") }
      : { view: "semana" as const, ...weekNav("/tarefas", params.semana, today) };

  const { tasks, projects } = await getTaskBoard(user.id, nav.days[0], nav.days[nav.days.length - 1], today);

  return (
    <>
      <PageHeader title="Tarefas" subtitle="A semana e o calendário" crumb="Tarefas" />
      <TasksView key={key} today={today} tasks={tasks} projects={projects} openNew={params.nova === "1"} {...nav} />
    </>
  );
}
