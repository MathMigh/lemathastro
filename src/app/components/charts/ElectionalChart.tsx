import ChartAndData from "../ChartAndData";
import { useBirthChart } from "@/contexts/BirthChartContext";
import { calculateArabicLots } from "@/app/lib/arabicLots";

export default function ElectionalChart() {
  const { electionalChart } = useBirthChart();

  if (!electionalChart) {
    return null;
  }

  const subtitle = [
    electionalChart.electionalEvent
      ? `Evento: ${electionalChart.electionalEvent}`
      : undefined,
    electionalChart.electionalAction
      ? `Ação: ${electionalChart.electionalAction}`
      : undefined,
    electionalChart.electionalNatalProfileName
      ? `Natal: ${electionalChart.electionalNatalProfileName}`
      : undefined,
    electionalChart.electionalTopicHouse
      ? `Casa ${electionalChart.electionalTopicHouse}`
      : undefined,
  ]
    .filter(Boolean)
    .join(" | ");

  return (
    <div className="mb-4 flex w-full flex-col items-center justify-center gap-3">
      <div className="flex w-full flex-col items-center text-left">
        <ChartAndData
          innerChart={electionalChart}
          reportChart={electionalChart}
          arabicParts={calculateArabicLots(electionalChart)}
          chartDateProps={{
            chartType: "electional",
            birthChart: electionalChart,
            label: "Eleição",
          }}
          title="Astrologia Eletiva"
          subtitle={subtitle || undefined}
          reportTitle="Relatório Eletivo Tradicional"
          reportDescription="Relatório técnico para análise manual, sem julgamento automático."
          reportFilenamePrefix="Relatorio_Eletivo"
        />
      </div>
    </div>
  );
}
