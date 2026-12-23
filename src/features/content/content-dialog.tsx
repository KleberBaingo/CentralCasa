"use client";

import { useEffect, useState, useTransition } from "react";
import clsx from "clsx";
import { ExternalLink, Trash2, X } from "lucide-react";
import { MemberPicker } from "@/components/members";
import { createProject } from "@/features/tasks/actions";
import type { ProjectDTO } from "@/features/tasks/types";
import {
  addContentChecklistItem,
  createCampaign,
  createContent,
  deleteContent,
  deleteContentChecklistItem,
  getContentChecklist,
  toggleContentChecklistItem,
  updateContent,
} from "./actions";
import {
  APPROVALS,
  CHECKLIST_SUGGESTIONS,
  PLATFORMS,
  STAGES,
  platformMeta,
  type Approval,
  type CampaignDTO,
  type ContentDTO,
  type Platform,
  type Stage,
} from "./types";

export type ContentDialogState =
  | { mode: "edit"; item: ContentDTO }
  | { mode: "create"; stage?: Stage; platform?: Platform; date?: string; campaignId?: string }
  | null;

export function ContentDialog({
  state,
  projects,
  campaigns,
  onClose,
}: {
  state: ContentDialogState;
  projects: ProjectDTO[];
  campaigns: CampaignDTO[];
  onClose: () => void;
}) {
  if (!state) return null;
  return <Form key={state.mode === "edit" ? state.item.id : "new"} state={state} projects={projects} campaigns={campaigns} onClose={onClose} />;
}

type MiniCampaign = Pick<CampaignDTO, "id" | "name" | "kind" | "brand">;

function Form({
  state,
  projects,
  campaigns,
  onClose,
}: {
  state: NonNullable<ContentDialogState>;
  projects: ProjectDTO[];
  campaigns: CampaignDTO[];
  onClose: () => void;
}) {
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
  const [dueDate, setDueDate] = useState(it?.dueDate ?? "");
  const [assigneeId, setAssigneeId] = useState(it?.assigneeId ?? "");
  const [campaignList, setCampaignList] = useState<MiniCampaign[]>(campaigns.filter((x) => x.status !== "encerrada" || x.id === it?.campaignId));
  const [campaignId, setCampaignId] = useState(it?.campaignId ?? c?.campaignId ?? "");
  const [newCampaign, setNewCampaign] = useState<string | null>(null);
  const [approval, setApproval] = useState<Approval | "">(it?.approval ?? "");
  const [projectId, setProjectId] = useState(it?.projectId ?? "");
  const [projectList, setProjectList] = useState(projects);
  const [newProject, setNewProject] = useState<string | null>(null);
  const [link, setLink] = useState(it?.link ?? "");
  const [cover, setCover] = useState(it?.coverUrl ?? "");
  const [more, setMore] = useState(Boolean(it?.link || it?.coverUrl || it?.projectId));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const campaign = campaignList.find((x) => x.id === campaignId);
  const isPubli = campaign?.kind === "publi";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function chooseCampaign(id: string) {
    setCampaignId(id);
    const camp = campaignList.find((x) => x.id === id);
    if (camp?.kind === "publi" && !approval) setApproval("pendente");
    if (!camp) setApproval("");
  }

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
      campaignId: campaignId || null,
      approval: isPubli ? approval || "pendente" : null,
      dueDate: dueDate || null,
      assigneeId: assigneeId || null,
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

  function addCampaign() {
    if (!newCampaign?.trim()) return setNewCampaign(null);
    start(async () => {
      const camp = await createCampaign({ name: newCampaign, brand: newCampaign, kind: "publi" });
      setCampaignList((l) => [camp, ...l]);
      setCampaignId(camp.id);
      setApproval("pendente");
      setNewCampaign(null);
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
          <p className="label">{it ? "Editar conteúdo" : "Novo conteúdo"}</p>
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
            {PLATFORMS.filter((p) => p.id !== "other" || platform === "other").map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPlatform(p.id);
                  if (fmt && !p.formats.includes(fmt)) setFmt("");
                }}
                className={clsx("rounded-full border px-3 py-1 text-xs font-semibold transition", platform === p.id ? "text-paper" : "bg-card hover:bg-card-strong")}
                style={platform === p.id ? { background: p.color, borderColor: p.color } : { borderColor: "var(--color-line)" }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Formato">
          <div className="flex flex-wrap gap-1.5">
            {formats.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFmt(f)}
                className={clsx("rounded-lg border px-2.5 py-1 text-xs", fmt === f ? "border-forest bg-forest text-paper" : "border-line bg-card hover:bg-card-strong")}
              >
                {f}
              </button>
            ))}
            <input
              value={formats.includes(fmt) ? "" : fmt}
              onChange={(e) => setFmt(e.target.value)}
              placeholder="Outro…"
              className="w-24 rounded-lg border border-line bg-card px-2 py-1 text-xs outline-none focus:border-terracotta"
            />
          </div>
        </Field>

        <Field label="Campanha / publi">
          {newCampaign === null ? (
            <select value={campaignId} onChange={(e) => (e.target.value === "__new" ? setNewCampaign("") : chooseCampaign(e.target.value))} className={inputCls}>
              <option value="">Nenhuma (conteúdo próprio)</option>
              {campaignList.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.kind === "publi" ? "Publi · " : ""}
                  {x.brand && x.brand !== x.name ? `${x.brand} — ${x.name}` : x.name}
                </option>
              ))}
              <option value="__new">+ Nova publi (nome da marca)…</option>
            </select>
          ) : (
            <input
              autoFocus
              value={newCampaign}
              onChange={(e) => setNewCampaign(e.target.value)}
              onBlur={addCampaign}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCampaign();
                }
              }}
              placeholder="Nome da marca"
              className={inputCls}
            />
          )}
        </Field>

        {isPubli && (
          <Field label="Aprovação da marca">
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {APPROVALS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setApproval(a.id)}
                  className={clsx("rounded-lg border px-2 py-1.5 text-[11px] font-semibold leading-tight", approval === a.id ? "text-paper" : "bg-card hover:bg-card-strong")}
                  style={approval === a.id ? { background: a.tone, borderColor: a.tone } : { borderColor: "var(--color-line)" }}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Etapa">
            <select value={stage} onChange={(e) => setStage(e.target.value as Stage)} className={inputCls}>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Prazo de entrega">
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputCls} />
          </Field>
        </div>

        <Field label="Publicar em">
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

        <MemberPicker value={assigneeId} onChange={setAssigneeId} />

        {it ? <ContentChecklist contentId={it.id} /> : <p className="mb-4 text-xs text-ink-soft">Depois de criar, você pode montar o checklist de itens (roupa, produto, cenário…).</p>}

        <Field label="Descrição e notas">
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Ideia, legenda, observações da marca…" className={clsx(inputCls, "resize-y")} />
        </Field>

        <Field label={`Prioridade ${score === null ? "· sem nota" : `· ${score}/10`}`}>
          <div className="flex items-center gap-3">
            <input type="range" min={0} max={10} value={score ?? 5} onChange={(e) => setScore(Number(e.target.value))} className="flex-1 accent-[var(--color-terracotta)]" />
            {score !== null && (
              <button type="button" onClick={() => setScore(null)} className="text-[11px] text-ink-soft hover:underline">
                limpar
              </button>
            )}
          </div>
        </Field>

        <button type="button" onClick={() => setMore((m) => !m)} className="mb-4 self-start text-xs font-semibold text-terracotta-deep hover:underline">
          {more ? "− Menos opções" : "+ Projeto, link do post e capa"}
        </button>

        {more && (
          <>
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
            <Field label="Imagem de capa (link)">
              <input value={cover} onChange={(e) => setCover(e.target.value)} placeholder="https://… (opcional)" className={inputCls} />
            </Field>
          </>
        )}

        {error && <p className="mb-3 text-sm text-danger">{error}</p>}

        <div className="mt-auto flex items-center gap-2 pt-2">
          {it && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                confirm("Excluir este conteúdo?") &&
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

/* ───────────── checklist de itens ───────────── */

function ContentChecklist({ contentId }: { contentId: string }) {
  const [items, setItems] = useState<{ id: string; text: string; done: boolean }[] | null>(null);
  const [text, setText] = useState("");
  const [, start] = useTransition();
  const reload = () => getContentChecklist(contentId).then(setItems);

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentId]);

  function add(value: string) {
    const v = value.trim();
    if (!v) return;
    setText("");
    setItems((l) => [...(l ?? []), { id: `tmp-${Date.now()}`, text: v, done: false }]);
    start(async () => {
      await addContentChecklistItem(contentId, v);
      await reload();
    });
  }

  const done = items?.filter((i) => i.done).length ?? 0;
  const existing = new Set(items?.map((i) => i.text.toLowerCase()));

  return (
    <Field label={`Checklist de itens ${items?.length ? `· ${done} de ${items.length}` : ""}`}>
      <ul className="space-y-1">
        {items?.map((i) => (
          <li key={i.id} className="group flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-card">
            <input
              type="checkbox"
              checked={i.done}
              disabled={i.id.startsWith("tmp-")}
              onChange={() => {
                setItems((l) => l?.map((x) => (x.id === i.id ? { ...x, done: !x.done } : x)) ?? null);
                start(() => toggleContentChecklistItem(i.id));
              }}
              className="size-4 accent-[var(--color-terracotta)]"
            />
            <span className={clsx("flex-1 text-sm", i.done && "text-ink-soft line-through")}>{i.text}</span>
            <button
              type="button"
              onClick={() => {
                setItems((l) => l?.filter((x) => x.id !== i.id) ?? null);
                start(() => deleteContentChecklistItem(i.id));
              }}
              className="opacity-0 transition group-hover:opacity-100 max-md:opacity-60"
              aria-label="Remover item"
            >
              <X className="size-3.5 text-ink-soft" />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {CHECKLIST_SUGGESTIONS.filter((s) => !existing.has(s.toLowerCase())).map((s) => (
          <button key={s} type="button" onClick={() => add(s)} className="rounded-full border border-dashed border-line px-2 py-0.5 text-[11px] text-ink-soft hover:border-terracotta hover:text-ink">
            + {s}
          </button>
        ))}
      </div>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(text);
          }
        }}
        placeholder="+ Outro item (Enter)"
        className={clsx(inputCls, "mt-2")}
      />
    </Field>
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
