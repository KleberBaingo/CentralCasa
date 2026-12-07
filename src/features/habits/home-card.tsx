"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";
import { HabitCheck, useHabitLogs } from "./habit-check";
import { isScheduled, type HabitDTO } from "./types";

export function HabitsHomeCard({ habits, today }: { habits: HabitDTO[]; today: string }) {
  const todays = useMemo(() => habits.filter((h) => isScheduled(h, today)), [habits, today]);
  const { logs, setCount } = useHabitLogs(todays);
  const done = todays.filter((h) => (logs[h.id]?.[today] ?? 0) >= h.targetPerDay).length;

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-2xl">
          Hábitos{" "}
          {todays.length > 0 && (
            <span className="font-mono text-xs text-ink-soft">
              {done}/{todays.length}
            </span>
          )}
        </h2>
        <Link href="/habitos" className="rounded-full bg-forest px-3 py-1 text-xs font-semibold text-paper">
          ABRIR
        </Link>
      </div>
      {todays.length === 0 ? (
        <p className="text-sm text-ink-soft">
          {habits.length ? "Nenhum hábito previsto para hoje." : "Crie seu primeiro hábito em Hábitos."}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {todays.map((h) => (
            <li key={h.id} className="flex items-center gap-3">
              <span className="text-xl">{h.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{h.name}</span>
                {h.streak > 0 && (
                  <span className="flex items-center gap-0.5 text-[11px] text-terracotta-deep">
                    <Flame className="size-3" /> {h.streak} {h.streak === 1 ? "dia" : "dias"}
                  </span>
                )}
              </span>
              <HabitCheck habit={h} count={logs[h.id]?.[today] ?? 0} onChange={(n) => setCount(h.id, today, n)} size={40} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
