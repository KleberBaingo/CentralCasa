import Link from "next/link";
import { and, count, eq, lt, ne, inArray } from "drizzle-orm";
import { db } from "@/db";
import { contentItems, habits, tasks } from "@/db/schema";
import { MiniCalendar } from "@/features/agenda/mini-calendar";
import { getAgenda } from "@/features/agenda/queries";
import { monthNav } from "@/lib/calendar-nav";
import { requireUser } from "@/lib/session";
import { greeting, longDate, todayISO } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await requireUser();
  const today = todayISO();
  const cal = monthNav("/agenda", undefined, today, "mes");
  const weekday = new Date(`${today}T12:00:00`).getDay();

  const [[todayCount], [overdueCount], [doneToday], activeHabits, agenda, [contentInProgress]] =
    await Promise.all([
      db
        .select({ n: count() })
        .from(tasks)
        .where(and(eq(tasks.userId, user.id), eq(tasks.date, today), ne(tasks.status, "done"))),
      db
        .select({ n: count() })
        .from(tasks)
        .where(and(eq(tasks.userId, user.id), lt(tasks.date, today), ne(tasks.status, "done"))),
      db
        .select({ n: count() })
        .from(tasks)
        .where(and(eq(tasks.userId, user.id), eq(tasks.date, today), eq(tasks.status, "done"))),
      db
        .select({ id: habits.id, days: habits.daysOfWeek })
        .from(habits)
        .where(and(eq(habits.userId, user.id), eq(habits.archived, false))),
      getAgenda(user.id, cal.days[0], cal.days[cal.days.length - 1]),
      db
        .select({ n: count() })
        .from(contentItems)
        .where(
          and(
            eq(contentItems.userId, user.id),
            inArray(contentItems.stage, ["creating", "review", "changes"]),
          ),
        ),
    ]);

  const todayEvents = agenda.occurrences.filter((o) => o.date === today);
  const habitsToday = activeHabits.filter((h) => h.days.includes(weekday)).length;
  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Saudação */}
      <section className="card relative overflow-hidden p-6 md:p-10">
        <p className="label mb-3">Central / Início · {longDate()}</p>
        <h1 className="font-serif text-4xl md:text-6xl">
          {greeting()}, <span className="italic">{firstName}</span>
        </h1>
        <p className="label mt-4 !text-ink">
          Você tem {plural(todayCount.n, "tarefa", "tarefas")} para hoje, {plural(habitsToday, "hábito", "hábitos")} e{" "}
          {plural(todayEvents.length, "compromisso", "compromissos")}.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {[
            ["Tarefa", "/tarefas?nova=1"],
            ["Hábito", "/habitos"],
            ["Compromisso", "/agenda?novo=1"],
            ["Ideia de conteúdo", "/conteudo"],
          ].map(([label, href]) => (
            <Link
              key={label}
              href={href}
              className="rounded-full border border-dashed border-line bg-paper px-4 py-1.5 text-sm hover:border-terracotta"
            >
              + {label}
            </Link>
          ))}
        </div>
      </section>

      {/* Cards de resumo */}
      <section className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
        <SummaryCard href="/tarefas" title="Tarefas">
          <Stat value={overdueCount.n} label="Atrasadas" tone="danger" />
          <Stat value={todayCount.n} label="Hoje" />
          <Stat value={doneToday.n} label="Feitas hoje" />
        </SummaryCard>

        <MiniCalendar
          days={cal.days}
          month={cal.month}
          today={today}
          occurrences={agenda.occurrences}
          deadlines={agenda.deadlines}
        />

        <SummaryCard href="/conteudo" title="Conteúdo" dark>
          <Stat value={contentInProgress.n} label="Em produção" light />
          <Stat value={habitsToday} label="Hábitos hoje" light />
        </SummaryCard>
      </section>
    </div>
  );
}

function SummaryCard({
  title,
  href,
  dark,
  children,
}: {
  title: string;
  href: string;
  dark?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={dark ? "rounded-[var(--radius-card)] bg-forest p-6 text-paper" : "card p-6"}>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-serif text-2xl">{title}</h2>
        <Link
          href={href}
          className={
            dark
              ? "rounded-full bg-paper px-3 py-1 text-xs font-semibold text-forest"
              : "rounded-full bg-forest px-3 py-1 text-xs font-semibold text-paper"
          }
        >
          ABRIR
        </Link>
      </div>
      <div className="flex flex-wrap gap-8">{children}</div>
    </div>
  );
}

function Stat({ value, label, tone, light }: { value: number; label: string; tone?: "danger"; light?: boolean }) {
  return (
    <div>
      <p className={`font-serif text-4xl ${tone === "danger" && value > 0 ? "text-danger" : ""}`}>{value}</p>
      <p className={`label ${light ? "!text-paper/70" : ""}`}>{label}</p>
    </div>
  );
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}
