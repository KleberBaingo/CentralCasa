"use client";

import clsx from "clsx";
import { scheduleLabel } from "./format";
import { CalendarDays, Folder, TrendingUp } from "lucide-react";
import type { ProjectDTO } from "@/features/tasks/types";
import { platformMeta, type ContentDTO } from "./types";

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

export { scheduleLabel };

export function ContentCard({
  item,
  project,
  onOpen,
  dragging,
}: {
  item: ContentDTO;
  project?: ProjectDTO;
  onOpen: () => void;
  dragging?: boolean;
}) {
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

        {project && (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-soft">
            <Folder className="size-3" style={{ color: project.color }} />
            {project.name}
          </p>
        )}
      </div>
    </button>
  );
}
