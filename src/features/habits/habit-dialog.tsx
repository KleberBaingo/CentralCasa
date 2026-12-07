"use client";

import { useEffect, useState, useTransition } from "react";
import clsx from "clsx";
import { Archive, Check, Minus, Plus, Trash2, X } from "lucide-react";
import { archiveHabit, createHabit, deleteHabit, updateHabit } from "./actions";
import { HABIT_COLORS, HABIT_ICONS, WEEKDAY_NAMES, type HabitDTO } from "./types";

export type HabitDialogState = { mode: "create" } | { mode: "edit"; habit: HabitDTO } | null;

export function HabitDialog({ state, onClose }: { state: HabitDialogState; onClose: () => void }) {
  if (!state) return null;
  return <Form key={state.mode === "edit" ? state.habit.id : "new"} state={state} onClose={onClose} />;
}

const PRESETS: { label: string; days: number[] }[] = [
  { label: "Todo dia", days: [0, 1, 2, 3, 4, 5, 6] },
  { label: "Dias úteis", days: [1, 2, 3, 4, 5] },
  { label: "Fim de semana", days: [0, 6] },
];

function Form({ state, onClose }: { state: NonNullable<HabitDialogState>; onClose: () => void }) {
  const h = state.mode === "edit" ? state.habit : null;
  const [name, setName] = useState(h?.name ?? "");
  const [icon, setIcon] = useState(h?.icon ?? HABIT_ICONS[0]);
  const [color, setColor] = useState(h?.color ?? HABIT_COLORS[0]);
  const [days, setDays] = useState<number[]>(h?.daysOfWeek ?? [0, 1, 2, 3, 4, 5, 6]);
  const [target, setTarget] = useState(h?.targetPerDay ?? 1);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggleDay = (d: number) => setDays((l) => (l.includes(d) ? l.filter((x) => x !== d) : [...l, d]));

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const data = { name, icon, color, daysOfWeek: days, targetPerDay: target };
    start(async () => {
      try {
        if (h) await updateHabit(h.id, data);
        else await createHabit(data);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Não foi possível salvar");
      }
    });
  }

  const run = (fn: () => Promise<void>) =>
    start(async () => {
      await fn();
      onClose();
    });

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-end bg-ink/25 backdrop-blur-[2px] md:items-stretch" onMouseDown={onClose}>
      <form
        onSubmit={save}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full flex-col overflow-y-auto rounded-t-3xl bg-paper p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl md:h-full md:max-h-none md:max-w-md md:rounded-none md:border-l md:border-line"
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="label">{h ? "Editar hábito" : "Novo hábito"}</p>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-card" aria-label="Fechar">
            <X className="size-4" />
          </button>
        </div>

        <div className="mb-5 flex items-center gap-3">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl text-3xl" style={{ background: `${color}22` }}>
            {icon}
          </span>
          <input
            autoFocus={!h}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Beber água, ler, meditar…"
            className="w-full bg-transparent font-serif text-3xl outline-none placeholder:text-ink-soft/50"
          />
        </div>

        <Field label="Ícone">
          <div className="grid grid-cols-10 gap-1">
            {HABIT_ICONS.map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIcon(i)}
                className={clsx("grid aspect-square place-items-center rounded-lg text-lg", icon === i ? "bg-card-strong ring-1 ring-terracotta" : "hover:bg-card")}
              >
                {i}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Cor">
          <div className="flex gap-2">
            {HABIT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="grid size-8 place-items-center rounded-full"
                style={{ background: c, boxShadow: color === c ? `0 0 0 2px var(--color-paper), 0 0 0 4px ${c}` : undefined }}
                aria-label={`Cor ${c}`}
              >
                {color === c && <Check className="size-4 text-paper" strokeWidth={3} />}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Dias">
          <div className="mb-2 flex gap-1.5">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => toggleDay(d)}
                className={clsx(
                  "flex-1 rounded-lg py-2 text-xs font-semibold transition",
                  days.includes(d) ? "text-paper" : "bg-card text-ink-soft hover:bg-card-strong",
                )}
                style={days.includes(d) ? { background: color } : undefined}
              >
                {WEEKDAY_NAMES[d]}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {PRESETS.map((p) => (
              <button key={p.label} type="button" onClick={() => setDays(p.days)} className="text-[11px] text-terracotta-deep hover:underline">
                {p.label}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Meta por dia">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setTarget((t) => Math.max(1, t - 1))} className="grid size-9 place-items-center rounded-full border border-line hover:bg-card">
              <Minus className="size-4" />
            </button>
            <span className="w-16 text-center font-serif text-3xl">{target}</span>
            <button type="button" onClick={() => setTarget((t) => Math.min(50, t + 1))} className="grid size-9 place-items-center rounded-full border border-line hover:bg-card">
              <Plus className="size-4" />
            </button>
            <span className="text-sm text-ink-soft">{target === 1 ? "vez (só marcar feito)" : "vezes por dia"}</span>
          </div>
        </Field>

        {error && <p className="mb-3 text-sm text-danger">{error}</p>}

        {h && confirmDelete && (
          <div className="mb-3 rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm">
            Excluir apaga também todo o histórico de <b>{h.name}</b>. Prefere arquivar?
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => run(() => deleteHabit(h.id))} className="rounded-full bg-danger px-3 py-1 text-xs font-semibold text-paper">
                Excluir de vez
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-full px-3 py-1 text-xs hover:bg-card">
                Cancelar
              </button>
            </div>
          </div>
        )}

        <div className="mt-auto flex items-center gap-1 pt-2">
          {h && (
            <>
              <button type="button" onClick={() => run(() => archiveHabit(h.id))} disabled={pending} className="rounded-full p-2.5 text-ink-soft hover:bg-card" title="Arquivar (guarda o histórico)" aria-label="Arquivar">
                <Archive className="size-4" />
              </button>
              <button type="button" onClick={() => setConfirmDelete(true)} disabled={pending} className="rounded-full p-2.5 text-danger hover:bg-danger/10" title="Excluir" aria-label="Excluir">
                <Trash2 className="size-4" />
              </button>
            </>
          )}
          <button type="button" onClick={onClose} className="ml-auto rounded-full px-4 py-2 text-sm hover:bg-card">
            Cancelar
          </button>
          <button disabled={pending} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-paper hover:bg-forest-soft disabled:opacity-60">
            {pending ? "Salvando…" : h ? "Salvar" : "Criar hábito"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <p className="label mb-2">{label}</p>
      {children}
    </div>
  );
}
