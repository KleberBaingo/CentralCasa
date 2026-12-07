import { PageHeader } from "@/components/page-header";
import { AgendaView } from "@/features/agenda/agenda-view";
import { getAgenda } from "@/features/agenda/queries";
import { monthNav, weekNav } from "@/lib/calendar-nav";
import { APP_TIMEZONE, todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { utcToZoned } from "@/lib/tz";

export const dynamic = "force-dynamic";

type Search = { view?: string; semana?: string; mes?: string; novo?: string };

export default async function AgendaPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayISO();

  const { key, ...nav } =
    params.view === "semana"
      ? { view: "semana" as const, ...weekNav("/agenda", params.semana, today) }
      : { view: "mes" as const, ...monthNav("/agenda", params.mes, today, "mes") };

  const { occurrences, deadlines, posts } = await getAgenda(user.id, nav.days[0], nav.days[nav.days.length - 1]);

  return (
    <>
      <PageHeader title="Agenda" subtitle="Compromissos e prazos" crumb="Agenda" />
      <AgendaView
        key={key}
        today={today}
        nowMin={utcToZoned(new Date(), APP_TIMEZONE).minutes}
        occurrences={occurrences}
        deadlines={deadlines}
        posts={posts}
        openNew={params.novo === "1"}
        {...nav}
      />
    </>
  );
}
