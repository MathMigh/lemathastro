import { NextResponse } from "next/server";
import { calculateBirthChart } from "@/app/lib/astrologyEngine";
import { generateHoraryReport } from "@/app/lib/horaryReport";
import { BirthDate } from "@/interfaces/BirthChartInterfaces";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const birthDate = body?.birthDate as BirthDate | undefined;
    const question = String(body?.question ?? "").trim();
    const topic = String(body?.topic ?? "").trim().toLowerCase();

    if (!birthDate) {
      return NextResponse.json(
        { erro: "Faltando payload 'birthDate' na requisição." },
        { status: 400 }
      );
    }

    if (!question) {
      return NextResponse.json(
        { erro: "Informe a pergunta horária antes de gerar a carta." },
        { status: 400 }
      );
    }

    const latitude = Number(birthDate.coordinates?.latitude);
    const longitude = Number(birthDate.coordinates?.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return NextResponse.json(
        { erro: "Selecione uma cidade válida na lista antes de gerar a carta horária." },
        { status: 400 }
      );
    }

    const chartData = await calculateBirthChart(birthDate);
    const traditionalReport = generateHoraryReport(chartData, question, topic);

    return NextResponse.json({
      ...chartData,
      birthDate,
      traditionalReport,
      question,
      horaryTopic: topic,
    });
  } catch (error: any) {
    console.error("Erro interno ao calcular a carta horária:", error);
    return NextResponse.json(
      {
        erro:
          "Erro ao calcular a carta horária: " +
          (error?.message || "Erro desconhecido"),
      },
      { status: 500 }
    );
  }
}
