import { BirthChart } from "@/interfaces/BirthChartInterfaces";
import { HoraryWitness } from "@/interfaces/HoraryInterfaces";
import {
  buildHoraryData,
  formatConditionSummary,
  getMutualReceptionSummary,
} from "./horaryCalculations";
import { formatDegrees } from "./traditionalCalculations";

function formatDateLine(chart: BirthChart): string {
  const { day, month, year, time, coordinates } = chart.birthDate;
  const timeLabel = `${time}`.includes(":") ? `${time}` : `${time}:00`;
  const placeLabel =
    coordinates.name ??
    `${coordinates.latitude.toFixed(4)}, ${coordinates.longitude.toFixed(4)}`;

  return `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year} ${timeLabel} | ${placeLabel}`;
}

function renderWitnessBlock(title: string, witnesses: HoraryWitness[]): string {
  if (witnesses.length === 0) {
    return `${title}\n- Nenhum testemunho destacado nesta categoria.\n`;
  }

  return `${title}\n${witnesses
    .map((witness) => `- ${witness.label}: ${witness.detail}`)
    .join("\n")}\n`;
}

function renderReceptionLines(receptions: ReturnType<typeof buildHoraryData>["receptions"]): string {
  if (receptions.length === 0) {
    return "- Nao foi possivel levantar as recepcoes entre os significadores.\n";
  }

  const mutualReception = getMutualReceptionSummary(receptions);
  const lines = receptions.map((reception) => {
    const details: string[] = [];

    if (reception.categories.length > 0) {
      details.push(`positiva: ${reception.categories.join(", ")}`);
    }

    if (reception.negativeCategories.length > 0) {
      details.push(`negativa: ${reception.negativeCategories.join(", ")}`);
    }

    return `- ${reception.fromPlanet} em relacao a ${reception.toPlanet}: ${reception.summary}${
      details.length > 0 ? ` (${details.join(" | ")})` : ""
    }.`;
  });

  if (mutualReception) {
    lines.push(`- ${mutualReception}`);
  }

  return `${lines.join("\n")}\n`;
}

export function generateHoraryReport(
  chart: BirthChart,
  question: string,
  topic?: string
): string {
  const data = buildHoraryData(chart, question, topic);
  const lines: string[] = [];

  lines.push("RELATORIO HORARIO TRADICIONAL - LINHA JOHN FRAWLEY");
  lines.push("=".repeat(68));
  lines.push(`Pergunta: ${question}`);
  lines.push(`Tema principal: ${data.topicLabel} (Casa ${data.significators.derivedHouse})`);
  lines.push(`Erecao da carta: ${formatDateLine(chart)}`);
  lines.push("");
  lines.push("METODO");
  lines.push("-".repeat(68));
  data.methodologyNotes.forEach((note) => lines.push(`- ${note}`));
  lines.push("");
  lines.push("CONTEXTO INICIAL");
  lines.push("-".repeat(68));
  data.ascendantNotes.forEach((note) => lines.push(`- ${note}`));
  lines.push(
    `- Ascendente: ${formatDegrees(chart.housesData.ascendant)} | condicao da carta: ${data.chartCondition}.`
  );
  lines.push(
    `- Lua: ${data.moonState.lightDescription} ${data.moonState.isVoidOfCourse ? "Lua vazia de curso." : "Lua com aplicacao atual."}`
  );
  if (data.moonState.nextAspectDescription) {
    lines.push(`- Proximo movimento lunar: ${data.moonState.nextAspectDescription}`);
  }
  if (data.moonState.viaCombusta !== "outside") {
    lines.push(`- Via Combusta: Lua ${data.moonState.viaCombusta}.`);
  }
  lines.push("");
  lines.push("SIGNIFICADORES");
  lines.push("-".repeat(68));
  lines.push(
    `- Consulente: ${data.significators.querent.lordName} (regente da Casa 1).`
  );
  lines.push(`  ${formatConditionSummary(data.significators.querent.condition)}`);
  lines.push(
    `- Quesitado: ${data.significators.quesited.lordName} (regente da Casa ${data.significators.derivedHouse}).`
  );
  lines.push(`  ${formatConditionSummary(data.significators.quesited.condition)}`);
  lines.push("- Lua (co-significadora do andamento da pergunta).");
  lines.push(`  ${formatConditionSummary(data.significators.moon)}`);
  lines.push("");
  lines.push("RECEPCOES");
  lines.push("-".repeat(68));
  lines.push(renderReceptionLines(data.receptions).trimEnd());
  lines.push("");
  lines.push("PERFEICAO");
  lines.push("-".repeat(68));
  if (data.directPerfection?.daysUntilPerfection) {
    lines.push(`- Aspecto direto: ${data.directPerfection.description}`);
  } else {
    lines.push("- Aspecto direto: nao ha perfeicao corporal imediata entre os significadores.");
  }
  if (data.directPerfection?.afterSignChange) {
    lines.push(`- Mudanca de signo: ${data.directPerfection.afterSignChange.description}`);
  }
  if (data.indirectPerfections.length > 0) {
    data.indirectPerfections.forEach((perfection) => {
      lines.push(`- ${perfection.type === "translation" ? "Traducao" : "Colecao"}: ${perfection.description}`);
    });
  } else {
    lines.push("- Perfeicoes indiretas: nenhuma traducao ou colecao relevante foi encontrada.");
  }
  if (data.blockingTestimonies.length > 0) {
    data.blockingTestimonies.forEach((blocking) => {
      lines.push(
        `- ${blocking.type === "frustration" ? "Frustracao" : "Proibicao"}: ${blocking.description}`
      );
    });
  } else {
    lines.push("- Impedimentos visiveis: nenhuma proibicao ou frustracao dominante encontrada no quadro atual.");
  }
  lines.push("");
  lines.push("QUADRO DOS TESTEMUNHOS");
  lines.push("-".repeat(68));
  lines.push(renderWitnessBlock("Favoraveis", data.supportiveWitnesses).trimEnd());
  lines.push("");
  lines.push(renderWitnessBlock("Contrarios", data.contraryWitnesses).trimEnd());
  lines.push("");
  lines.push(renderWitnessBlock("Contextuais", data.contextualWitnesses).trimEnd());

  return `${lines.join("\n")}\n`;
}
