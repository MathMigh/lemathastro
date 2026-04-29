"use client";

import Image from "next/image";
import { ReactNode } from "react";
import { AspectType } from "@/interfaces/AstroChartInterfaces";
import { PlanetType } from "@/interfaces/BirthChartInterfaces";
import {
  formatSignColor,
  getAspectImage,
  getPlanetImage,
} from "@/app/utils/chartUtils";
import {
  SynastryArabicPartRow,
  SynastryAspectRow,
  SynastryDissociatedAspectRow,
  SynastryEssentialRow,
  SynastryFixedStarRow,
  SynastryMoonRow,
  SynastryOverlayRow,
  SynastryPositionRow,
  SynastryReceptionRow,
  SynastryTechnicalData,
} from "@/app/lib/synastryReport";

interface SynastryTraditionalTablesProps {
  data: SynastryTechnicalData;
}

const PLANET_TYPE_BY_NAME: Record<string, PlanetType> = {
  Sol: "sun",
  Lua: "moon",
  Mercúrio: "mercury",
  Vênus: "venus",
  Marte: "mars",
  Júpiter: "jupiter",
  Saturno: "saturn",
  Urano: "uranus",
  Netuno: "neptune",
  Plutão: "pluto",
  "Nodo Norte": "northNode",
  "Nodo Sul": "southNode",
};

const ARABIC_PART_ICON_BY_NAME: Record<string, string> = {
  Fortuna: "fortune",
  Espírito: "spirit",
  Necessidade: "necessity",
  Amor: "love",
  Valor: "valor",
  Vitória: "victory",
  Cativeiro: "captivity",
  Casamento: "venus",
};

const SIGN_GLYPHS: Record<string, string> = {
  Áries: "♈︎",
  Touro: "♉︎",
  Gêmeos: "♊︎",
  Câncer: "♋︎",
  Leão: "♌︎",
  Virgem: "♍︎",
  Libra: "♎︎",
  Escorpião: "♏︎",
  Sagitário: "♐︎",
  Capricórnio: "♑︎",
  Aquário: "♒︎",
  Peixes: "♓︎",
};

export default function SynastryTraditionalTables({
  data,
}: SynastryTraditionalTablesProps) {
  return (
    <section className="grid w-full gap-5 xl:grid-cols-2">
      <TablePanel title={`Temperamentos - ${data.nameA} / ${data.nameB}`} wide>
        <DataTable
          headers={["Mapa", "Secto", "Temperamento"]}
          rows={[
            [data.nameA, data.sectA, data.temperamentA],
            [data.nameB, data.sectB, data.temperamentB],
          ]}
        />
      </TablePanel>

      <TablePanel title={`Posições planetárias - ${data.nameA}`}>
        <PositionsTable rows={data.positionsA} />
      </TablePanel>

      <TablePanel title={`Posições planetárias - ${data.nameB}`}>
        <PositionsTable rows={data.positionsB} />
      </TablePanel>

      <TablePanel title={`Dignidades essenciais - ${data.nameA}`}>
        <EssentialTable rows={data.essentialA} />
      </TablePanel>

      <TablePanel title={`Dignidades essenciais - ${data.nameB}`}>
        <EssentialTable rows={data.essentialB} />
      </TablePanel>

      <TablePanel title="Planetas de A nas casas de B">
        <OverlayTable rows={data.overlayAToB} planetHeader="Planeta A" houseHeader="Casa de B" />
      </TablePanel>

      <TablePanel title="Planetas de B nas casas de A">
        <OverlayTable rows={data.overlayBToA} planetHeader="Planeta B" houseHeader="Casa de A" />
      </TablePanel>

      <TablePanel title="Aspectos entre os mapas" wide>
        <div className="mb-4 grid gap-3 text-sm text-slate-700 sm:grid-cols-3">
          <SummaryPill label="Total" value={data.summary.totalMajorAspects} />
          <SummaryPill label="Aplicativos" value={data.summary.applyingAspects} />
          <SummaryPill label="Separativos" value={data.summary.separatingAspects} />
        </div>
        <CrossAspectsTable rows={data.aspects} />
      </TablePanel>

      <TablePanel title="Recepções nos aspectos" wide>
        <div className="mb-4 grid gap-3 text-sm text-slate-700 sm:grid-cols-3">
          <SummaryPill label="Fortes" value={data.summary.strongReceptions} />
          <SummaryPill label="Médias" value={data.summary.mediumReceptions} />
          <SummaryPill label="Fracas" value={data.summary.weakReceptions} />
        </div>
        <ReceptionsTable rows={data.receptions} />
      </TablePanel>

      <TablePanel title="Lua nos dois mapas" wide>
        <MoonTable rows={data.moons} />
      </TablePanel>

      <TablePanel title="Antíscia entre mapas" wide>
        <DataTable
          headers={["Planeta A", "Antíscia", "Planeta B", "Orbe"]}
          rows={data.antiscia.map((row) => [
            <PlanetLabel key="a" name={row.planetA} />,
            row.antiscion,
            <PlanetLabel key="b" name={row.planetB} />,
            row.orbLabel,
          ])}
        />
      </TablePanel>

      <TablePanel title="Aspectos dissociados" wide>
        <DissociatedAspectsTable rows={data.dissociatedAspects} />
      </TablePanel>

      <TablePanel title={`Partes árabes - ${data.nameA}`}>
        <ArabicPartsTable rows={data.arabicPartsA} />
      </TablePanel>

      <TablePanel title={`Partes árabes - ${data.nameB}`}>
        <ArabicPartsTable rows={data.arabicPartsB} />
      </TablePanel>

      <TablePanel title={`Estrelas fixas - ${data.nameA}`}>
        <FixedStarsTable rows={data.fixedStarsA} />
      </TablePanel>

      <TablePanel title={`Estrelas fixas - ${data.nameB}`}>
        <FixedStarsTable rows={data.fixedStarsB} />
      </TablePanel>

    </section>
  );
}

function TablePanel({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={`overflow-hidden rounded-[1.75rem] border border-white/65 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(244,238,228,0.98))] text-slate-900 shadow-[0_26px_70px_rgba(0,0,0,0.22)] ${
        wide ? "xl:col-span-2" : ""
      }`}
    >
      <div className="border-b border-slate-200/80 px-5 pb-4 pt-5">
        <span className="section-eyebrow text-[0.62rem]! text-amber-800/80">
          Sinastria tradicional
        </span>
        <h2 className="font-[var(--font-geist-mono)] text-xl font-semibold text-slate-900">
          {title}
        </h2>
      </div>
      <div className="overflow-x-auto px-5 py-5">{children}</div>
    </div>
  );
}

function SummaryPill({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border border-amber-900/15 bg-white/70 px-4 py-3">
      <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-amber-900/70">
        {label}
      </span>
      <span className="mt-1 block text-lg font-semibold text-slate-900">{value}</span>
    </div>
  );
}

function DataTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: ReactNode[][];
}) {
  return (
    <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-slate-300/80">
          {headers.map((header) => (
            <th key={header} className="px-3 py-2 font-semibold text-slate-700">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td className="px-3 py-3 text-slate-500" colSpan={headers.length}>
              Nenhum registro dentro do critério técnico.
            </td>
          </tr>
        ) : (
          rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-slate-200/70 last:border-b-0">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-3 py-2 align-top text-slate-800">
                  {cell}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

function PlanetLabel({ name, antiscion = false }: { name: string; antiscion?: boolean }) {
  const type = PLANET_TYPE_BY_NAME[name];

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      {type ? getPlanetImage(type, { size: 18, isAntiscion: antiscion }) : null}
      <span>{name}</span>
    </span>
  );
}

function AspectLabel({ aspect, label }: { aspect: AspectType; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      {getAspectImage(aspect, 16)}
      <span>{label}</span>
    </span>
  );
}

function SignLabel({ sign }: { sign: string }) {
  const glyph = SIGN_GLYPHS[sign];

  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      {glyph ? formatSignColor(`${sign} ${glyph}`) : sign}
    </span>
  );
}

function ScoreCell({ score }: { score: number }) {
  return (
    <span
      className={`whitespace-nowrap font-semibold ${
        score < 0 ? "text-red-700" : score > 0 ? "text-emerald-700" : "text-slate-700"
      }`}
    >
      {score > 0 ? `+${score}` : score}
    </span>
  );
}

function StrengthBadge({ strength }: { strength: string }) {
  const tone =
    strength === "forte"
      ? "border-emerald-700/20 bg-emerald-50 text-emerald-800"
      : strength === "média"
        ? "border-amber-700/20 bg-amber-50 text-amber-800"
        : strength === "fraca"
          ? "border-slate-300 bg-slate-50 text-slate-700"
          : "border-slate-200 bg-white/70 text-slate-500";

  return (
    <span className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold ${tone}`}>
      {strength}
    </span>
  );
}

function PartLabel({ row }: { row: SynastryArabicPartRow }) {
  const icon = ARABIC_PART_ICON_BY_NAME[row.name] ?? "custom-lot";

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <Image
        alt=""
        src={`/planets/${icon}.png`}
        width={18}
        height={18}
        unoptimized
      />
      <span>{row.name}</span>
    </span>
  );
}

function StarPointLabel({ row }: { row: SynastryFixedStarRow }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      {row.pointPlanetType ? (
        getPlanetImage(row.pointPlanetType, { size: 18 })
      ) : (
        <Image alt="" src="/stars.png" width={18} height={18} unoptimized />
      )}
      <span>{row.pointName}</span>
    </span>
  );
}

function PositionsTable({ rows }: { rows: SynastryPositionRow[] }) {
  return (
    <DataTable
      headers={["Planeta", "Signo", "Grau", "Casa", "Movimento"]}
      rows={rows.map((row) => [
        <PlanetLabel key="planet" name={row.planet} />,
        <SignLabel key="sign" sign={row.sign} />,
        row.degree,
        row.house,
        row.motion,
      ])}
    />
  );
}

function EssentialTable({ rows }: { rows: SynastryEssentialRow[] }) {
  return (
    <DataTable
      headers={["Planeta", "Domicílio", "Exaltação", "Triplicidade", "Termo", "Face", "Pontuação", "Estado"]}
      rows={rows.map((row) => [
        <PlanetLabel key="planet" name={row.planet} />,
        row.domicile,
        row.exaltation,
        row.triplicity,
        row.term,
        row.face,
        <ScoreCell key="score" score={row.score} />,
        row.state,
      ])}
    />
  );
}

function OverlayTable({
  rows,
  planetHeader,
  houseHeader,
}: {
  rows: SynastryOverlayRow[];
  planetHeader: string;
  houseHeader: string;
}) {
  return (
    <DataTable
      headers={[planetHeader, "Posição", houseHeader]}
      rows={rows.map((row) => [
        <PlanetLabel key="planet" name={row.planet} />,
        row.position,
        row.house,
      ])}
    />
  );
}

function CrossAspectsTable({ rows }: { rows: SynastryAspectRow[] }) {
  return (
    <DataTable
      headers={["Planeta A", "Aspecto", "Planeta B", "Orbe", "Estado", "Hierarquia", "Ponto externo"]}
      rows={rows.map((row) => [
        <PlanetLabel key="a" name={row.planetA} />,
        <AspectLabel key="aspect" aspect={row.aspect} label={row.aspectLabel} />,
        <PlanetLabel key="b" name={row.planetB} />,
        row.orbLabel,
        row.state,
        row.hierarchy,
        row.includesOuterPoint ? "sim" : "não",
      ])}
    />
  );
}

function ReceptionsTable({ rows }: { rows: SynastryReceptionRow[] }) {
  return (
    <DataTable
      headers={["Par", "A signo/regente", "B signo/regente", "B em dignidade de A", "Força A", "A em dignidade de B", "Força B", "Mútua"]}
      rows={rows.map((row) => [
        row.pair,
        row.planetASignRuler,
        row.planetBSignRuler,
        row.aReceivesB,
        <StrengthBadge key="a" strength={row.aStrength} />,
        row.bReceivesA,
        <StrengthBadge key="b" strength={row.bStrength} />,
        row.mutual ? "sim" : "não",
      ])}
    />
  );
}

function MoonTable({ rows }: { rows: SynastryMoonRow[] }) {
  return (
    <DataTable
      headers={["Mapa", "Posição", "Casa", "Dignidade", "Próximo aspecto", "Aplicação ao outro mapa", "Conexões com outro mapa"]}
      rows={rows.map((row) => [
        row.owner,
        row.position,
        row.house,
        row.dignity,
        row.nextAspect,
        row.nextCrossApplication,
        row.crossConnections,
      ])}
    />
  );
}

function DissociatedAspectsTable({ rows }: { rows: SynastryDissociatedAspectRow[] }) {
  return (
    <DataTable
      headers={["Planeta A", "Planeta B", "Aspecto por grau", "Orbe", "Relação por signo", "Hierarquia"]}
      rows={rows.map((row) => [
        <PlanetLabel key="a" name={row.planetA} />,
        <PlanetLabel key="b" name={row.planetB} />,
        <AspectLabel key="aspect" aspect={row.aspect} label={row.aspectLabel} />,
        row.orbLabel,
        row.relationBySign,
        "quase irrelevante",
      ])}
    />
  );
}

function ArabicPartsTable({ rows }: { rows: SynastryArabicPartRow[] }) {
  return (
    <DataTable
      headers={["Parte", "Posição", "Casa", "Almuten", "Fórmula", "Antíscia", "Aspectos com outro mapa"]}
      rows={rows.map((row) => [
        <PartLabel key="part" row={row} />,
        row.position,
        row.house,
        row.almuten,
        row.formula,
        row.antiscion,
        row.crossAspects,
      ])}
    />
  );
}

function FixedStarsTable({ rows }: { rows: SynastryFixedStarRow[] }) {
  return (
    <DataTable
      headers={["Ponto", "Estrela", "Posição", "Orbe", "Natureza", "Relevante"]}
      rows={rows.map((row) => [
        <StarPointLabel key="point" row={row} />,
        <span key="star" className="inline-flex items-center gap-2 whitespace-nowrap">
          <Image
            alt=""
            src={row.isRelevant ? "/table-relevant-star.png" : "/star.png"}
            width={18}
            height={18}
            unoptimized
          />
          {row.starName}
        </span>,
        row.starLongitudeLabel,
        row.orbLabel,
        row.nature,
        row.isRelevant ? "sim" : "não",
      ])}
    />
  );
}
