import { ComingSoon, PageHeader } from "@/components/page-header";

export default function TarefasPage() {
  return (
    <>
      <PageHeader title="Tarefas" subtitle="A semana e o calendário" crumb="Tarefas" />
      <ComingSoon
        items={[
          "Criar, editar e concluir tarefas",
          "Visão da semana: uma coluna por dia, dividida em manhã / tarde / noite",
          "Arrastar e soltar entre dias e períodos",
          "Status (a fazer, fazendo, concluído), projeto e checklist",
          "Tarefas repetidas (diárias, semanais…)",
        ]}
      />
    </>
  );
}
