"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ChevronLeft, ChevronRight, Eye, Lightbulb, PencilLine, Plus, RefreshCw, Send, ThumbsUp } from "lucide-react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { DropZone } from "@/features/tasks/dnd-parts";
import type { ProjectDTO } from "@/features/tasks/types";
import { moveContent, rescheduleContent } from "./actions";
import { CampaignDialog, CampaignsBoard, type CampaignDialogState } from "./campaigns";
import { ContentCard, PlatformChip, dueInfo, scheduleLabel } from "./content-card";
import { ContentDialog, type ContentDialogState } from "./content-dialog";
import { PLATFORMS, STAGES, platformMeta, type CampaignDTO, type ContentDTO, type Platform, type Stage } from "./types";

const STAGE_ICON: Record<Stage, React.ReactNode> = {
  idea: <Lightbulb className="size-4" />,
  creating: <PencilLine className="size-4" />,
  review: <Eye className="size-4" />,
  changes: <RefreshCw className="size-4" />,
  approved: <ThumbsUp className="size-4" />,
  published: <Send className="size-4" />,
};

type Props = {
  view: "etapas" | "calendario" | "campanhas" | "resumo";
  today: string;
  items: ContentDTO[];
  projects: ProjectDTO[];
  campaigns: CampaignDTO[];
  month: { key: string; month: string; label: string; days: string[]; prevHref: string; nextHref: string };
  openNew?: boolean;
};

export function ContentView(props: Props) {
  const { view, today, projects } = props;
  const [items, setItems] = useState(props.items);
  const [filter, setFilter] = useState<Platform | "all">("all");
  const [campaignFilter, setCampaignFilter] = useState<string>("all");
  const [campaignDialog, setCampaignDialog] = useState<{ mode: "create" } | { mode: "edit"; id: string } | null>(null);
  const [dialog, setDialog] = useState<ContentDialogState>(props.openNew ? { mode: "create" } : null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [, start] = useTransition();

  useEffect(() => setItems(props.items), [props.items]);

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const campaignById = useMemo(() => new Map(props.campaigns.map((c) => [c.id, c])), [props.campaigns]);
  const visible = items.filter(
    (i) =>
      (filter === "all" || i.platform === filter) &&
      (campaignFilter === "all" || (campaignFilter === "none" ? !i.campaignId : i.campaignId === campaignFilter)),
  );
  // A janela da campanha sempre lê a versão mais nova (ex.: depois de marcar como pago).
  const campaignDialogState: CampaignDialogState =
    campaignDialog?.mode === "edit"
      ? campaignById.has(campaignDialog.id)
        ? { mode: "edit", campaign: campaignById.get(campaignDialog.id)! }
        : null
      : campaignDialog;
  const cardExtra = (i: ContentDTO) => ({
    project: i.projectId ? projectById.get(i.projectId) : undefined,
    campaign: i.campaignId ? campaignById.get(i.campaignId) : undefined,
    today,
  });
  const usedPlatforms = PLATFORMS.filter((p) => items.some((i) => i.platform === p.id));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
  );

  const open = (item: ContentDTO) => setDialog({ mode: "edit", item });

  function stageList(stage: Stage, exclude: string) {
    return items.filter((i) => i.stage === stage && i.id !== exclude).sort((a, b) => a.position - b.position);
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    if (!e.over) return;
    const id = String(e.active.id).replace("drag:", "");
    const overId = String(e.over.id);
    const item = items.find((i) => i.id === id);
    if (!item) return;

    if (overId.startsWith("day:")) {
      const date = overId.slice(4);
      if (date === item.scheduledDate) return;
      setItems((l) => l.map((i) => (i.id === id ? { ...i, scheduledDate: date, scheduledTime: i.scheduledTime ?? "09:00" } : i)));
      start(() => rescheduleContent(id, date));
      return;
    }

    let stage: Stage;
    let index: number;
    if (overId.startsWith("stage:")) {
      stage = overId.slice(6) as Stage;
      index = stageList(stage, id).length;
    } else {
      const other = items.find((i) => i.id === overId.replace("item:", ""));
      if (!other || other.id === id) return;
      stage = other.stage;
      index = stageList(stage, id).findIndex((i) => i.id === other.id);
    }
    const siblings = stageList(stage, id);
    siblings.splice(index, 0, { ...item, stage });
    const pos = new Map(siblings.map((s, i) => [s.id, i]));
    setItems((l) =>
      l.map((i) =>
        i.id === id
          ? { ...i, stage, position: pos.get(id)!, late: stage === "published" ? false : i.late }
          : pos.has(i.id)
            ? { ...i, position: pos.get(i.id)! }
            : i,
      ),
    );
    start(() => moveContent(id, stage, index));
  }

  const active = activeId ? items.find((i) => i.id === activeId) : null;

  return (
    <>
      {/* Abas + botão */}
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="flex rounded-[10px] border border-line bg-card p-0.5 text-[13px]">
          <Tab href="/conteudo" active={view === "etapas"}>
            Etapas
          </Tab>
          <Tab href="/conteudo?view=calendario" active={view === "calendario"}>
            Calendário
          </Tab>
          <Tab href="/conteudo?view=campanhas" active={view === "campanhas"}>
            Campanhas
          </Tab>
          <Tab href="/conteudo?view=resumo" active={view === "resumo"}>
            Resumo
          </Tab>
        </div>
        {view === "calendario" && (
          <div className="flex items-center gap-2">
            <Arrow href={props.month.prevHref} label="Mês anterior">
              <ChevronLeft className="size-4" />
            </Arrow>
            <span className="min-w-36 text-center font-serif text-[22px] first-letter:uppercase">{props.month.label}</span>
            <Arrow href={props.month.nextHref} label="Próximo mês">
              <ChevronRight className="size-4" />
            </Arrow>
          </div>
        )}
        <button
          onClick={() =>
            view === "campanhas"
              ? setCampaignDialog({ mode: "create" })
              : setDialog({
                  mode: "create",
                  platform: filter === "all" ? undefined : filter,
                  campaignId: campaignFilter !== "all" && campaignFilter !== "none" ? campaignFilter : undefined,
                })
          }
          aria-label={view === "campanhas" ? "Nova campanha" : "Nova ideia"}
          className="ml-auto flex items-center gap-2 rounded-full border border-dashed border-terracotta/60 py-1.5 pl-1.5 pr-1.5 text-[13px] hover:bg-card sm:pr-4"
        >
          <span className="grid size-6 place-items-center rounded-full bg-card-strong">
            <Plus className="size-3.5" />
          </span>
          <span className="max-sm:hidden">{view === "campanhas" ? "Nova campanha" : "Nova ideia"}</span>
        </button>
      </div>

      {/* Filtro de plataforma */}
      {(view === "etapas" || view === "calendario") && (
        <div className="-mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          {props.campaigns.length > 0 && (
            <select
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
              aria-label="Filtrar por campanha"
              className="shrink-0 rounded-full border border-line bg-card px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wide outline-none"
            >
              <option value="all">Todas as campanhas</option>
              <option value="none">Sem campanha</option>
              {props.campaigns
                .filter((c) => c.status !== "encerrada")
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.brand || c.name}
                  </option>
                ))}
            </select>
          )}
          <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
            Todas · {items.length}
          </FilterChip>
          {(usedPlatforms.length ? usedPlatforms : PLATFORMS.slice(0, 5)).map((p) => (
            <FilterChip key={p.id} active={filter === p.id} color={p.color} onClick={() => setFilter(p.id)}>
              {p.label}
            </FilterChip>
          ))}
        </div>
      )}

      <DndContext sensors={sensors} onDragStart={(e) => setActiveId(String(e.active.id).replace("drag:", ""))} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
        {view === "etapas" && (
          <Kanban
            items={visible}
            cardExtra={cardExtra}
            onOpen={open}
            onCreate={(stage) => setDialog({ mode: "create", stage, platform: filter === "all" ? undefined : filter })}
          />
        )}
        {view === "calendario" && (
          <Calendar
            days={props.month.days}
            month={props.month.month}
            today={today}
            items={visible}
            onOpen={open}
            onCreate={(date) => setDialog({ mode: "create", date, stage: "approved", platform: filter === "all" ? undefined : filter })}
          />
        )}
        <DragOverlay dropAnimation={null}>
          {active ? (
            view === "etapas" ? (
              <div className="w-[240px]">
                <ContentCard item={active} {...cardExtra(active)} onOpen={() => {}} dragging />
              </div>
            ) : (
              <div className="w-40 truncate rounded-md bg-paper px-2 py-1 text-[11px] shadow-lg ring-2 ring-terracotta/40">{active.title}</div>
            )
          ) : null}
        </DragOverlay>
      </DndContext>

      {view === "campanhas" && (
        <CampaignsBoard
          campaigns={props.campaigns}
          items={items}
          today={today}
          onOpenCampaign={(c) => setCampaignDialog({ mode: "edit", id: c.id })}
          onCreate={() => setCampaignDialog({ mode: "create" })}
        />
      )}

      {view === "resumo" && <Summary items={items} today={today} onOpen={open} />}

      <CampaignDialog state={campaignDialogState} items={items} today={today} onClose={() => setCampaignDialog(null)} onOpenItem={open} />
      <ContentDialog state={dialog} projects={projects} campaigns={props.campaigns} onClose={() => setDialog(null)} />
    </>
  );
}

/* ───────────── Etapas (kanban) ───────────── */

function Kanban({
  items,
  cardExtra,
  onOpen,
  onCreate,
}: {
  items: ContentDTO[];
  cardExtra: (i: ContentDTO) => Omit<React.ComponentProps<typeof ContentCard>, "item" | "onOpen">;
  onOpen: (i: ContentDTO) => void;
  onCreate: (s: Stage) => void;
}) {
  return (
    <div className="-mx-4 flex h-[calc(100dvh-270px)] min-h-[460px] snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:h-[calc(100dvh-250px)] md:min-h-[540px] md:px-0 [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-ink-soft/40">
      {STAGES.map((s) => {
        const list = items.filter((i) => i.stage === s.id).sort((a, b) => a.position - b.position);
        return (
          <DropZone
            key={s.id}
            id={`stage:${s.id}`}
            overClassName="ring-2 ring-terracotta/50"
            className="flex h-full w-[82vw] shrink-0 snap-start flex-col rounded-[20px] border border-line/80 bg-card sm:w-[260px]"
          >
            <header className="flex items-center gap-2 px-3.5 pb-2 pt-3">
              <span style={{ color: s.color }}>{STAGE_ICON[s.id]}</span>
              <h3 className="font-serif text-lg">{s.label}</h3>
              <span className="font-mono text-[11px] text-ink-soft">{list.length}</span>
              <button onClick={() => onCreate(s.id)} className="ml-auto rounded-md p-1 text-ink-soft hover:bg-card-strong hover:text-ink" aria-label={`Novo em ${s.label}`}>
                <Plus className="size-4" />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2 pb-2 [scrollbar-width:thin]">
              {list.map((i) => (
                <DraggableItem key={i.id} id={i.id}>
                  <ContentCard item={i} {...cardExtra(i)} onOpen={() => onOpen(i)} />
                </DraggableItem>
              ))}
              {list.length === 0 && <p className="grid h-24 place-items-center text-[11px] text-ink-soft/70">Arraste para cá</p>}
            </div>
          </DropZone>
        );
      })}
    </div>
  );
}

function DraggableItem({ id, children }: { id: string; children: React.ReactNode }) {
  const drag = useDraggable({ id: `drag:${id}` });
  const drop = useDroppable({ id: `item:${id}` });
  return (
    <div
      ref={(n) => {
        drag.setNodeRef(n);
        drop.setNodeRef(n);
      }}
      {...drag.attributes}
      {...drag.listeners}
      className={clsx(
        "relative touch-manipulation",
        drag.isDragging && "opacity-30",
        drop.isOver && !drag.isDragging && "before:absolute before:-top-1.5 before:inset-x-2 before:h-[3px] before:rounded-full before:bg-terracotta",
      )}
    >
      {children}
    </div>
  );
}

/* ───────────── Calendário editorial ───────────── */

function Calendar({
  days,
  month,
  today,
  items,
  onOpen,
  onCreate,
}: {
  days: string[];
  month: string;
  today: string;
  items: ContentDTO[];
  onOpen: (i: ContentDTO) => void;
  onCreate: (date: string) => void;
}) {
  const byDay = new Map<string, ContentDTO[]>();
  for (const i of items) {
    if (!i.scheduledDate) continue;
    if (!byDay.has(i.scheduledDate)) byDay.set(i.scheduledDate, []);
    byDay.get(i.scheduledDate)!.push(i);
  }
  for (const l of byDay.values()) l.sort((a, b) => (a.scheduledTime ?? "").localeCompare(b.scheduledTime ?? ""));
  const unscheduled = items.filter((i) => !i.scheduledDate && i.stage !== "published");

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_260px]">
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[720px] overflow-hidden rounded-[20px] border border-line/80 bg-card">
          <div className="grid grid-cols-7 border-b border-line/70">
            {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => (
              <p key={d} className="label px-3 py-2">
                {d}
              </p>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day, idx) => {
              const list = byDay.get(day) ?? [];
              const inMonth = day.startsWith(month);
              return (
                <DropZone
                  key={day}
                  id={`day:${day}`}
                  overClassName="bg-terracotta/10 ring-2 ring-inset ring-terracotta/50"
                  className={clsx("group/day min-h-[118px] border-line/60 p-1.5", idx % 7 !== 6 && "border-r", idx < days.length - 7 && "border-b", !inMonth && "bg-paper/40")}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className={clsx("grid size-6 place-items-center rounded-full font-mono text-[11px]", day === today && "bg-terracotta font-bold text-paper", !inMonth && day !== today && "text-ink-soft/50")}>
                      {Number(day.slice(8))}
                    </span>
                    <button onClick={() => onCreate(day)} className="rounded p-0.5 text-ink-soft opacity-0 hover:bg-card-strong group-hover/day:opacity-100" aria-label="Agendar neste dia">
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-col gap-1">
                    {list.map((i) => (
                      <CalendarPill key={i.id} item={i} onOpen={() => onOpen(i)} />
                    ))}
                  </div>
                </DropZone>
              );
            })}
          </div>
        </div>
      </div>

      <aside className="card h-fit p-4">
        <p className="label mb-1">Sem data · {unscheduled.length}</p>
        <p className="mb-3 text-[11px] text-ink-soft">Arraste para um dia do calendário para agendar.</p>
        <div className="max-h-[60dvh] space-y-1.5 overflow-y-auto">
          {unscheduled.map((i) => (
            <CalendarPill key={i.id} item={i} onOpen={() => onOpen(i)} />
          ))}
        </div>
      </aside>
    </div>
  );
}

function CalendarPill({ item, onOpen }: { item: ContentDTO; onOpen: () => void }) {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: `drag:${item.id}` });
  const color = platformMeta(item.platform).color;
  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onOpen}
      className={clsx(
        "flex w-full touch-manipulation items-center gap-1 truncate rounded-md border-l-[3px] bg-paper px-1.5 py-1 text-left text-[10.5px] shadow-sm hover:bg-[#fbf6ec]",
        item.stage === "published" && "opacity-60",
        item.late && "text-[#b03a26]",
        isDragging && "opacity-30",
      )}
      style={{ borderLeftColor: color }}
    >
      {item.scheduledTime && <span className="shrink-0 font-mono text-[9.5px] text-ink-soft">{item.scheduledTime}</span>}
      {item.stage === "published" && <Send className="size-2.5 shrink-0" />}
      <span className="truncate">{item.title}</span>
    </button>
  );
}

/* ───────────── Resumo ───────────── */

function Summary({ items, today, onOpen }: { items: ContentDTO[]; today: string; onOpen: (i: ContentDTO) => void }) {
  const deadlines = items
    .filter((i) => i.dueDate && i.stage !== "published")
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
    .slice(0, 8);
  const upcoming = items
    .filter((i) => i.scheduledDate && !i.late && i.stage !== "published")
    .sort((a, b) => `${a.scheduledDate}${a.scheduledTime}`.localeCompare(`${b.scheduledDate}${b.scheduledTime}`))
    .slice(0, 8);
  const late = items.filter((i) => i.late);
  const topIdeas = items
    .filter((i) => i.stage === "idea" && i.score !== null)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, 5);
  const perPlatform = PLATFORMS.map((p) => ({ p, n: items.filter((i) => i.platform === p.id).length })).filter((x) => x.n > 0);
  const maxP = Math.max(1, ...perPlatform.map((x) => x.n));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {STAGES.map((s) => (
          <Link key={s.id} href="/conteudo" className="card p-4 hover:border-terracotta/50">
            <span className="flex items-center gap-1.5 text-sm" style={{ color: s.color }}>
              {STAGE_ICON[s.id]} {s.label}
            </span>
            <p className="mt-1 font-serif text-4xl">{items.filter((i) => i.stage === s.id).length}</p>
          </Link>
        ))}
      </div>

      {deadlines.length > 0 && (
        <section className="card p-5">
          <h3 className="mb-3 font-serif text-2xl">Próximos prazos de entrega</h3>
          <ul className="grid gap-2 md:grid-cols-2">
            {deadlines.map((i) => {
              const due = dueInfo(i, today)!;
              return (
                <li key={i.id}>
                  <button onClick={() => onOpen(i)} className="flex w-full items-center gap-2 rounded-xl border border-line/70 bg-[#f9f4ea] p-2.5 text-left hover:border-terracotta/40">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold">{i.title}</span>
                      <span className={clsx("text-[11px]", due.tone === "late" ? "font-semibold text-danger" : due.tone === "soon" ? "text-terracotta-deep" : "text-ink-soft")}>
                        {due.label} · {STAGES.find((s) => s.id === i.stage)?.label}
                      </span>
                    </span>
                    <PlatformChip platform={i.platform} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5">
          <h3 className="mb-3 font-serif text-2xl">Próximos posts</h3>
          {upcoming.length ? (
            <ul className="space-y-2">
              {upcoming.map((i) => (
                <SummaryRow key={i.id} item={i} onOpen={() => onOpen(i)} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">Nada agendado. Use o Calendário para planejar.</p>
          )}
          {late.length > 0 && (
            <>
              <p className="label mb-2 mt-5 !text-danger">Passou da hora · {late.length}</p>
              <ul className="space-y-2">
                {late.map((i) => (
                  <SummaryRow key={i.id} item={i} onOpen={() => onOpen(i)} />
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card p-5">
          <h3 className="mb-3 font-serif text-2xl">Melhores ideias</h3>
          {topIdeas.length ? (
            <ul className="space-y-2">
              {topIdeas.map((i) => (
                <li key={i.id}>
                  <button onClick={() => onOpen(i)} className="flex w-full items-center gap-2 text-left text-sm hover:underline">
                    <span className="w-10 shrink-0 font-mono text-xs text-terracotta-deep">{i.score}/10</span>
                    <span className="truncate">{i.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">Dê notas às suas ideias para vê-las aqui.</p>
          )}
        </section>

        <section className="card p-5">
          <h3 className="mb-3 font-serif text-2xl">Por plataforma</h3>
          {perPlatform.length ? (
            <ul className="space-y-2.5">
              {perPlatform.map(({ p, n }) => (
                <li key={p.id} className="text-sm">
                  <div className="mb-1 flex justify-between">
                    <span>{p.label}</span>
                    <span className="font-mono text-xs text-ink-soft">{n}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-card-strong">
                    <div className="h-full rounded-full" style={{ width: `${(n / maxP) * 100}%`, background: p.color }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">Sem conteúdos ainda.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function SummaryRow({ item, onOpen }: { item: ContentDTO; onOpen: () => void }) {
  return (
    <li>
      <button onClick={onOpen} className="flex w-full items-center gap-2 rounded-xl border border-line/70 bg-[#f9f4ea] p-2.5 text-left hover:border-terracotta/40">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold">{item.title}</span>
          <span className={clsx("text-[11px]", item.late ? "text-danger" : "text-ink-soft")}>{scheduleLabel(item.scheduledDate!, item.scheduledTime)}</span>
        </span>
        <PlatformChip platform={item.platform} />
      </button>
    </li>
  );
}

/* ───────────── peças ───────────── */

function FilterChip({ active, color, onClick, children }: { active: boolean; color?: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "shrink-0 rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wide transition",
        active ? "border-terracotta bg-terracotta text-paper" : "border-line bg-card hover:border-terracotta/50",
      )}
    >
      {color && !active && <span className="mr-1.5 inline-block size-1.5 rounded-full align-middle" style={{ background: color }} />}
      {children}
    </button>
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
