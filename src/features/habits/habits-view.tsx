"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Flame, Plus, Trophy } from "lucide-react";
import { addDaysISO } from "@/lib/week";
import { createHabit } from "./actions";
import { HabitCheck, useHabitLogs } from "./habit-check";
import { HabitDialog, type HabitDialogState } from "./habit-dialog";
import { isScheduled, weekdayOf, WEEKDAY_SHORT, type HabitDTO } from "./types";

type Props = {
  view: "hoje" | "mes";
  today: string;
  habits: HabitDTO[];
  month: { key: string; label: string; days: string[]; prevHref: string; nextHref: string };
};

export function HabitsView({ view, today, habits, month }: Props) {
  const { logs, setCount } = useHabitLogs(habits);
  const [dialog, setDialog] = useState<HabitDialogState>(null);

  const todays = habits.filter((h) => isScheduled(h, today));
  const others = habits.filter((h) => !isScheduled(h, today));
  const doneToday = todays.filter((h) => (logs[h.id]?.[today] ?? 0) >= h.targetPerDay).length;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex rounded-[10px] border border-line bg-card p-0.5 text-[13px]">
          <Tab href="/habitos" active={view === "hoje"}>
            Hoje
          </Tab>
          <Tab href="/habitos?view=mes" active={view === "mes"}>
            Mês
          </Tab>
        </div>
        {view === "mes" && (
          <div className="flex items-center gap-2">
            <Arrow href={month.prevHref} label="Mês anterior">
              <ChevronLeft className="size-4" />
            </Arrow>
            <span className="min-w-36 text-center font-serif text-[22px] first-letter:uppercase">{month.label}</span>
            <Arrow href={month.nextHref} label="Próximo mês">
              <ChevronRight className="size-4" />
            </Arrow>
          </div>
        )}
        <button
          onClick={() => setDialog({ mode: "create" })}
          aria-label="Novo hábito"
          className="ml-auto flex items-center gap-2 rounded-full border border-dashed border-terracotta/60 py-1.5 pl-1.5 pr-1.5 text-[13px] hover:bg-card sm:pr-4"
        >
          <span className="grid size-6 place-items-center rounded-full bg-card-strong">
            <Plus className="size-3.5" />
          </span>
          <span className="max-sm:hidden">Novo hábito</span>
        </button>
      </div>

      {habits.length === 0 ? (
        <EmptyState onCreate={() => setDialog({ mode: "create" })} />
      ) : view === "hoje" ? (
        <div className="space-y-6">
          <ProgressBar done={doneToday} total={todays.length} />

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {todays.map((h) => (
              <HabitCard
                key={h.id}
                habit={h}
                today={today}
                logs={logs[h.id] ?? {}}
                onCount={(date, n) => setCount(h.id, date, n)}
                onEdit={() => setDialog({ mode: "edit", habit: h })}
              />
            ))}
          </div>

          {others.length > 0 && (
            <section>
              <p className="label mb-2">Hoje não é dia de</p>
              <div className="grid gap-3 opacity-75 md:grid-cols-2 xl:grid-cols-3">
                {others.map((h) => (
                  <HabitCard
                    key={h.id}
                    habit={h}
                    today={today}
                    logs={logs[h.id] ?? {}}
                    onCount={(date, n) => setCount(h.id, date, n)}
                    onEdit={() => setDialog({ mode: "edit", habit: h })}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <MonthTable habits={habits} logs={logs} days={month.days} today={today} onCount={setCount} onEdit={(h) => setDialog({ mode: "edit", habit: h })} />
      )}

      <HabitDialog state={dialog} onClose={() => setDialog(null)} />
    </>
  );
}

/* ───────────── Hoje ───────────── */

function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className="min-w-0 flex-1">
        <p className="font-serif text-2xl">
          {done} de {total} <span className="text-lg italic text-ink-soft">hábitos hoje</span>
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-card-strong">
          <div className="h-full rounded-full bg-forest transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <span className="font-serif text-4xl text-forest">{pct}%</span>
    </div>
  );
}

function HabitCard({
  habit,
  today,
  logs,
  onCount,
  onEdit,
}: {
  habit: HabitDTO;
  today: string;
  logs: Record<string, number>;
  onCount: (date: string, n: number) => void;
  onEdit: () => void;
}) {
  const last7 = Array.from({ length: 7 }, (_, i) => addDaysISO(today, i - 6));
  const count = logs[today] ?? 0;
  return (
    <div className="card flex items-center gap-3 p-4">
      <button onClick={onEdit} className="grid size-12 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: `${habit.color}22` }} aria-label={`Editar ${habit.name}`}>
        {habit.icon}
      </button>
      <div className="min-w-0 flex-1">
        <button onClick={onEdit} className="block max-w-full truncate text-left text-[15px] font-semibold">
          {habit.name}
        </button>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11px] text-ink-soft">
          <span className={clsx("flex items-center gap-0.5", habit.streak > 0 && "font-semibold text-terracotta-deep")}>
            <Flame className="size-3" /> {habit.streak} {habit.streak === 1 ? "dia" : "dias"}
          </span>
          <span className="flex items-center gap-0.5">
            <Trophy className="size-3" /> {habit.best}
          </span>
          <span>{habit.rate30}% em 30d</span>
        </p>
        <div className="mt-2 flex gap-1">
          {last7.map((d) => {
            const c = logs[d] ?? 0;
            const sched = isScheduled(habit, d);
            const done = c >= habit.targetPerDay;
            return (
              <button
                key={d}
                onClick={() => onCount(d, done ? 0 : habit.targetPerDay)}
                title={format(parseISO(d), "EEEE, d/MM", { locale: ptBR })}
                className={clsx(
                  "grid size-6 place-items-center rounded-full font-mono text-[9px] transition",
                  done ? "text-paper" : sched ? "border border-line bg-paper text-ink-soft" : "border border-dashed border-line/70 text-ink-soft/40",
                  d === today && "ring-1 ring-ink/30 ring-offset-1 ring-offset-card",
                )}
                style={
                  done
                    ? { background: habit.color }
                    : c > 0
                      ? { background: `${habit.color}40` }
                      : undefined
                }
              >
                {WEEKDAY_SHORT[weekdayOf(d)]}
              </button>
            );
          })}
        </div>
      </div>
      <HabitCheck habit={habit} count={count} onChange={(n) => onCount(today, n)} />
    </div>
  );
}

/* ───────────── Mês ───────────── */

function MonthTable({
  habits,
  logs,
  days,
  today,
  onCount,
  onEdit,
}: {
  habits: HabitDTO[];
  logs: Record<string, Record<string, number>>;
  days: string[];
  today: string;
  onCount: (habitId: string, date: string, n: number) => void;
  onEdit: (h: HabitDTO) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-[20px] border border-line/80 bg-card [scrollbar-width:thin]">
      <table className="border-separate border-spacing-0">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-card px-3 py-2 text-left">
              <span className="label">Hábito</span>
            </th>
            {days.map((d) => (
              <th key={d} className={clsx("px-0.5 py-2 text-center", d === today && "text-terracotta-deep")}>
                <span className="block font-mono text-[9px] text-ink-soft">{WEEKDAY_SHORT[weekdayOf(d)]}</span>
                <span className="font-mono text-[11px]">{Number(d.slice(8))}</span>
              </th>
            ))}
            <th className="px-3 py-2">
              <span className="label">Mês</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {habits.map((h) => {
            const hl = logs[h.id] ?? {};
            const planned = days.filter((d) => d <= today && isScheduled(h, d));
            const ok = planned.filter((d) => (hl[d] ?? 0) >= h.targetPerDay).length;
            return (
              <tr key={h.id}>
                <td className="sticky left-0 z-10 border-t border-line/60 bg-card px-3 py-1.5">
                  <button onClick={() => onEdit(h)} className="flex max-w-40 items-center gap-2 text-left text-[13px] font-semibold">
                    <span>{h.icon}</span>
                    <span className="truncate">{h.name}</span>
                  </button>
                </td>
                {days.map((d) => {
                  const c = hl[d] ?? 0;
                  const sched = isScheduled(h, d);
                  const future = d > today;
                  const done = c >= h.targetPerDay;
                  return (
                    <td key={d} className={clsx("border-t border-line/60 px-0.5 py-1.5", d === today && "bg-terracotta/[0.06]")}>
                      <button
                        disabled={future}
                        onClick={() => onCount(h.id, d, done ? 0 : h.targetPerDay)}
                        title={`${format(parseISO(d), "d/MM")}: ${c}/${h.targetPerDay}`}
                        className={clsx(
                          "block size-6 rounded-md transition",
                          future ? "bg-transparent" : sched ? "bg-paper ring-1 ring-inset ring-line hover:ring-ink-soft" : "bg-[repeating-linear-gradient(45deg,transparent_0_3px,var(--color-line)_3px_4px)]",
                        )}
                        style={done ? { background: h.color } : c > 0 ? { background: `${h.color}55` } : undefined}
                      />
                    </td>
                  );
                })}
                <td className="border-t border-line/60 px-3 text-right font-mono text-xs">
                  {planned.length ? Math.round((ok / planned.length) * 100) : 0}%
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ───────────── Vazio ───────────── */

const SUGGESTIONS = [
  { name: "Beber água", icon: "💧", color: "#4f8a8b", daysOfWeek: [0, 1, 2, 3, 4, 5, 6], targetPerDay: 8 },
  { name: "Ler 20 minutos", icon: "📚", color: "#c8843a", daysOfWeek: [0, 1, 2, 3, 4, 5, 6], targetPerDay: 1 },
  { name: "Meditar", icon: "🧘", color: "#5b58c4", daysOfWeek: [0, 1, 2, 3, 4, 5, 6], targetPerDay: 1 },
  { name: "Academia", icon: "💪", color: "#3f5234", daysOfWeek: [1, 3, 5], targetPerDay: 1 },
  { name: "Arrumar a casa", icon: "🧹", color: "#c56a92", daysOfWeek: [6], targetPerDay: 1 },
];

function EmptyState({ onCreate }: { onCreate: () => void }) {
  const [pending, start] = useTransition();
  return (
    <div className="card p-6 md:p-10">
      <p className="font-serif text-3xl">Comece com um hábito pequeno 🌱</p>
      <p className="mt-2 text-ink-soft">Toque numa sugestão para criar na hora, ou monte o seu.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.name}
            disabled={pending}
            onClick={() => start(() => createHabit(s))}
            className="rounded-full border border-line bg-paper px-4 py-2 text-sm hover:border-terracotta disabled:opacity-50"
          >
            {s.icon} {s.name}
          </button>
        ))}
        <button onClick={onCreate} className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-paper">
          + Criar o meu
        </button>
      </div>
    </div>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={clsx("rounded-[8px] px-3.5 py-1 transition", active ? "bg-forest font-semibold text-paper" : "hover:bg-card-strong")}>
      {children}
    </Link>
  );
}

function Arrow({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <Link href={href} aria-label={label} className="grid size-7 place-items-center rounded-full border border-line bg-card hover:border-terracotta">
      {children}
    </Link>
  );
}
