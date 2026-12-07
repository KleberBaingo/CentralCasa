"use client";

import { useEffect, useState, useTransition } from "react";
import clsx from "clsx";
import { ExternalLink, Trash2, X } from "lucide-react";
import { createProject } from "@/features/tasks/actions";
import type { ProjectDTO } from "@/features/tasks/types";
import { createContent, deleteContent, updateContent } from "./actions";
import { PLATFORMS, STAGES, platformMeta, type ContentDTO, type Platform, type Stage } from "./types";

export type ContentDialogState =
  | { mode: "edit"; item: ContentDTO }
  | { mode: "create"; stage?: Stage; platform?: Platform; date?: string }
  | null;

export function ContentDialog({
  state,
  projects,
  onClose,
}: {
  state: ContentDialogState;
  projects: ProjectDTO[];
  onClose: () => void;
}) {
  if (!state) return null;
  return <Form key={state.mode === "edit" ? state.item.id : "new"} state={state} projects={projects} onClose={onClose} />;
}

function Form({ state, projects, onClose }: { state: NonNullable<ContentDialogState>; projects: ProjectDTO[]; onClose: () => void }) {
  const it = state.mode === "edit" ? state.item : null;
  const c = state.mode === "create" ? state : null;
  const [title, setTitle] = useState(it?.title ?? "");
  const [description, setDescription] = useState(it?.description ?? "");
  const [platform, setPlatform] = useState<Platform>(it?.platform ?? c?.platform ?? "instagram");
  const [fmt, setFmt] = useState(it?.format ?? "");
  const [stage, setStage] = useState<Stage>(it?.stage ?? c?.stage ?? "idea");
  const [score, setScore] = useState<number | null>(it?.score ?? null);
  const [date, setDate] = useState(it?.scheduledDate ?? c?.date ?? "");
  const [time, setTime] = useState(it?.scheduledTime ?? "19:00");
  const [projectId, setProjectId] = useState(it?.projectId ?? "");
  const [projectList, setProjectList] = useState(projects);
  const [newProject, setNewProject] = useState<string | null>(null);
  const [link, setLink] = useState(it?.link ?? "");
  const [cover, setCover] = useState(it?.coverUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const data = {
      title,
      description,
      platform,
      format: fmt,
      stage,
      score,
      projectId: projectId || null,
      link,
      coverUrl: cover,
      scheduledDate: date || null,
      scheduledTime: time,
    };
    start(async () => {
      try {
        if (it) await updateContent(it.id, data);
        else await createContent(data);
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

  const formats = platformMeta(platform).formats;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-end bg-ink/25 backdrop-blur-[2px] md:items-stretch" onMouseDown={onClose}>
      <form
        onSubmit={save}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full flex-col overflow-y-auto rounded-t-3xl bg-paper p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl md:h-full md:max-h-none md:max-w-lg md:rounded-none md:border-l md:border-line"
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="label">{it ? "Editar conteúdo" : "Nova ideia de conteúdo"}</p>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-card" aria-label="Fechar">
            <X className="size-4" />
          </button>
        </div>

        <input
          autoFocus={!it}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Reels: 5 dicas para…"
          className="mb-4 w-full bg-transparent font-serif text-3xl outline-none placeholder:text-ink-soft/50"
        />

        <Field label="Plataforma">
          <div className="flex flex-wrap gap-1.5">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlatform(p.id)}
                className={clsx("rounded-full border px-3 py-1 text-xs font-semibold transition", platform === p.id ? "text-paper" : "bg-card hover:bg-card-strong")}
                style={platform === p.id ? { background: p.color, borderColor: p.color } : { borderColor: "var(--color-line)" }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Formato">
            <input value={fmt} onChange={(e) => setFmt(e.target.value)} list="content-formats" placeholder="Reels, Carrossel…" className={inputCls} />
            <datalist id="content-formats">
              {formats.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
            {formats.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {formats.map((f) => (
                  <button key={f} type="button" onClick={() => setFmt(f)} className={clsx("rounded-md px-1.5 py-0.5 text-[11px]", fmt === f ? "bg-forest text-paper" : "bg-card text-ink-soft hover:bg-card-strong")}>
                    {f}
                  </button>
                ))}
              </div>
            )}
          </Field>
          <Field label="Etapa">
            <select value={stage} onChange={(e) => setStage(e.target.value as Stage)} className={inputCls}>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label={`Nota (prioridade) ${score === null ? "· sem nota" : `· ${score}/10`}`}>
          <div className="flex items-center gap-3">
            <input type="range" min={0} max={10} value={score ?? 5} onChange={(e) => setScore(Number(e.target.value))} className="flex-1 accent-[var(--color-terracotta)]" />
            {score !== null && (
              <button type="button" onClick={() => setScore(null)} className="text-[11px] text-ink-soft hover:underline">
                limpar
              </button>
            )}
          </div>
        </Field>

        <Field label="Agendar para">
          <div className="flex gap-2">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} disabled={!date} className={clsx(inputCls, "w-32 disabled:opacity-50")} />
            {date && (
              <button type="button" onClick={() => setDate("")} className="px-1 text-ink-soft" aria-label="Remover data">
                <X className="size-4" />
              </button>
            )}
          </div>
        </Field>

        <Field label="Roteiro / legenda">
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} placeholder="Gancho, pontos principais, CTA, hashtags…" className={clsx(inputCls, "resize-y")} />
        </Field>

        <Field label="Projeto">
          {newProject === null ? (
            <select value={projectId} onChange={(e) => (e.target.value === "__new" ? setNewProject("") : setProjectId(e.target.value))} className={inputCls}>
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

        <Field label="Imagem de capa (link)">
          <input value={cover} onChange={(e) => setCover(e.target.value)} placeholder="https://… (opcional)" className={inputCls} />
          {/^https?:\/\//.test(cover) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="mt-2 aspect-video w-full rounded-xl border border-line object-cover" />
          )}
        </Field>

        <Field label="Link do post">
          <div className="flex gap-2">
            <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://instagram.com/p/…" className={inputCls} />
            {/^https?:\/\//.test(link) && (
              <a href={link} target="_blank" rel="noreferrer" className="grid place-items-center rounded-xl border border-line px-3 hover:bg-card" aria-label="Abrir link">
                <ExternalLink className="size-4" />
              </a>
            )}
          </div>
        </Field>

        {error && <p className="mb-3 text-sm text-danger">{error}</p>}

        <div className="mt-auto flex items-center gap-2 pt-2">
          {it && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await deleteContent(it.id);
                  onClose();
                })
              }
              className="rounded-full p-2.5 text-danger hover:bg-danger/10"
              aria-label="Excluir conteúdo"
            >
              <Trash2 className="size-4" />
            </button>
          )}
          <button type="button" onClick={onClose} className="ml-auto rounded-full px-4 py-2 text-sm hover:bg-card">
            Cancelar
          </button>
          <button disabled={pending} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-paper hover:bg-forest-soft disabled:opacity-60">
            {pending ? "Salvando…" : it ? "Salvar" : "Criar"}
          </button>
        </div>
      </form>
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-line bg-card px-3 py-2 text-sm outline-none focus:border-terracotta";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <p className="label mb-1.5">{label}</p>
      {children}
    </div>
  );
}
