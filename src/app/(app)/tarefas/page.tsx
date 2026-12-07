import { PageHeader } from "@/components/page-header";
import { getTaskBoard } from "@/features/tasks/queries";
import { WeekBoard } from "@/features/tasks/week-board";
import { todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { addDaysISO, isISODate, weekDays, weekStart } from "@/lib/week";

export const dynamic = "force-dynamic";

export default async function TarefasPage({
  searchParams,
}: {
  searchParams: Promise<{ semana?: string; nova?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayISO();
  const start = weekStart(isISODate(params.semana) ? params.semana : today);
  const days = weekDays(start);

  const { tasks, projects } = await getTaskBoard(user.id, days[0], days[6], today);

  return (
    <>
      <PageHeader title="Tarefas" subtitle="A semana e o que ficou para trás" crumb="Tarefas" />
      <WeekBoard
        key={start}
        weekStart={start}
        days={days}
        today={today}
        prevWeek={addDaysISO(start, -7)}
        nextWeek={addDaysISO(start, 7)}
        tasks={tasks}
        projects={projects}
        openNew={params.nova === "1"}
      />
    </>
  );
}
