import { ComingSoon, PageHeader } from "@/components/page-header";

export default function HabitosPage() {
  return (
    <>
      <PageHeader title="Hábitos" subtitle="Um dia de cada vez" crumb="Hábitos" />
      <ComingSoon
        items={[
          "Cadastrar hábitos com ícone, cor e dias da semana",
          "Marcar como feito no dia (ou contar: 3 de 8 copos)",
          "Sequência de dias (streak) e mapa do mês",
        ]}
      />
    </>
  );
}
