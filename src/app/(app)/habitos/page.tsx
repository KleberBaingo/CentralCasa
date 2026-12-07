import { addMonths, endOfMonth, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PageHeader } from "@/components/page-header";
import { getHabits } from "@/features/habits/queries";
import { HabitsView } from "@/features/habits/habits-view";
import { todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { addDaysISO } from "@/lib/week";

export const dynamic = "force-dynamic";

export default async function HabitosPage({ searchParams }: { searchParams: Promise<{ view?: string; mes?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayISO();
  const habits = await getHabits(user.id, today);

  const m = params.mes && /^\d{4}-\d{2}$/.test(params.mes) ? params.mes : today.slice(0, 7);
  const first = `${m}-01`;
  const last = format(endOfMonth(parseISO(first)), "yyyy-MM-dd");
  const days: string[] = [];
  for (let d = first; d <= last; d = addDaysISO(d, 1)) days.push(d);
  const shift = (n: number) => format(addMonths(parseISO(first), n), "yyyy-MM");

  return (
    <>
      <PageHeader title="Hábitos" subtitle="Um dia de cada vez" crumb="Hábitos" />
      <HabitsView
        view={params.view === "mes" ? "mes" : "hoje"}
        today={today}
        habits={habits}
        month={{
          key: m,
          label: format(parseISO(first), "MMMM 'de' yyyy", { locale: ptBR }),
          days,
          prevHref: `/habitos?view=mes&mes=${shift(-1)}`,
          nextHref: `/habitos?view=mes&mes=${shift(1)}`,
        }}
      />
    </>
  );
}
