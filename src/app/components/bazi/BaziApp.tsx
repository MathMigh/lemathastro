"use client";

import Container from "@/app/components/Container";
import GeneratedReportPanel from "@/app/components/shared/GeneratedReportPanel";
import LocationAutocomplete, {
  LocationSelection,
} from "@/app/components/shared/LocationAutocomplete";
import {
  buildTongShuReading,
  generateBaziAnnualReport,
  generateBaziCompatibilityReport,
  generateBaziNatalReport,
  generateTongShuReport,
  generateZiWeiReport,
  TongShuReading,
} from "@/app/lib/chineseReports";
import {
  DetailBlock,
  buildBaziAnnualBlocks,
  buildBaziCompatibilityBlocks,
  buildBaziNatalBlocks,
  buildTongShuBlocks,
  buildZiWeiBlocks,
} from "@/app/lib/chineseTechniques";
import {
  BaziChart,
  BaziInput,
  ElementName,
  Gender,
  Pillar,
  calculateBazi,
  getAnimal,
  getStemMeta,
  mergeElementScores,
} from "@/app/lib/bazi";
import { ZiWeiProfile, calculateZiWeiProfile } from "@/app/lib/ziwei";
import { useMemo, useState } from "react";
import {
  FiActivity,
  FiCalendar,
  FiClock,
  FiCompass,
  FiLayers,
  FiMoon,
  FiRefreshCw,
  FiStar,
  FiSun,
  FiTrendingUp,
  FiUser,
} from "react-icons/fi";

type ServiceKey = "natal" | "compatibility" | "annual" | "ziwei" | "tongshu";

interface ChineseSuite {
  natalChart: BaziChart;
  partnerChart: BaziChart;
  periodChart: BaziChart;
  ziWeiProfile: ZiWeiProfile;
  tongShu: TongShuReading;
  reports: Record<ServiceKey, string>;
  blocks: Record<ServiceKey, DetailBlock[]>;
}

const defaultLocation: LocationSelection = {
  name: "Barra Mansa, Rio de Janeiro, Brasil",
  city: "Barra Mansa",
  region: "Rio de Janeiro",
  country: "Brasil",
  latitude: -22.5441,
  longitude: -44.1719,
  utcOffset: -3,
};

function createInput(
  name: string,
  date: string,
  time: string,
  gender: Gender,
  location: LocationSelection
): BaziInput {
  return {
    name,
    date,
    time,
    gender,
    location: location.name ?? "",
    latitude: location.latitude,
    longitude: location.longitude,
    utcOffset: location.utcOffset,
    unknownTime: false,
    solarTime: true,
    dayStartsAt23: true,
    splitLuck: true,
    schoolMode: "ziping-conservative",
  };
}

const primarySeed = createInput("Nativo", "2001-04-21", "06:45", "male", defaultLocation);
const partnerSeed = createInput("Pessoa B", "2002-09-14", "18:20", "female", {
  ...defaultLocation,
  name: "Rio de Janeiro, Rio de Janeiro, Brasil",
  city: "Rio de Janeiro",
  latitude: -22.9068,
  longitude: -43.1729,
});
const periodSeed = createInput("Periodo", "2026-04-25", "12:00", "male", defaultLocation);

const SERVICE_META: Record<
  ServiceKey,
  {
    label: string;
    title: string;
    description: string;
    action: string;
    icon: React.ReactNode;
  }
> = {
  natal: {
    label: "BaZi Natal",
    title: "BaZi natal",
    description: "Mestre do Dia, pilares, elementos e ciclos em um modulo proprio.",
    action: "Gerar BaZi natal",
    icon: <FiSun />,
  },
  compatibility: {
    label: "Sinastria BaZi",
    title: "Sinastria BaZi",
    description: "Compare dois mapas por pilares, elementos dominantes e pulso do vinculo.",
    action: "Gerar sinastria BaZi",
    icon: <FiRefreshCw />,
  },
  annual: {
    label: "Ta Yun e Ano",
    title: "Ta Yun e leitura anual",
    description: "Cruze o mapa natal com o periodo analisado e o ciclo de sorte ativo.",
    action: "Gerar leitura anual",
    icon: <FiTrendingUp />,
  },
  ziwei: {
    label: "Zi Wei Dou Shu",
    title: "Zi Wei Dou Shu",
    description: "Veja o eixo Ming Gong, Shen Gong e os palacios em tela separada.",
    action: "Gerar leitura Zi Wei",
    icon: <FiLayers />,
  },
  tongshu: {
    label: "Tong Shu Diario",
    title: "Tong Shu do dia",
    description: "Abra o dia por pilar, atividades favorecidas, cautelas e horas uteis.",
    action: "Gerar Tong Shu",
    icon: <FiCompass />,
  },
};

const elementColor: Record<ElementName, string> = {
  Madeira: "bg-emerald-600",
  Fogo: "bg-red-600",
  Terra: "bg-amber-600",
  Metal: "bg-zinc-700",
  Agua: "bg-sky-700",
};

const elementWash: Record<ElementName, string> = {
  Madeira: "bg-emerald-50 border-emerald-200",
  Fogo: "bg-red-50 border-red-200",
  Terra: "bg-amber-50 border-amber-200",
  Metal: "bg-zinc-50 border-zinc-200",
  Agua: "bg-sky-50 border-sky-200",
};

function buildChineseSuite(
  natalInput: BaziInput,
  partnerInput: BaziInput,
  periodInput: BaziInput
): ChineseSuite {
  const natalChart = calculateBazi(natalInput, new Date(periodInput.date).getFullYear());
  const partnerChart = calculateBazi(partnerInput, new Date(periodInput.date).getFullYear());
  const periodChart = calculateBazi(periodInput, new Date(periodInput.date).getFullYear());
  const ziWeiProfile = calculateZiWeiProfile(natalInput, natalChart);
  const tongShu = buildTongShuReading(periodChart);

  return {
    natalChart,
    partnerChart,
    periodChart,
    ziWeiProfile,
    tongShu,
    reports: {
      natal: generateBaziNatalReport(natalChart),
      compatibility: generateBaziCompatibilityReport(natalChart, partnerChart),
      annual: generateBaziAnnualReport(natalChart, periodChart),
      ziwei: generateZiWeiReport(ziWeiProfile, natalChart),
      tongshu: generateTongShuReport(tongShu, periodChart),
    },
    blocks: {
      natal: buildBaziNatalBlocks(natalChart),
      compatibility: buildBaziCompatibilityBlocks(natalChart, partnerChart),
      annual: buildBaziAnnualBlocks(natalInput, natalChart, periodChart),
      ziwei: buildZiWeiBlocks(natalChart, ziWeiProfile),
      tongshu: buildTongShuBlocks(periodChart),
    },
  };
}

function updateInput<K extends keyof BaziInput>(
  setter: (value: BaziInput) => void,
  value: BaziInput,
  key: K,
  next: BaziInput[K]
) {
  setter({ ...value, [key]: next });
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center gap-2 text-[0.68rem] font-bold uppercase tracking-[0.2em] text-amber-100/70">
        {icon}
        {label}
      </span>
      {children}
    </label>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={() => onChange(!checked)}
      className={`flex min-h-11 items-center justify-between gap-3 rounded-2xl border px-3 py-2 text-left text-xs font-bold transition ${
        checked
          ? "border-amber-300/50 bg-amber-200/14 text-amber-50"
          : "border-amber-200/14 bg-white/[0.03] text-amber-100/78 hover:border-amber-200/28"
      }`}
    >
      <span>{label}</span>
      <span
        className={`h-4 w-7 rounded-full border p-0.5 ${
          checked ? "border-amber-100/55 bg-amber-100/20" : "border-amber-200/18 bg-white/[0.04]"
        }`}
      >
        <span
          className={`block h-2.5 w-2.5 rounded-full bg-current transition ${
            checked ? "translate-x-3" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}

function ChineseForm({
  title,
  value,
  onChange,
}: {
  title: string;
  value: BaziInput;
  onChange: (nextValue: BaziInput) => void;
}) {
  return (
    <section className="rounded-[1.6rem] border border-amber-200/14 bg-white/[0.03] p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.22em] text-amber-200/84">
            {title}
          </p>
          <h2 className="mt-1 text-xl font-black text-amber-50">{value.name}</h2>
        </div>
        <FiCompass className="text-amber-100/70" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nome" icon={<FiUser />}>
          <input
            value={value.name}
            onChange={(event) => updateInput(onChange, value, "name", event.target.value)}
            className="bazi-input"
          />
        </Field>

        <Field label="Genero" icon={<FiStar />}>
          <div className="grid grid-cols-2 gap-2">
            {(["male", "female"] as Gender[]).map((gender) => (
              <button
                key={gender}
                type="button"
                onClick={() => updateInput(onChange, value, "gender", gender)}
                className={`min-h-11 rounded-2xl border px-3 text-sm font-bold transition ${
                  value.gender === gender
                    ? "border-amber-300/50 bg-amber-200/14 text-amber-50"
                    : "border-amber-200/14 bg-white/[0.03] text-amber-100/78 hover:border-amber-200/28"
                }`}
              >
                {gender === "male" ? "Homem" : "Mulher"}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Data" icon={<FiCalendar />}>
          <input
            type="date"
            value={value.date}
            onChange={(event) => updateInput(onChange, value, "date", event.target.value)}
            className="bazi-input"
          />
        </Field>

        <Field label="Hora" icon={<FiClock />}>
          <input
            type="time"
            value={value.time}
            disabled={value.unknownTime}
            onChange={(event) => updateInput(onChange, value, "time", event.target.value)}
            className="bazi-input disabled:opacity-45"
          />
        </Field>
      </div>

      <div className="mt-4">
        <LocationAutocomplete
          value={
            value.location
              ? {
                  name: value.location,
                  city: value.location.split(",")[0] ?? value.location,
                  region: "",
                  country: "",
                  latitude: value.latitude,
                  longitude: value.longitude,
                  utcOffset: value.utcOffset,
                }
              : undefined
          }
          onSelect={(location) => {
            if (!location) {
              return;
            }

            onChange({
              ...value,
              location: location.name ?? "",
              latitude: location.latitude,
              longitude: location.longitude,
              utcOffset: location.utcOffset,
            });
          }}
        />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_10rem]">
        <div className="grid gap-2 sm:grid-cols-2">
          <Toggle
            label="Hora desconhecida"
            checked={value.unknownTime}
            onChange={(next) => updateInput(onChange, value, "unknownTime", next)}
          />
          <Toggle
            label="Hora solar real"
            checked={value.solarTime}
            onChange={(next) => updateInput(onChange, value, "solarTime", next)}
          />
          <Toggle
            label="Dia comeca 23:00"
            checked={value.dayStartsAt23}
            onChange={(next) => updateInput(onChange, value, "dayStartsAt23", next)}
          />
        </div>

        <Field label="UTC" icon={<FiSun />}>
          <input
            type="number"
            step="0.5"
            value={value.utcOffset}
            onChange={(event) =>
              updateInput(onChange, value, "utcOffset", Number(event.target.value))
            }
            className="bazi-input"
          />
        </Field>
      </div>
    </section>
  );
}

function PillarCard({ pillar }: { pillar: Pillar }) {
  const stemMeta = getStemMeta(pillar.stem);

  return (
    <article
      className={`grid min-h-[17rem] rounded-2xl border p-4 shadow-sm ${elementWash[pillar.stemElement]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.24em] text-stone-500">
            {pillar.label}
          </p>
          <p className="mt-1 text-xs font-bold text-stone-600">{pillar.tenGod}</p>
        </div>
        <span className="rounded-md border border-current/20 bg-white/70 px-2 py-1 text-[0.65rem] font-extrabold uppercase tracking-[0.18em] text-stone-600">
          {stemMeta?.polarity}
        </span>
      </div>

      <div className="my-4 text-center">
        <div className="font-serif text-6xl leading-none text-stone-950">{pillar.stem}</div>
        <div className="mt-2 text-xs font-extrabold uppercase tracking-[0.18em] text-stone-700">
          {stemMeta?.label}
        </div>
        <div className="mt-4 font-serif text-5xl leading-none text-stone-950">{pillar.branch}</div>
        <div className="mt-2 text-xs font-bold uppercase tracking-[0.18em] text-stone-600">
          {pillar.animal}
        </div>
      </div>

      <div className="mt-auto space-y-3 text-xs text-stone-700">
        <div>
          <p className="font-bold text-stone-950">Raizes</p>
          <p className="mt-1">
            {pillar.hiddenStems.length
              ? pillar.hiddenStems
                  .map(
                    (stem, index) =>
                      `${stem} ${getStemMeta(stem)?.element} | ${pillar.hiddenGods[index] ?? ""}`
                  )
                  .join(" / ")
              : "Sem raiz escondida"}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="font-bold text-stone-950">Na Yin</p>
            <p>{pillar.naYin}</p>
          </div>
          <div>
            <p className="font-bold text-stone-950">Qi</p>
            <p>{pillar.qiPhase}</p>
          </div>
        </div>
      </div>
    </article>
  );
}

function ElementBars({
  scores,
  title,
}: {
  scores: BaziChart["elementScores"];
  title: string;
}) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-sm font-black uppercase tracking-[0.2em] text-stone-950">{title}</h3>
        <FiActivity className="text-red-800" />
      </div>
      <div className="space-y-3">
        {scores.map((score) => (
          <div key={score.element}>
            <div className="mb-1 flex items-center justify-between text-xs font-bold text-stone-700">
              <span>
                {score.element} | {score.role}
              </span>
              <span>{score.percent}%</span>
            </div>
            <div className="h-2 rounded-full bg-stone-100">
              <div
                className={`h-2 rounded-full ${elementColor[score.element]}`}
                style={{ width: `${Math.max(4, score.percent)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function LuckCycles({ chart }: { chart: BaziChart }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-black uppercase tracking-[0.2em] text-stone-950">Ta Yun</h3>
        {chart.currentLuck ? (
          <span className="rounded-full bg-red-700 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-white">
            Atual {chart.currentLuck.startYear}-{chart.currentLuck.endYear}
          </span>
        ) : null}
      </div>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        {chart.luckCycles.map((cycle) => (
          <div
            key={`${cycle.startYear}-${cycle.ganZhi}`}
            className={`rounded-2xl border p-3 ${
              cycle.active ? "border-red-300 bg-red-50" : "border-stone-200 bg-stone-50"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-serif text-4xl leading-none text-stone-950">{cycle.ganZhi}</p>
                <p className="mt-1 text-xs font-bold text-stone-600">
                  {cycle.startYear}-{cycle.endYear}
                </p>
              </div>
              <span className="text-right text-xs font-bold text-stone-600">
                {getStemMeta(cycle.stem)?.element}
                <br />
                {getAnimal(cycle.branch)}
              </span>
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-[0.12em] text-red-800">
              {cycle.role}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function TechnicalBlocks({ blocks }: { blocks: DetailBlock[] }) {
  return (
    <section className="grid gap-4 xl:grid-cols-2">
      {blocks.map((block) => (
        <article
          key={block.title}
          className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <h3 className="text-sm font-black uppercase tracking-[0.18em] text-stone-950">
            {block.title}
          </h3>

          <div className="mt-4 space-y-2">
            {block.items.map((item) => (
              <div
                key={`${block.title}-${item.label}`}
                className="grid gap-1 border-b border-stone-100 pb-2 last:border-b-0 last:pb-0"
              >
                <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.18em] text-red-800">
                  {item.label}
                </p>
                <p className="text-sm text-stone-600">{item.value}</p>
              </div>
            ))}
          </div>

          {block.bullets?.length ? (
            <div className="mt-4 space-y-2 text-sm text-stone-600">
              {block.bullets.map((bullet) => (
                <p key={`${block.title}-${bullet}`}>{bullet}</p>
              ))}
            </div>
          ) : null}
        </article>
      ))}
    </section>
  );
}

export default function BaziApp() {
  const [menu, setMenu] = useState<"home" | "service">("home");
  const [activeService, setActiveService] = useState<ServiceKey>("natal");
  const [natalInput, setNatalInput] = useState(primarySeed);
  const [partnerInput, setPartnerInput] = useState(partnerSeed);
  const [periodInput, setPeriodInput] = useState(periodSeed);
  const [suite, setSuite] = useState<ChineseSuite>(() =>
    buildChineseSuite(primarySeed, partnerSeed, periodSeed)
  );

  const combinedScores = useMemo(
    () => mergeElementScores([suite.natalChart, suite.partnerChart]),
    [suite]
  );
  const activeMeta = SERVICE_META[activeService];

  const reportTitle = {
    natal: "Relatorio BaZi Natal",
    compatibility: "Relatorio de Sinastria BaZi",
    annual: "Relatorio Anual e Ta Yun",
    ziwei: "Relatorio Zi Wei Dou Shu",
    tongshu: "Relatorio Tong Shu",
  }[activeService];

  const reportDescription = {
    natal: "Leitura de Mestre do Dia, pilares, elementos e ciclos de sorte.",
    compatibility: "Compara os dois mapas por elementos, Mestres do Dia e ramos.",
    annual: "Cruza o natal com o periodo e o Ta Yun em curso.",
    ziwei: "Perfil dos palacios para destino, carreira, recursos e vinculos.",
    tongshu: "Resumo do dia para atividades, horas e cautelas.",
  }[activeService];

  const serviceForms = {
    natal: <ChineseForm title="Mapa natal" value={natalInput} onChange={setNatalInput} />,
    compatibility: (
      <>
        <ChineseForm title="Pessoa A" value={natalInput} onChange={setNatalInput} />
        <ChineseForm title="Pessoa B" value={partnerInput} onChange={setPartnerInput} />
      </>
    ),
    annual: (
      <>
        <ChineseForm title="Mapa natal" value={natalInput} onChange={setNatalInput} />
        <ChineseForm title="Periodo analisado" value={periodInput} onChange={setPeriodInput} />
      </>
    ),
    ziwei: <ChineseForm title="Perfil natal" value={natalInput} onChange={setNatalInput} />,
    tongshu: <ChineseForm title="Dia de consulta" value={periodInput} onChange={setPeriodInput} />,
  }[activeService];

  const serviceContent = {
    natal: (
      <div className="grid gap-4">
        <section className="grid gap-4 xl:grid-cols-[1fr_22rem]">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {suite.natalChart.pillars.map((pillar) => (
              <PillarCard key={pillar.key} pillar={pillar} />
            ))}
          </div>
          <div className="grid content-start gap-4">
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.22em] text-red-800">
                Mestre do Dia
              </p>
              <h2 className="mt-2 text-3xl font-black text-stone-950">
                {suite.natalChart.dayMaster.label}
              </h2>
              <p className="mt-3 text-sm text-stone-600">
                Forca {suite.natalChart.dayMaster.strength}% | {suite.natalChart.dayMaster.tone}
              </p>
              <div className="mt-4 space-y-2 text-sm text-stone-600">
                {suite.natalChart.summary.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            </section>
            <ElementBars scores={suite.natalChart.elementScores} title="Elementos" />
          </div>
        </section>
        <LuckCycles chart={suite.natalChart} />
        <TechnicalBlocks blocks={suite.blocks.natal} />
      </div>
    ),
    compatibility: (
      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <section className="grid gap-3 md:grid-cols-2">
          {[suite.natalChart, suite.partnerChart].map((chart) => (
            <article key={chart.input.name} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.24em] text-red-800">
                {chart.input.name}
              </p>
              <h3 className="mt-3 text-2xl font-black text-stone-950">{chart.dayMaster.label}</h3>
              <p className="mt-2 text-sm text-stone-600">
                {chart.pillars.find((pillar) => pillar.key === "day")?.animal} | {chart.dayMaster.tone}
              </p>
              <div className="mt-4 space-y-2 text-sm text-stone-600">
                {chart.summary.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            </article>
          ))}
        </section>
        <div className="grid gap-4">
          <ElementBars scores={combinedScores} title="Soma dos elementos" />
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-black uppercase tracking-[0.18em] text-stone-950">
              Pulso da relacao
            </h3>
            <div className="mt-4 space-y-2 text-sm text-stone-600">
              <p>
                Quando o vinculo funciona, ele distribui a energia dominante para projeto, conversa e
                direcao comum.
              </p>
              <p>
                O excesso aparece quando um dos dois tenta conduzir tudo pelo proprio elemento.
              </p>
            </div>
          </section>
        </div>
        <div className="xl:col-span-2">
          <TechnicalBlocks blocks={suite.blocks.compatibility} />
        </div>
      </div>
    ),
    annual: (
      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {suite.periodChart.pillars.map((pillar) => (
            <PillarCard key={pillar.key} pillar={pillar} />
          ))}
        </section>
        <div className="grid content-start gap-4">
          <ElementBars scores={suite.periodChart.elementScores} title="Elementos do periodo" />
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-black uppercase tracking-[0.18em] text-stone-950">
              Direcao anual
            </h3>
            <div className="mt-4 space-y-2 text-sm text-stone-600">
              {suite.periodChart.summary.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          </section>
        </div>
        <div className="xl:col-span-2">
          <TechnicalBlocks blocks={suite.blocks.annual} />
        </div>
      </div>
    ),
    ziwei: (
      <div className="grid gap-4">
        <section className="grid gap-4 lg:grid-cols-[18rem_1fr]">
          <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.22em] text-red-800">
              Eixo Zi Wei
            </p>
            <h2 className="mt-2 text-2xl font-black text-stone-950">{suite.ziWeiProfile.mingGong}</h2>
            <p className="mt-2 text-sm text-stone-600">Shen Gong em {suite.ziWeiProfile.shenGong}</p>
            <div className="mt-4 space-y-2 text-sm text-stone-600">
              {suite.ziWeiProfile.summary.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          </article>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {suite.ziWeiProfile.palaceHighlights.map((palace) => (
              <article
                key={`${palace.name}-${palace.branch}`}
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
              >
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-red-800">
                  {palace.name}
                </p>
                <h3 className="mt-2 text-lg font-black text-stone-950">{palace.branch}</h3>
                <p className="mt-3 text-sm text-stone-600">{palace.emphasis}</p>
              </article>
            ))}
          </div>
        </section>
        <TechnicalBlocks blocks={suite.blocks.ziwei} />
      </div>
    ),
    tongshu: (
      <div className="grid gap-4">
        <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.22em] text-red-800">
            Dia escolhido
          </p>
          <h2 className="mt-2 text-3xl font-black text-stone-950">{suite.tongShu.dayPillar}</h2>
          <p className="mt-2 text-sm text-stone-600">{suite.tongShu.dayMaster}</p>
          <p className="mt-4 text-sm text-stone-600">{suite.tongShu.note}</p>
        </article>
        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-black uppercase tracking-[0.18em] text-stone-950">Favorece</h3>
            <div className="mt-4 space-y-2 text-sm text-stone-600">
              {suite.tongShu.favorableActivities.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          </section>
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-black uppercase tracking-[0.18em] text-stone-950">
              Horas favoraveis
            </h3>
            <div className="mt-4 space-y-2 text-sm text-stone-600">
              {suite.tongShu.favorableHours.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          </section>
        </div>
        </div>
        <TechnicalBlocks blocks={suite.blocks.tongshu} />
      </div>
    ),
  }[activeService];

  return (
    <main className="min-h-screen px-4 py-6 text-amber-50 md:px-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center">
        <header className="flex flex-col items-center gap-3 py-6 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-full border border-amber-200/35 bg-red-100/10 text-2xl text-amber-100">
            <FiMoon />
          </div>
          <div>
            <p className="text-[0.72rem] font-bold uppercase tracking-[0.42em] text-amber-200/82">
              L{"\u00ea"}MathAstro
            </p>
            <h1 className="section-title mt-2 text-4xl font-semibold text-amber-50 sm:text-5xl">
              Astrologia Tradicional Chinesa
            </h1>
            <p className="section-copy mx-auto mt-4 max-w-2xl text-sm sm:text-base">
              BaZi, Zi Wei Dou Shu, Ta Yun e Tong Shu agora vivem em servicos separados,
              no mesmo fluxo elegante da trilha ocidental.
            </p>
          </div>
        </header>

        {menu === "home" ? (
          <Container className="mx-auto mt-8 w-[94%] sm:w-[34rem]">
            <div className="w-full px-4 pt-2 text-center sm:px-2">
              <h2 className="section-title text-[1.8rem] font-semibold text-amber-50 sm:text-[2.1rem]">
                Selecione o servico chines que deseja
              </h2>
              <p className="section-copy mt-3 text-sm">
                Cada modulo abre sua propria tela, com formulario, leitura visual e relatorio.
              </p>
            </div>

            <div className="mt-8 flex w-full flex-col gap-3 p-4 sm:p-0">
              {(Object.entries(SERVICE_META) as [ServiceKey, (typeof SERVICE_META)[ServiceKey]][]).map(
                ([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    className="default-btn"
                    onClick={() => {
                      setActiveService(key);
                      setMenu("service");
                    }}
                  >
                    <span className="inline-flex items-center justify-center gap-2">
                      {meta.icon}
                      {meta.label}
                    </span>
                  </button>
                )
              )}
            </div>
          </Container>
        ) : (
          <>
            <Container className="mx-auto mt-8 w-[94%] sm:w-[42rem]">
              <div className="w-full px-4 pt-2 text-center sm:px-2">
                <h2 className="section-title text-[1.8rem] font-semibold text-amber-50 sm:text-[2.1rem]">
                  {activeMeta.title}
                </h2>
                <p className="section-copy mt-3 text-sm">{activeMeta.description}</p>
              </div>

              <div className="mt-8 flex w-full flex-col gap-4 p-4 sm:p-0">{serviceForms}</div>

              <div className="mt-6 flex w-full flex-col gap-3 p-4 sm:p-0">
                <button
                  type="button"
                  onClick={() => setSuite(buildChineseSuite(natalInput, partnerInput, periodInput))}
                  className="default-btn"
                >
                  <span className="inline-flex items-center justify-center gap-2">
                    <FiRefreshCw />
                    {activeMeta.action}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMenu("home")}
                  className="default-btn !border-amber-200/16 !bg-white/[0.03] !text-amber-100 !shadow-none hover:!translate-y-0 hover:!brightness-100 hover:!shadow-none"
                >
                  Voltar aos servicos
                </button>
              </div>
            </Container>

            <div className="mt-8 grid w-full gap-5">{serviceContent}</div>

            <div className="mt-6 w-full">
              <GeneratedReportPanel
                title={reportTitle}
                description={reportDescription}
                report={suite.reports[activeService]}
                filename={`lemathastro-${activeService}-chinesa.txt`}
              />
            </div>
          </>
        )}
      </div>
    </main>
  );
}
