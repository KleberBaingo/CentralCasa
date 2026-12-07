import { ComingSoon, PageHeader } from "@/components/page-header";

export default function ConteudoPage() {
  return (
    <>
      <PageHeader title="Conteúdo" subtitle="Planejamento e criação" crumb="Conteúdo" />
      <ComingSoon
        items={[
          "Kanban por etapa: Ideia → Criando → Revisão → Alteração → Aprovado → Publicado",
          "Filtro por plataforma (Instagram, YouTube, X, Pinterest…)",
          "Nota de 0 a 10 para priorizar ideias",
          "Calendário editorial com os posts agendados",
        ]}
      />
    </>
  );
}
