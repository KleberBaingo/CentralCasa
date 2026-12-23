import { PageHeader } from "@/components/page-header";
import { ContentView } from "@/features/content/content-view";
import { getContent } from "@/features/content/queries";
import { monthNav } from "@/lib/calendar-nav";
import { todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

type Search = { view?: string; mes?: string; nova?: string };

export default async function ConteudoPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayISO();
  const { items, projects, campaigns } = await getContent(user.id);
  const nav = monthNav("/conteudo", params.mes, today, "calendario");
  const view =
    params.view === "calendario" || params.view === "resumo" || params.view === "campanhas" ? params.view : "etapas";

  return (
    <>
      <PageHeader title="Conteúdo" subtitle="Planejamento e criação" crumb="Conteúdo" />
      <ContentView
        key={`${view}-${nav.key}`}
        view={view}
        today={today}
        items={items}
        projects={projects}
        campaigns={campaigns}
        openNew={params.nova === "1"}
        month={{ key: nav.key, month: nav.month, label: nav.label, days: nav.days, prevHref: nav.prevHref, nextHref: nav.nextHref }}
      />
    </>
  );
}
