import ChartAndData from "../ChartAndData";
import { useBirthChart } from "@/contexts/BirthChartContext";
import { calculateArabicLots } from "@/app/lib/arabicLots";
import { HORARY_TOPICS } from "@/app/lib/horaryTables";

export default function HoraryChart() {
  const { horaryChart } = useBirthChart();

  if (!horaryChart) {
    return null;
  }

  const topicLabel = horaryChart.horaryTopic
    ? HORARY_TOPICS[horaryChart.horaryTopic]?.label
    : undefined;
  const subtitle = horaryChart.question
    ? `Pergunta: ${horaryChart.question}`
    : undefined;

  return (
    <div className="mb-4 flex w-full flex-col items-center justify-center gap-3">
      <div className="flex w-full flex-col items-center text-left">
        <ChartAndData
          innerChart={horaryChart}
          arabicParts={calculateArabicLots(horaryChart)}
          chartDateProps={{
            chartType: "horary",
            birthChart: horaryChart,
            label: "Pergunta",
          }}
          title={topicLabel ? `Astrologia Horária - ${topicLabel}` : "Astrologia Horária"}
          subtitle={subtitle}
        />
      </div>
    </div>
  );
}
