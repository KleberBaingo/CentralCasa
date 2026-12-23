"use client";

import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, Flag, Folder, ListChecks, TrendingUp } from "lucide-react";
import { MemberAvatar } from "@/components/members";
import type { ProjectDTO } from "@/features/tasks/types";
import { scheduleLabel } from "./format";
import { approvalMeta, platformMeta, type CampaignDTO, type ContentDTO } from "./types";

export { scheduleLabel };

export function PlatformChip({ platform }: { platform: ContentDTO["platform"] }) {
  const m = platformMeta(platform);
  return (
    <span
      className="inline-flex items-center rounded-[6px] border px-1.5 py-[3px] font-mono text-[9.5px] font-semibold uppercase leading-none tracking-wide"
      style={{ color: m.color, borderColor: `${m.color}55`, background: `${m.color}12` }}
    >
      {m.label}
    </span>
  );
}

export function CampaignChip({ campaign }: { campaign: CampaignDTO }) {
  return (
    <span
      className="inline-flex max-w-full items-center gap-1 truncate rounded-full px-2 py-[3px] text-[10px] font-semibold text-paper"
      style={{ background: campaign.color }}
      title={campaign.name}
    >
      {campaign.kind === "publi" && <span className="font-mono text-[8.5px] opacity-80">PUBLI</span>}
      <span className="truncate">{campaign.brand || campaign.name}</span>
    </span>
  );
}

export function ApprovalChip({ approval }: { approval: NonNullable<ContentDTO["approval"]> }) {
  const m = approvalMeta(approval);
  return (
    <span
      className="inline-flex items-center rounded-[6px] border px-1.5 py-[3px] font-mono text-[9px] font-semibold uppercase leading-none"
      style={{ color: m.tone, borderColor: `${m.tone}55`, background: `${m.tone}10` }}
    >
      {m.label}
    </span>
  );
}

export function dueInfo(item: Pick<ContentDTO, "dueDate" | "stage">, today: string) {
  if (!item.dueDate || item.stage === "published") return null;
  const label = format(parseISO(item.dueDate), "d/MM", { locale: ptBR });
  if (item.dueDate < today) return { label: `prazo ${label} · atrasado`, tone: "late" as const };
  if (item.dueDate === today) return { label: "prazo hoje", tone: "soon" as const };
  const days = Math.round((parseISO(item.dueDate).getTime() - parseISO(today).getTime()) / 86_400_000);
  return { label: `prazo ${label}`, tone: days <= 2 ? ("soon" as const) : ("ok" as const) };
}

export function ContentCard({
  item,
  project,
  campaign,
  today,
  onOpen,
  dragging,
}: {
  item: ContentDTO;
  project?: ProjectDTO;
  campaign?: CampaignDTO;
  today: string;
  onOpen: () => void;
  dragging?: boolean;
}) {
  const due = dueInfo(item, today);
  return (
    <button
      type="button"
      onClick={onOpen}
      className={clsx(
        "block w-full overflow-hidden rounded-[14px] border border-line/70 bg-[#f9f4ea] text-left shadow-[0_1px_2px_rgba(58,46,36,0.06)] transition hover:border-terracotta/40",
        item.stage === "published" && "opacity-75",
        dragging && "rotate-[1.5deg] shadow-xl ring-2 ring-terracotta/40",
      )}
    >
      {item.coverUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.coverUrl} alt="" loading="lazy" className="aspect-video w-full border-b border-line/60 object-cover" />
      )}
      <div className="p-3">
        {campaign && (
          <div className="mb-1.5">
            <CampaignChip campaign={campaign} />
          </div>
        )}
        <p className="text-[12.5px] font-semibold leading-snug">{item.title}</p>
        {item.description && <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-ink-soft">{item.description}</p>}

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <PlatformChip platform={item.platform} />
          {item.format && <span className="text-[11px] text-ink-soft">{item.format}</span>}
          {item.score !== null && (
            <span className="inline-flex items-center gap-0.5 rounded-[6px] border border-line bg-card px-1.5 py-[3px] font-mono text-[9.5px] leading-none text-ink-soft">
              <TrendingUp className="size-2.5" /> {item.score}/10
            </span>
          )}
        </div>

        {(item.approval || due || item.checklistTotal > 0) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {item.approval && item.stage !== "published" && <ApprovalChip approval={item.approval} />}
            {due && (
              <span
                className={clsx(
                  "inline-flex items-center gap-1 rounded-[6px] border px-1.5 py-[3px] font-mono text-[9.5px] font-semibold uppercase leading-none",
                  due.tone === "late" && "border-[#e7b9ad] bg-[#f6e1da] text-[#b03a26]",
                  due.tone === "soon" && "border-[#ecc79d] bg-[#fbeedc] text-[#c26a12]",
                  due.tone === "ok" && "border-line bg-card text-ink-soft",
                )}
              >
                <Flag className="size-2.5" /> {due.label}
              </span>
            )}
            {item.checklistTotal > 0 && (
              <span className={clsx("flex items-center gap-1 text-[11px]", item.checklistDone === item.checklistTotal ? "text-forest" : "text-ink-soft")}>
                <ListChecks className="size-3" /> {item.checklistDone}/{item.checklistTotal}
              </span>
            )}
          </div>
        )}

        {(item.scheduledDate || item.late) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {item.late && (
              <span className="rounded-[6px] border border-[#e7b9ad] bg-[#f6e1da] px-1.5 py-[3px] font-mono text-[9.5px] font-semibold uppercase leading-none text-[#b03a26]">
                passou da hora
              </span>
            )}
            {item.scheduledDate && (
              <span className={clsx("flex items-center gap-1 text-[11px]", item.late ? "text-[#b03a26]" : "text-ink-soft")}>
                <CalendarDays className="size-3" />
                {scheduleLabel(item.scheduledDate, item.scheduledTime)}
              </span>
            )}
          </div>
        )}

        {(project || item.assigneeId) && (
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-soft">
            {project && (
              <>
                <Folder className="size-3 shrink-0" style={{ color: project.color }} />
                <span className="min-w-0 flex-1 truncate">{project.name}</span>
              </>
            )}
            <span className="ml-auto">
              <MemberAvatar id={item.assigneeId} />
            </span>
          </div>
        )}
      </div>
    </button>
  );
}
