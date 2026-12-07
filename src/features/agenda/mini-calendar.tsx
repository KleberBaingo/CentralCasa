import Link from "next/link";
import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowUpRight } from "lucide-react";
import type { ContentDTO } from "@/features/content/types";
import { POST_COLOR, type Deadline, type EventOccurrence } from "./types";

/** Calendário compacto do mês para o Início (bolinhas: agenda e prazos). */
export function MiniCalendar({
  days,
  month,
  today,
  occurrences,
  deadlines,
  posts,
}: {
  days: string[];
  month: string;
  today: string;
  occurrences: EventOccurrence[];
  deadlines: Deadline[];
  posts: ContentDTO[];
}) {
  const postDays = new Set(posts.map((p) => p.scheduledDate));
  const todayPosts = posts.filter((p) => p.scheduledDate === today);
  const evDays = new Map<string, number>();
  occurrences.forEach((o) => evDays.set(o.date, (evDays.get(o.date) ?? 0) + 1));
  const dlDays = new Map<string, number>();
  deadlines.filter((d) => !d.done).forEach((d) => dlDays.set(d.date, (dlDays.get(d.date) ?? 0) + 1));

  const todayEvents = occurrences.filter((o) => o.date === today);
  const todayDeadlines = deadlines.filter((d) => d.date === today && !d.done);

  return (
    <div className="card flex flex-col p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-serif text-2xl first-letter:uppercase">{format(parseISO(`${month}-01`), "MMMM", { locale: ptBR })}</h2>
        <Link href="/agenda" className="rounded-full bg-forest px-3 py-1 text-xs font-semibold text-paper">
          ABRIR
        </Link>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => (
          <span key={i} className="label">
            {d}
          </span>
        ))}
        {days.map((day) => {
          const inMonth = day.startsWith(month);
          const isToday = day === today;
          const ev = evDays.get(day) ?? 0;
          const dl = dlDays.get(day) ?? 0;
          return (
            <Link
              key={day}
              href={`/agenda?view=semana&semana=${day}`}
              className={clsx("flex flex-col items-center gap-0.5 py-0.5", !inMonth && "opacity-35")}
            >
              <span
                className={clsx(
                  "grid size-7 place-items-center rounded-full font-mono text-[11px]",
                  isToday ? "bg-terracotta font-bold text-paper" : inMonth && (ev || dl || postDays.has(day)) ? "bg-paper ring-1 ring-line" : "",
                )}
              >
                {format(parseISO(day), "d")}
              </span>
              <span className="flex h-1 gap-0.5">
                {ev > 0 && <span className="size-1 rounded-full bg-[#5b58c4]" />}
                {dl > 0 && <span className="size-1 rounded-full bg-terracotta" />}
                {postDays.has(day) && <span className="size-1 rounded-full" style={{ background: POST_COLOR }} />}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-3 flex justify-center gap-4 font-mono text-[9.5px] uppercase tracking-wide text-ink-soft">
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-[#5b58c4]" /> agenda
        </span>
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-terracotta" /> prazos
        </span>
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-full" style={{ background: POST_COLOR }} /> posts
        </span>
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <Link href="/agenda?view=semana" className="mb-2 flex items-center justify-between text-sm">
          <span>
            <span className="font-serif text-lg">Hoje</span>{" "}
            <span className="text-ink-soft">
              · {todayEvents.length} {todayEvents.length === 1 ? "compromisso" : "compromissos"} · {todayDeadlines.length}{" "}
              {todayDeadlines.length === 1 ? "prazo" : "prazos"}
              {todayPosts.length > 0 && ` · ${todayPosts.length} ${todayPosts.length === 1 ? "post" : "posts"}`}
            </span>
          </span>
          <ArrowUpRight className="size-4 text-ink-soft" />
        </Link>
        <ul className="space-y-1.5">
          {todayEvents.slice(0, 3).map((o) => (
            <li key={o.key} className="flex items-center gap-2 text-[13px]">
              <span className="size-2 shrink-0 rounded-full" style={{ background: o.series.color }} />
              <span className="w-11 shrink-0 font-mono text-[11px] text-ink-soft">{o.series.allDay ? "dia" : o.startTime}</span>
              <span className="truncate">{o.series.title}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
