"use client";

import { useEffect, useState, useTransition } from "react";
import clsx from "clsx";
import { Check, MapPin, Trash2, X } from "lucide-react";
import { createEvent, deleteEvent, updateEvent } from "./actions";
import { DEFAULT_EVENT_COLOR, EVENT_COLORS, EVENT_REPEATS, type EventRepeat, type EventSeries } from "./types";

export type EventDialogState =
  | { mode: "edit"; series: EventSeries }
  | { mode: "create"; date: string; startTime?: string; allDay?: boolean }
  | null;

const addHour = (t: string) => {
  const h = Math.min(23, Number(t.slice(0, 2)) + 1);
  return `${String(h).padStart(2, "0")}:${t.slice(3, 5)}`;
};

export function EventDialog({ state, onClose }: { state: EventDialogState; onClose: () => void }) {
  if (!state) return null;
  return <EventForm key={state.mode === "edit" ? state.series.id : `new-${state.date}`} state={state} onClose={onClose} />;
}

function EventForm({ state, onClose }: { state: NonNullable<EventDialogState>; onClose: () => void }) {
  const s = state.mode === "edit" ? state.series : null;
  const initialStart = s?.startTime ?? (state.mode === "create" ? (state.startTime ?? "09:00") : "09:00");

  const [title, setTitle] = useState(s?.title ?? "");
  const [allDay, setAllDay] = useState(s?.allDay ?? (state.mode === "create" ? Boolean(state.allDay) : false));
  const [startDate, setStartDate] = useState(s?.startDate ?? (state.mode === "create" ? state.date : ""));
  const [startTime, setStartTime] = useState(initialStart);
  const [endDate, setEndDate] = useState(s?.endDate ?? (state.mode === "create" ? state.date : ""));
  const [endTime, setEndTime] = useState(s?.endTime ?? addHour(initialStart));
  const [location, setLocation] = useState(s?.location ?? "");
  const [description, setDescription] = useState(s?.description ?? "");
  const [color, setColor] = useState(s?.color ?? DEFAULT_EVENT_COLOR);
  const [repeat, setRepeat] = useState<EventRepeat | "">(s?.repeat ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function changeStartDate(v: string) {
    // Mantém a duração em dias ao mudar o início.
    if (endDate && startDate && v) {
      const diff = (Date.parse(endDate) - Date.parse(startDate)) / 86_400_000;
      const d = new Date(Date.parse(v) + diff * 86_400_000).toISOString().slice(0, 10);
      setEndDate(d);
    } else setEndDate(v);
    setStartDate(v);
  }

  function changeStartTime(v: string) {
    if (startDate === endDate && endTime <= v) setEndTime(addHour(v));
    setStartTime(v);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const data = { title, allDay, startDate, startTime, endDate, endTime, location, description, color, repeat: repeat || null };
    start(async () => {
      try {
        if (s) await updateEvent(s.id, data);
        else await createEvent(data);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Não foi possível salvar");
      }
    });
  }

  function remove() {
    if (!s) return;
    start(async () => {
      await deleteEvent(s.id);
      onClose();
    });
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-end bg-ink/25 backdrop-blur-[2px] md:items-stretch" onMouseDown={onClose}>
      <form
        onSubmit={save}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full flex-col overflow-y-auto rounded-t-3xl border-line bg-paper p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl md:h-full md:max-h-none md:max-w-md md:rounded-none md:border-l"
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="label">{s ? "Editar compromisso" : "Novo compromisso"}</p>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-card" aria-label="Fechar">
            <X className="size-4" />
          </button>
        </div>

        <input
          autoFocus={!s}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Dentista, reunião, aniversário…"
          className="mb-4 w-full bg-transparent font-serif text-3xl outline-none placeholder:text-ink-soft/50"
        />

        <label className="mb-4 flex cursor-pointer items-center gap-3 text-sm">
          <span
            className={clsx(
              "relative h-6 w-10 rounded-full transition",
              allDay ? "bg-forest" : "bg-card-strong",
            )}
          >
            <span className={clsx("absolute top-0.5 size-5 rounded-full bg-paper shadow transition", allDay ? "left-[18px]" : "left-0.5")} />
          </span>
          <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="sr-only" />
          Dia inteiro
        </label>

        <div className="mb-4 grid grid-cols-[1fr_auto] gap-x-3 gap-y-2">
          <Small>Início</Small>
          <span />
          <input type="date" required value={startDate} onChange={(e) => changeStartDate(e.target.value)} className={inputCls} />
          {!allDay ? (
            <input type="time" value={startTime} onChange={(e) => changeStartTime(e.target.value)} className={clsx(inputCls, "w-28")} />
          ) : (
            <span />
          )}
          <Small>Fim</Small>
          <span />
          <input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} className={inputCls} />
          {!allDay ? (
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={clsx(inputCls, "w-28")} />
          ) : (
            <span />
          )}
        </div>

        <Field label="Repetir">
          <select value={repeat} onChange={(e) => setRepeat(e.target.value as EventRepeat | "")} className={inputCls}>
            <option value="">Não repete</option>
            {EVENT_REPEATS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
          {s?.repeat && <p className="mt-1.5 text-xs text-ink-soft">As alterações valem para todas as repetições.</p>}
        </Field>

        <Field label="Local">
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Endereço ou link" className={clsx(inputCls, "pl-9")} />
          </div>
        </Field>

        <Field label="Cor">
          <div className="flex gap-2">
            {EVENT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="grid size-8 place-items-center rounded-full ring-offset-2 ring-offset-paper transition"
                style={{ background: c, boxShadow: color === c ? `0 0 0 2px ${c}` : undefined }}
                aria-label={`Cor ${c}`}
              >
                {color === c && <Check className="size-4 text-paper" strokeWidth={3} />}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Descrição">
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Detalhes, pauta…" className={clsx(inputCls, "resize-y")} />
        </Field>

        {error && <p className="mb-3 text-sm text-danger">{error}</p>}

        <div className="mt-auto flex items-center gap-2 pt-2">
          {s && (
            <button type="button" onClick={remove} disabled={pending} className="rounded-full p-2.5 text-danger hover:bg-danger/10" aria-label="Excluir compromisso">
              <Trash2 className="size-4" />
            </button>
          )}
          <button type="button" onClick={onClose} className="ml-auto rounded-full px-4 py-2 text-sm hover:bg-card">
            Cancelar
          </button>
          <button disabled={pending} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-paper hover:bg-forest-soft disabled:opacity-60">
            {pending ? "Salvando…" : s ? "Salvar" : "Criar"}
          </button>
        </div>
      </form>
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-line bg-card px-3 py-2 text-sm outline-none focus:border-terracotta";

function Small({ children }: { children: React.ReactNode }) {
  return <p className="label">{children}</p>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <p className="label mb-1.5">{label}</p>
      {children}
    </div>
  );
}
