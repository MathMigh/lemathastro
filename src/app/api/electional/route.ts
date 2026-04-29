import { NextResponse } from "next/server";
import { calculateBirthChart } from "@/app/lib/astrologyEngine";
import {
  generateElectionalReport,
  inferElectionalTheme,
} from "@/app/lib/electionalReport";
import { BirthDate } from "@/interfaces/BirthChartInterfaces";

function parseSecondaryHouses(value: unknown): number[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => Number(item))
      .filter((item) => Number.isFinite(item) && item >= 1 && item <= 12);
  }

  return [];
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const birthDate = body?.birthDate as BirthDate | undefined;
    const event = String(body?.event ?? "").trim();
    const objective = String(body?.objective ?? "").trim();
    const action = String(body?.action ?? "").trim();
    const topicHouse = Number(body?.topicHouse ?? 10);
    const secondaryHouses = parseSecondaryHouses(body?.secondaryHouses);
    const natalReference = body?.natalReference as
      | { name?: string; birthDate?: BirthDate }
      | undefined;

    if (!birthDate) {
      return NextResponse.json(
        { erro: "Faltando payload 'birthDate' na requisição." },
        { status: 400 }
      );
    }

    if (!event || !objective || !action) {
      return NextResponse.json(
        { erro: "Informe evento, objetivo declarado e ação a ser iniciada." },
        { status: 400 }
      );
    }

    const latitude = Number(birthDate.coordinates?.latitude);
    const longitude = Number(birthDate.coordinates?.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return NextResponse.json(
        { erro: "Selecione uma cidade válida na lista antes de gerar a eleição." },
        { status: 400 }
      );
    }

    const resolvedTheme = inferElectionalTheme({
      event,
      objective,
      action,
      topicHouse,
      secondaryHouses,
    });
    const [chartData, natalChart] = await Promise.all([
      calculateBirthChart(birthDate),
      natalReference?.birthDate
        ? calculateBirthChart(natalReference.birthDate)
        : Promise.resolve(undefined),
    ]);
    const traditionalReport = generateElectionalReport(chartData, {
      event,
      objective,
      action,
      topicHouse: resolvedTheme.topicHouse,
      secondaryHouses: resolvedTheme.secondaryHouses,
      natalChart,
      natalProfileName: natalReference?.name,
      resolvedTheme,
    });

    return NextResponse.json({
      ...chartData,
      birthDate,
      traditionalReport,
      electionalEvent: event,
      electionalObjective: objective,
      electionalAction: action,
      electionalTopicHouse: resolvedTheme.topicHouse,
      electionalSecondaryHouses: resolvedTheme.secondaryHouses,
      electionalNatalProfileName: natalReference?.name,
    });
  } catch (error: any) {
    console.error("Erro interno ao calcular eleição:", error);
    return NextResponse.json(
      {
        erro:
          "Erro ao calcular eleição: " +
          (error?.message || "Erro desconhecido"),
      },
      { status: 500 }
    );
  }
}
