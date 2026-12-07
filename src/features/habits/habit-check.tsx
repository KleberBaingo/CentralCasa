"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import clsx from "clsx";
import { Check, Minus } from "lucide-react";
import { setHabitCount } from "./actions";
import type { HabitDTO } from "./types";

/** Estado local dos registros, com atualização otimista. */
export function useHabitLogs(habits: HabitDTO[]) {
  const [logs, setLogs] = useState(() => Object.fromEntries(habits.map((h) => [h.id, h.logs])));
  const [, start] = useTransition();
  // Sincroniza só quando o CONTEÚDO vindo do servidor muda (não a cada nova lista criada no render),
  // senão o componente entra em ciclo infinito e trava a navegação.
  const signature = useMemo(() => JSON.stringify(habits.map((h) => [h.id, h.logs])), [habits]);
  useEffect(() => {
    setLogs(Object.fromEntries((JSON.parse(signature) as [string, Record<string, number>][])));
  }, [signature]);

  function setCount(habitId: string, date: string, count: number) {
    setLogs((all) => ({ ...all, [habitId]: { ...all[habitId], [date]: count } }));
    start(() => setHabitCount(habitId, date, count));
  }
  return { logs, setCount };
}

/** Botão redondo: toque para marcar (ou somar, se a meta for maior que 1). Anel mostra o progresso. */
export function HabitCheck({
  habit,
  count,
  onChange,
  size = 52,
}: {
  habit: HabitDTO;
  count: number;
  onChange: (count: number) => void;
  size?: number;
}) {
  const target = habit.targetPerDay;
  const done = count >= target;
  const progress = Math.min(1, count / target);
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;

  return (
    <div className="flex items-center gap-1.5">
      {target > 1 && count > 0 && (
        <button
          onClick={() => onChange(count - 1)}
          className="grid size-7 place-items-center rounded-full border border-line text-ink-soft hover:bg-card-strong"
          aria-label="Diminuir"
        >
          <Minus className="size-3.5" />
        </button>
      )}
      <button
        onClick={() => onChange(target === 1 ? (done ? 0 : 1) : done ? 0 : count + 1)}
        className="relative grid shrink-0 place-items-center rounded-full transition active:scale-95"
        style={{ width: size, height: size }}
        aria-label={done ? `Desmarcar ${habit.name}` : `Marcar ${habit.name}`}
      >
        <svg width={size} height={size} className="absolute inset-0 -rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={3} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={habit.color}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - progress)}
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>
        <span
          className={clsx("grid place-items-center rounded-full transition", done ? "text-paper" : "text-ink")}
          style={{ width: size - 12, height: size - 12, background: done ? habit.color : "transparent" }}
        >
          {done ? (
            <Check className="size-5" strokeWidth={3} />
          ) : target > 1 ? (
            <span className="font-mono text-xs font-semibold">
              {count}/{target}
            </span>
          ) : null}
        </span>
      </button>
    </div>
  );
}
