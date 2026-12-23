"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import clsx from "clsx";
import { Trash2, X } from "lucide-react";
import { MemberPicker } from "@/components/members";
import { RECURRENCES, type Recurrence } from "@/lib/week";
import {
  addChecklistItem,
  createProject,
  createTask,
  deleteChecklistItem,
  deleteTask,
  getChecklist,
  toggleChecklistItem,
  updateTask,
} from "./actions";
import { PERIODS, STATUSES, type ChecklistItemDTO, type Period, type ProjectDTO, type TaskDTO, type TaskStatus } from "./types";

export type DialogState =
  | { mode: "edit"; task: TaskDTO }
  | { mode: "create"; date: string | null; period: Period }
  | null;

export function TaskDialog({
  state,
  projects,
  onClose,
}: {
  state: DialogState;
  projects: ProjectDTO[];
  onClose: () => void;
}) {
  if (!state) return null;
  // `key` reinicia o formulário quando abrimos outra tarefa.
  return (
    <TaskForm
      key={state.mode === "edit" ? state.task.id : "new"}
      state={state}
      projects={projects}
      onClose={onClose}
    />
  );
}

function TaskForm({
  state,
  projects,
  onClose,
}: {
  state: NonNullable<DialogState>;
  projects: ProjectDTO[];
  onClose: () => void;
}) {
  const editing = state.mode === "edit" ? state.task : null;
  const [title, setTitle] = useState(editing?.title ?? "");
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [status, setStatus] = useState<TaskStatus>(editing?.status ?? "todo");
  const [date, setDate] = useState(editing ? (editing.date ?? "") : state.mode === "create" ? (state.date ?? "") : "");
  const [period, setPeriod] = useState<Period>(editing?.period ?? (state.mode === "create" ? state.period : "any"));
  const [projectId, setProjectId] = useState(editing?.projectId ?? "");
  const [recurrence, setRecurrence] = useState<Recurrence | "">(editing?.recurrence ?? "");
  const [assigneeId, setAssigneeId] = useState(editing?.assigneeId ?? "");
  const [projectList, setProjectList] = useState(projects);
  const [newProject, setNewProject] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) titleRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, onClose]);

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const data = {
      title,
      notes,
      status,
      date: date || null,
      period,
      projectId: projectId || null,
      recurrence: recurrence || null,
      assigneeId: assigneeId || null,
    };
    start(async () => {
      try {
        if (editing) await updateTask(editing.id, data);
        else await createTask(data);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Não foi possível salvar");
      }
    });
  }

  function addProject() {
    if (!newProject?.trim()) return setNewProject(null);
    start(async () => {
      const p = await createProject(newProject);
      setProjectList((l) => [...l, p]);
      setProjectId(p.id);
      setNewProject(null);
    });
  }

  function remove() {
    if (!editing) return;
    start(async () => {
      await deleteTask(editing.id);
      onClose();
    });
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-ink/25 backdrop-blur-[2px]" onMouseDown={onClose}>
      <form
        onSubmit={save}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-line bg-paper p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="label">{editing ? "Editar tarefa" : "Nova tarefa"}</p>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-card" aria-label="Fechar">
            <X className="size-4" />
          </button>
        </div>

        <input
          ref={titleRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="O que precisa ser feito?"
          className="mb-4 w-full bg-transparent font-serif text-3xl outline-none placeholder:text-ink-soft/50"
        />

        <Field label="Status">
          <div className="flex gap-1 rounded-xl border border-line bg-card p-1">
            {STATUSES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatus(s.id)}
                className={clsx(
                  "flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition",
                  status === s.id ? "bg-forest text-paper" : "hover:bg-card-strong",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Dia">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </Field>
          <Field label="Período">
            <select value={period} onChange={(e) => setPeriod(e.target.value as Period)} className={inputCls}>
              {PERIODS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.icon} {p.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Projeto">
            {newProject === null ? (
              <select
                value={projectId}
                onChange={(e) => (e.target.value === "__new" ? setNewProject("") : setProjectId(e.target.value))}
                className={inputCls}
              >
                <option value="">Nenhum</option>
                {projectList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
                <option value="__new">+ Novo projeto…</option>
              </select>
            ) : (
              <input
                autoFocus
                value={newProject}
                onChange={(e) => setNewProject(e.target.value)}
                onBlur={addProject}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addProject();
                  }
                }}
                placeholder="Nome do projeto"
                className={inputCls}
              />
            )}
          </Field>
          <Field label="Repetir">
            <select
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as Recurrence | "")}
              className={inputCls}
            >
              <option value="">Não repete</option>
              {RECURRENCES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {recurrence && !date && (
          <p className="-mt-2 mb-3 text-xs text-terracotta-deep">Escolha um dia para a repetição funcionar.</p>
        )}

        <MemberPicker value={assigneeId} onChange={setAssigneeId} />

        <Field label="Notas">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Detalhes, links…"
            className={clsx(inputCls, "resize-y")}
          />
        </Field>

        {editing ? (
          <Checklist taskId={editing.id} />
        ) : (
          <p className="mb-4 text-xs text-ink-soft">Depois de criar, você pode adicionar um checklist.</p>
        )}

        {error && <p className="mb-3 text-sm text-danger">{error}</p>}

        <div className="mt-auto flex items-center gap-2 pt-4">
          {editing && (
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              className="rounded-full p-2.5 text-danger hover:bg-danger/10"
              aria-label="Excluir tarefa"
              title="Excluir tarefa"
            >
              <Trash2 className="size-4" />
            </button>
          )}
          <button type="button" onClick={onClose} className="ml-auto rounded-full px-4 py-2 text-sm hover:bg-card">
            Cancelar
          </button>
          <button
            disabled={pending}
            className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-paper hover:bg-forest-soft disabled:opacity-60"
          >
            {pending ? "Salvando…" : editing ? "Salvar" : "Criar tarefa"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Checklist({ taskId }: { taskId: string }) {
  const [items, setItems] = useState<ChecklistItemDTO[] | null>(null);
  const [text, setText] = useState("");
  const [, start] = useTransition();

  const reload = () => getChecklist(taskId).then(setItems);
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  function add() {
    const value = text.trim();
    if (!value) return;
    setText("");
    setItems((l) => [...(l ?? []), { id: `tmp-${Date.now()}`, text: value, done: false }]);
    start(async () => {
      await addChecklistItem(taskId, value);
      await reload();
    });
  }

  function toggle(id: string) {
    setItems((l) => l?.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) ?? null);
    start(() => toggleChecklistItem(id));
  }

  function remove(id: string) {
    setItems((l) => l?.filter((i) => i.id !== id) ?? null);
    start(() => deleteChecklistItem(id));
  }

  const done = items?.filter((i) => i.done).length ?? 0;

  return (
    <Field label={`Checklist ${items?.length ? `· ${done} de ${items.length}` : ""}`}>
      <ul className="space-y-1">
        {items?.map((i) => (
          <li key={i.id} className="group flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-card">
            <input
              type="checkbox"
              checked={i.done}
              onChange={() => toggle(i.id)}
              disabled={i.id.startsWith("tmp-")}
              className="size-4 accent-[var(--color-terracotta)]"
            />
            <span className={clsx("flex-1 text-sm", i.done && "text-ink-soft line-through")}>{i.text}</span>
            <button
              type="button"
              onClick={() => remove(i.id)}
              className="opacity-0 transition group-hover:opacity-100"
              aria-label="Remover item"
            >
              <X className="size-3.5 text-ink-soft" />
            </button>
          </li>
        ))}
      </ul>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
        placeholder="+ Adicionar item (Enter)"
        className={clsx(inputCls, "mt-1")}
      />
    </Field>
  );
}

const inputCls =
  "w-full rounded-xl border border-line bg-card px-3 py-2 text-sm outline-none focus:border-terracotta";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <p className="label mb-1.5">{label}</p>
      {children}
    </div>
  );
}
