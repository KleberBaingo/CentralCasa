import { ComingSoon, PageHeader } from "@/components/page-header";

export default function AgendaPage() {
  return (
    <>
      <PageHeader title="Agenda" subtitle="Compromissos e prazos" crumb="Agenda" />
      <ComingSoon
        items={[
          "Calendário do mês e da semana",
          "Compromissos com horário, local e repetição",
          "Prazos de tarefas e posts agendados aparecendo no mesmo calendário (bolinhas coloridas)",
        ]}
      />
    </>
  );
}
