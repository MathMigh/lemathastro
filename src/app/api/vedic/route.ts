import { NextResponse } from "next/server";
import { calculateBirthChart } from "@/app/lib/astrologyEngine";
import { buildVedicSuite, VedicAyanamsa } from "@/app/lib/vedic";
import { BirthDate } from "@/interfaces/BirthChartInterfaces";
import type { JyotishConfig } from "@/app/lib/jyotish/types";

interface VedicPayload {
  primary: BirthDate;
  transit: BirthDate;
  partner?: BirthDate;
  ayanamsa?: VedicAyanamsa;
  config?: Partial<JyotishConfig>;
  question?: string;
  eventType?: string;
  selectedYear?: number;
}

function hasCoordinates(input?: BirthDate) {
  return Boolean(
    input &&
      Number.isFinite(Number(input.coordinates?.latitude)) &&
      Number.isFinite(Number(input.coordinates?.longitude))
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as VedicPayload;

    if (!hasCoordinates(body.primary) || !hasCoordinates(body.transit)) {
      return NextResponse.json(
        { erro: "Selecione cidades validas para o mapa natal e para o transito." },
        { status: 400 }
      );
    }

    if (body.partner && !hasCoordinates(body.partner)) {
      return NextResponse.json(
        { erro: "A segunda pessoa precisa ter uma cidade valida selecionada." },
        { status: 400 }
      );
    }

    const [primaryChart, transitChart, partnerChart] = await Promise.all([
      calculateBirthChart(body.primary),
      calculateBirthChart(body.transit),
      body.partner ? calculateBirthChart(body.partner) : Promise.resolve(undefined),
    ]);

    const suite = await buildVedicSuite(
      primaryChart,
      transitChart,
      body.ayanamsa ?? "lahiri",
      partnerChart,
      {
        config: body.config,
        question: body.question,
        eventType: body.eventType,
        selectedYear: body.selectedYear,
      }
    );

    return NextResponse.json(suite);
  } catch (error) {
    console.error("Erro ao montar a suite vedica:", error);

    return NextResponse.json(
      {
        erro:
          "Nao consegui montar a leitura vedica agora. " +
          ((error as Error)?.message ?? "Erro desconhecido"),
      },
      { status: 500 }
    );
  }
}
