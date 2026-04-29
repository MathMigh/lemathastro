import { AspectType } from "@/interfaces/AstroChartInterfaces";
import { BirthChart, Planet, PlanetType } from "@/interfaces/BirthChartInterfaces";
import { calculateArabicLots } from "./arabicLots";
import moment from "moment-timezone";
import { resolveTimezone } from "./astrologyEngine";
import {
  AVERAGE_DAILY_SPEED,
  DETRIMENT,
  DOMICILE_RULER,
  EGYPTIAN_TERMS,
  EXALTATION,
  FACES,
  FALL,
  FIXED_STARS,
  HOUSE_SCORES,
  HOUSE_TYPE,
  JUBILEE_HOUSE,
  PRECESSION_RATE,
  SIGN_ELEMENT,
  SIGNS,
  TRIPLICITY_RULERS,
} from "./traditionalTables";
import { getHouseIndex, getSect } from "./traditionalCalculations";
import {
  CAZIMI_DISTANCE,
  COMBUST_DISTANCE,
  PLANET_NAME_TO_TYPE,
  SUNBEAMS_DISTANCE,
} from "./horaryTables";

export interface ElectionalReportOptions {
  event: string;
  objective: string;
  action: string;
  topicHouse: number;
  secondaryHouses?: number[];
  natalChart?: BirthChart;
  natalProfileName?: string;
  resolvedTheme?: ElectionalTheme;
}

export interface ElectionalTheme {
  topicHouse: number;
  secondaryHouses: number[];
  naturalSignificators: string[];
  label: string;
  rationale: string;
  preferredMode: "cardinal" | "fixo" | "mutável" | "não inferido";
  preferredModeReason: string;
  matchedKeywords: string[];
}

type Sect = "Diurno" | "Noturno";

type LotEntry = {
  label: string;
  formulaDescription: string;
  longitude: number;
};

interface Dignity {
  domicile: string;
  exaltation: string;
  triplicity: string;
  term: string;
  face: string;
  domicileOk: boolean;
  exaltationOk: boolean;
  triplicityOk: boolean;
  termOk: boolean;
  faceOk: boolean;
  detriment: boolean;
  fall: boolean;
  condition: string;
}

interface AspectRow {
  a: string;
  b: string;
  label: string;
  type: AspectType;
  orb: number;
  applying: boolean;
  bySign: boolean;
  faster: string;
  slower: string;
}

type CheckStatus = "favorável" | "neutro" | "atenção" | "impedimento" | "não calculado";

interface TechnicalCheck {
  label: string;
  status: CheckStatus;
  detail: string;
  weight: number;
}

const TRADITIONAL_TYPES: PlanetType[] = [
  "sun",
  "moon",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
];
const NODE_TYPES: PlanetType[] = ["northNode", "southNode"];
const REPORT_TYPES: PlanetType[] = [...TRADITIONAL_TYPES, ...NODE_TYPES];
const ORB = 3;
const STAR_ORB = 2;
const EPSILON = 0.000001;
const LUNAR_IMPEDIMENT_ORB = 12;
const MOON_MEAN_SPEED = 13 + 11 / 60;
const LUNAR_MONTH = 29.530588;
const FIXED_STAR_KEY_NAMES = ["Regulus", "Spica"];
const HARD_ASPECTS = new Set<AspectType>(["conjunction", "square", "opposition"]);
const HARMONIC_ASPECTS = new Set<AspectType>(["sextile", "trine"]);

const ASPECTS: { type: AspectType; label: string; angle: number }[] = [
  { type: "conjunction", label: "conjunção", angle: 0 },
  { type: "sextile", label: "sextil", angle: 60 },
  { type: "square", label: "quadratura", angle: 90 },
  { type: "trine", label: "trígono", angle: 120 },
  { type: "opposition", label: "oposição", angle: 180 },
];

const HOUSE_NAMES = [
  "Casa I",
  "Casa II",
  "Casa III",
  "Casa IV",
  "Casa V",
  "Casa VI",
  "Casa VII",
  "Casa VIII",
  "Casa IX",
  "Casa X",
  "Casa XI",
  "Casa XII",
];

const HOUSE_TOPICS = [
  "corpo, agente, início, presença",
  "recursos, bens móveis, dinheiro",
  "mensagens, deslocamentos curtos, irmãos",
  "casa, terra, família, fundamento",
  "prazer, filhos, criação, festas",
  "serviço, doença, subordinados, animais pequenos",
  "contratos, casamento, parceiro, adversário declarado",
  "dívida, morte, perda, recursos do outro",
  "viagens longas, estudos, religião, publicação",
  "carreira, ato público, autoridade, reputação",
  "amigos, aliados, patronos, esperança",
  "inimigos ocultos, confinamento, auto-sabotagem",
];

const NATURAL_NOTES: Record<string, string> = {
  Sol: "luz, autoridade, visibilidade e ato central",
  Lua: "fluxo do acontecimento, corpo comum do mapa e co-significadora geral",
  Mercúrio: "escrita, comércio, cálculo, mensagem e mediação",
  Vênus: "união, acordo, prazer, estética e concórdia",
  Marte: "corte, conflito, cirurgia, ação e esforço",
  Júpiter: "proteção, ganho, honra, lei e expansão",
  Saturno: "estrutura, duração, limite, imóvel e demora",
};

const BENEFICS = new Set(["Vênus", "Júpiter"]);
const MALEFICS = new Set(["Marte", "Saturno"]);
const CHALDEAN_ORDER = ["Saturno", "Júpiter", "Marte", "Sol", "Vênus", "Mercúrio", "Lua"];
const WEEKDAY_RULERS = ["Sol", "Lua", "Marte", "Mercúrio", "Júpiter", "Vênus", "Saturno"];
const SIGN_MODE = [
  "cardinal",
  "fixo",
  "mutável",
  "cardinal",
  "fixo",
  "mutável",
  "cardinal",
  "fixo",
  "mutável",
  "cardinal",
  "fixo",
  "mutável",
] as const;

const TOPIC_RULES: {
  house: number;
  label: string;
  keywords: string[];
  secondaryHouses: number[];
  naturalSignificators: string[];
  rationale: string;
}[] = [
  {
    house: 7,
    label: "casamento, união, parceria, contrato ou adversário declarado",
    keywords: [
      "casamento",
      "casar",
      "noivado",
      "uniao",
      "unir",
      "parceria",
      "socio",
      "contrato",
      "cliente",
      "acordo",
      "audiencia",
      "litigio",
      "processo",
    ],
    secondaryHouses: [1, 10, 11],
    naturalSignificators: ["Vênus", "Júpiter", "Mercúrio"],
    rationale: "Casa VII como casa de pactos, casamento e relação com o outro.",
  },
  {
    house: 6,
    label: "saúde, cirurgia, serviço, empregados ou animais pequenos",
    keywords: [
      "saude",
      "doenca",
      "tratamento",
      "consulta",
      "cirurgia",
      "operacao",
      "servico",
      "empregado",
      "funcionario",
      "animal pequeno",
    ],
    secondaryHouses: [1, 10, 12],
    naturalSignificators: ["Marte", "Sol", "Lua"],
    rationale: "Casa VI como casa de enfermidade, servidão e procedimentos corporais.",
  },
  {
    house: 2,
    label: "dinheiro, compra, venda, renda ou bens móveis",
    keywords: [
      "dinheiro",
      "renda",
      "pagamento",
      "comprar",
      "compra",
      "vender",
      "venda",
      "comercio",
      "loja",
      "investimento",
      "preco",
      "lucro",
      "salario",
    ],
    secondaryHouses: [7, 8, 10, 11],
    naturalSignificators: ["Mercúrio", "Júpiter", "Vênus"],
    rationale: "Casa II como casa dos bens do agente e recursos disponíveis.",
  },
  {
    house: 4,
    label: "imóvel, terra, casa, fundação ou construção",
    keywords: [
      "imovel",
      "casa",
      "mudanca",
      "terreno",
      "fundacao",
      "construcao",
      "obra",
      "moradia",
      "aluguel",
      "familia",
    ],
    secondaryHouses: [1, 7, 10],
    naturalSignificators: ["Saturno", "Lua", "Vênus"],
    rationale: "Casa IV como casa de raízes, propriedade, base e fim da coisa.",
  },
  {
    house: 5,
    label: "filhos, prazer, arte, festa, romance ou criação",
    keywords: [
      "filho",
      "crianca",
      "gravidez",
      "festa",
      "arte",
      "romance",
      "prazer",
      "criacao",
      "lancamento artistico",
    ],
    secondaryHouses: [1, 7, 11],
    naturalSignificators: ["Vênus", "Sol", "Lua"],
    rationale: "Casa V como casa de filhos, deleites e produção criativa.",
  },
  {
    house: 9,
    label: "viagem longa, estudos superiores, publicação, religião ou lei",
    keywords: [
      "viagem longa",
      "exterior",
      "internacional",
      "faculdade",
      "curso",
      "estudo",
      "publicar",
      "publicacao",
      "livro",
      "religiao",
      "juridico",
      "lei",
    ],
    secondaryHouses: [3, 10, 11],
    naturalSignificators: ["Júpiter", "Mercúrio", "Sol"],
    rationale: "Casa IX como casa de viagens longas, saber superior, publicação e lei.",
  },
  {
    house: 3,
    label: "mensagem, escrita, documento, deslocamento curto ou irmãos",
    keywords: [
      "mensagem",
      "email",
      "e-mail",
      "documento",
      "assinatura",
      "escrita",
      "texto",
      "comunicacao",
      "deslocamento curto",
      "irmao",
      "irma",
    ],
    secondaryHouses: [7, 9, 10],
    naturalSignificators: ["Mercúrio", "Lua"],
    rationale: "Casa III como casa de mensagens, documentos e movimentos curtos.",
  },
  {
    house: 10,
    label: "carreira, cargo, autoridade, visibilidade ou ato público",
    keywords: [
      "carreira",
      "cargo",
      "emprego",
      "trabalho",
      "profissao",
      "autoridade",
      "reputacao",
      "publico",
      "empresa",
      "negocio",
      "lancamento",
      "inauguracao",
    ],
    secondaryHouses: [1, 2, 7, 11],
    naturalSignificators: ["Sol", "Júpiter", "Mercúrio"],
    rationale: "Casa X como casa do ato público, profissão, autoridade e reputação.",
  },
  {
    house: 11,
    label: "amigos, aliados, comunidade, patronos ou esperança",
    keywords: ["amigo", "aliado", "grupo", "comunidade", "rede", "patrono", "apoio", "associacao"],
    secondaryHouses: [1, 7, 10],
    naturalSignificators: ["Júpiter", "Vênus"],
    rationale: "Casa XI como casa de aliados, ajuda e sustentação social.",
  },
  {
    house: 12,
    label: "retiro, segredo, isolamento, inimigos ocultos ou confinamento",
    keywords: ["retiro", "segredo", "oculto", "isolamento", "hospital", "prisao", "inimigo oculto"],
    secondaryHouses: [1, 6, 10],
    naturalSignificators: ["Saturno", "Marte", "Lua"],
    rationale: "Casa XII como casa de ocultamento, isolamento e impedimentos velados.",
  },
  {
    house: 8,
    label: "dívida, herança, perda, morte ou recursos de outra pessoa",
    keywords: ["divida", "heranca", "morte", "perda", "seguro", "imposto", "recurso do outro"],
    secondaryHouses: [2, 7, 10],
    naturalSignificators: ["Saturno", "Marte", "Júpiter"],
    rationale: "Casa VIII como casa de perdas, débitos e bens alheios.",
  },
];

function norm(value: number): number {
  return ((value % 360) + 360) % 360;
}

function signIdx(longitude: number): number {
  return Math.floor(norm(longitude) / 30) % 12;
}

function degInSign(longitude: number): number {
  return norm(longitude) % 30;
}

function distance(a: number, b: number): number {
  const diff = Math.abs(norm(a) - norm(b));
  return diff > 180 ? 360 - diff : diff;
}

function n(value: number | undefined, digits = 2): string {
  if (!Number.isFinite(value ?? Number.NaN)) return "não calculado";
  return (value ?? 0).toFixed(digits).replace(".", ",");
}

function signed(value: number | undefined, digits = 2): string {
  if (!Number.isFinite(value ?? Number.NaN)) return "não calculado";
  const safe = value ?? 0;
  return `${safe >= 0 ? "+" : "-"}${n(Math.abs(safe), digits)}`;
}

function yn(value: boolean): string {
  return value ? "sim" : "não";
}

function lon(longitude: number): string {
  let degree = Math.floor(degInSign(longitude));
  let minute = Math.round((degInSign(longitude) - degree) * 60);
  let index = signIdx(longitude);

  if (minute === 60) {
    degree += 1;
    minute = 0;
  }
  if (degree === 30) {
    degree = 0;
    index = (index + 1) % 12;
  }

  return `${SIGNS[index]} ${degree}°${minute.toString().padStart(2, "0")}'`;
}

function orb(value: number): string {
  let degree = Math.floor(Math.abs(value));
  let minute = Math.round((Math.abs(value) - degree) * 60);
  if (minute === 60) {
    degree += 1;
    minute = 0;
  }
  return `${degree}°${minute.toString().padStart(2, "0")}'`;
}

function houseName(house: number): string {
  return HOUSE_NAMES[house - 1] ?? `Casa ${house}`;
}

function houseTopic(house: number): string {
  return HOUSE_TOPICS[house - 1] ?? "tema não cadastrado";
}

function clampHouse(value: number | undefined, fallback = 10): number {
  if (!Number.isFinite(value ?? Number.NaN)) return fallback;
  return Math.min(12, Math.max(1, Math.round(value ?? fallback)));
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function inferPreferredMode(text: string): Pick<
  ElectionalTheme,
  "preferredMode" | "preferredModeReason"
> {
  const fixed = [
    "duradouro",
    "durar",
    "estavel",
    "permanente",
    "fundar",
    "fundacao",
    "casamento",
    "imovel",
    "construcao",
  ];
  const cardinal = [
    "rapido",
    "imediato",
    "iniciar",
    "comecar",
    "lancar",
    "abrir",
    "vender",
    "anunciar",
    "urgente",
  ];
  const mutable = [
    "negociar",
    "ajustar",
    "flexivel",
    "estudo",
    "viagem",
    "mensagem",
    "documento",
    "mudanca",
  ];

  if (fixed.some((keyword) => text.includes(keyword))) {
    return {
      preferredMode: "fixo",
      preferredModeReason: "objetivo textual indica duração, estabilidade ou permanência",
    };
  }

  if (cardinal.some((keyword) => text.includes(keyword))) {
    return {
      preferredMode: "cardinal",
      preferredModeReason: "objetivo textual indica início rápido, abertura ou execução imediata",
    };
  }

  if (mutable.some((keyword) => text.includes(keyword))) {
    return {
      preferredMode: "mutável",
      preferredModeReason: "objetivo textual indica adaptação, movimento, negociação ou estudo",
    };
  }

  return {
    preferredMode: "não inferido",
    preferredModeReason: "sem marcador textual suficiente para qualidade do signo",
  };
}

export function inferElectionalTheme(options: {
  event: string;
  objective: string;
  action: string;
  topicHouse?: number;
  secondaryHouses?: number[];
}): ElectionalTheme {
  const text = normalizeSearchText(
    [options.event, options.objective, options.action].join(" ")
  );
  const mode = inferPreferredMode(text);
  const rule = TOPIC_RULES.find((entry) =>
    entry.keywords.some((keyword) => text.includes(keyword))
  );
  const fallbackHouse = clampHouse(options.topicHouse, 10);
  const matchedKeywords = rule?.keywords.filter((keyword) => text.includes(keyword)) ?? [];
  const topicHouse = rule?.house ?? fallbackHouse;
  const secondaryHouses = Array.from(
    new Set([...(rule?.secondaryHouses ?? []), ...(options.secondaryHouses ?? [])])
  )
    .map((house) => clampHouse(house, 0))
    .filter((house) => house >= 1 && house <= 12 && house !== topicHouse);

  return {
    topicHouse,
    secondaryHouses,
    naturalSignificators: rule?.naturalSignificators ?? ["Sol", "Lua", "Mercúrio", "Vênus", "Marte", "Júpiter", "Saturno"],
    label: rule?.label ?? houseTopic(topicHouse),
    rationale:
      rule?.rationale ??
      "Casa recebida como padrão técnico quando o texto não determina tema mais específico.",
    preferredMode: mode.preferredMode,
    preferredModeReason: mode.preferredModeReason,
    matchedKeywords,
  };
}

function getPlanet(chart: BirthChart, type: PlanetType): Planet | undefined {
  return chart.planets.find((item) => item.type === type);
}

function getPlanetByName(chart: BirthChart, name: string): Planet | undefined {
  const type = PLANET_NAME_TO_TYPE[name] as PlanetType | undefined;
  return type ? getPlanet(chart, type) : chart.planets.find((item) => item.name === name);
}

function getPlanets(chart: BirthChart, types = TRADITIONAL_TYPES): Planet[] {
  return types.flatMap((type) => {
    const item = getPlanet(chart, type);
    return item ? [item] : [];
  });
}

function rulerOf(longitude: number): string {
  return DOMICILE_RULER[signIdx(longitude)];
}

function houseOf(chart: BirthChart, longitude: number): number {
  const rawHouse = getHouseIndex(norm(longitude), chart.housesData.house);
  const nextHouse = rawHouse === 12 ? 1 : rawHouse + 1;
  const nextCusp = norm(chart.housesData.house[nextHouse - 1]);
  const toNext = (nextCusp - norm(longitude) + 360) % 360;
  return toNext <= 5 && signIdx(longitude) === signIdx(nextCusp)
    ? nextHouse
    : rawHouse;
}

function dignity(longitude: number, planetName: string, sect: Sect): Dignity {
  const index = signIdx(longitude);
  const element = SIGN_ELEMENT[index];
  const triplicity = TRIPLICITY_RULERS[element];
  const domicile = rulerOf(longitude);
  const exaltation =
    Object.entries(EXALTATION).find(([, sign]) => sign === index)?.[0] ?? "nenhuma";
  const triplicityRuler = sect === "Diurno" ? triplicity.day : triplicity.night;
  const term =
    EGYPTIAN_TERMS[index].find((entry) => degInSign(longitude) < entry.endDeg)
      ?.ruler ?? "não calculado";
  const face = FACES[index][Math.min(2, Math.floor(degInSign(longitude) / 10))];
  const domicileOk = domicile === planetName;
  const exaltationOk = exaltation === planetName;
  const triplicityOk = triplicityRuler === planetName;
  const termOk = term === planetName;
  const faceOk = face === planetName;
  const detriment = DETRIMENT[planetName]?.includes(index) ?? false;
  const fall = FALL[planetName] === index;
  let condition = "peregrino";

  if (detriment && fall) condition = "em detrimento e em queda";
  else if (detriment) condition = "em detrimento";
  else if (fall) condition = "em queda";
  else if (domicileOk || exaltationOk || triplicityOk || termOk || faceOk) {
    condition = "dignificado";
  }

  return {
    domicile,
    exaltation,
    triplicity: triplicityRuler,
    term,
    face,
    domicileOk,
    exaltationOk,
    triplicityOk,
    termOk,
    faceOk,
    detriment,
    fall,
    condition,
  };
}

function essentialScore(d: Dignity): number {
  let score = 0;
  if (d.domicileOk) score += 5;
  if (d.exaltationOk) score += 4;
  if (d.triplicityOk) score += 3;
  if (d.termOk) score += 2;
  if (d.faceOk) score += 1;
  if (d.detriment) score -= 5;
  if (d.fall) score -= 4;
  return score;
}

function isBenefic(item: Planet): boolean {
  return BENEFICS.has(item.name);
}

function isMalefic(item: Planet): boolean {
  return MALEFICS.has(item.name);
}

function motion(item: Planet): string {
  const average = AVERAGE_DAILY_SPEED[item.name] ?? 0;
  if (average > 0 && Math.abs(item.longitudeSpeed) <= average * 0.15) {
    return "estacionário";
  }
  return item.isRetrograde ? "retrógrado" : "direto";
}

function speed(item: Planet): string {
  const average = AVERAGE_DAILY_SPEED[item.name] ?? 0;
  const current = Math.abs(item.longitudeSpeed);
  if (!average) return "sem referência tradicional";
  if (current <= average * 0.15) return "estacionário";
  if (current >= average * 1.15) return "rápido";
  if (current <= average * 0.85) return "lento";
  return "médio";
}

function sunCondition(item: Planet, sun?: Planet): string {
  if (!sun || item.type === "sun") return "livre";
  const sameSign = signIdx(item.longitudeRaw) === signIdx(sun.longitudeRaw);
  const solarDistance = distance(item.longitudeRaw, sun.longitudeRaw);
  if (sameSign && solarDistance <= CAZIMI_DISTANCE) return "cazimi";
  if (sameSign && solarDistance <= COMBUST_DISTANCE) return "combusto";
  if (solarDistance <= SUNBEAMS_DISTANCE) return "sob os raios";
  return "livre";
}

function visibility(item: Planet, sun?: Planet): string {
  const state = sunCondition(item, sun);
  if (item.type === "sun") return "visível por definição solar";
  if (state === "livre") return "potencialmente visível";
  if (state === "cazimi") return "cazimi";
  return "invisível/oculto pelo Sol";
}

function solarPhase(item: Planet, sun?: Planet): string {
  if (!sun || item.type === "sun") return "referência solar";
  const behindSun = norm(sun.longitudeRaw - item.longitudeRaw);
  return behindSun > 0 && behindSun < 180
    ? "oriental / matutino"
    : "ocidental / vespertino";
}

function sectStatus(item: Planet, sect: Sect): string {
  if (item.type === "mercury") return "misto/mercúrico";
  const dayPlanets = new Set<PlanetType>(["sun", "jupiter", "saturn"]);
  const nightPlanets = new Set<PlanetType>(["moon", "venus", "mars"]);
  const ok = sect === "Diurno" ? dayPlanets.has(item.type) : nightPlanets.has(item.type);
  return ok ? "em secto" : "fora de secto";
}

function angularConjunctions(chart: BirthChart, item: Planet, maxOrb = ORB): string {
  const angles = [
    { name: "ASC", longitude: chart.housesData.ascendant },
    { name: "DSC", longitude: chart.housesData.house[6] },
    { name: "MC", longitude: chart.housesData.mc },
    { name: "IC", longitude: chart.housesData.house[3] },
  ];

  return (
    angles
      .flatMap((point) => {
        const pointOrb = distance(point.longitude, item.longitudeRaw);
        return pointOrb <= maxOrb ? [`${point.name} (${orb(pointOrb)})`] : [];
      })
      .join("; ") || "não"
  );
}

function accidentalScore(chart: BirthChart, item: Planet, sect: Sect): number {
  const h = houseOf(chart, item.longitudeRaw);
  const solarState = sunCondition(item, getPlanet(chart, "sun"));
  let score = HOUSE_SCORES[h - 1] ?? 0;

  if (item.isRetrograde) score -= 5;
  if (speed(item) === "rápido") score += 2;
  if (speed(item) === "lento") score -= 2;
  if (solarState === "cazimi") score += 5;
  if (solarState === "combusto") score -= 5;
  if (solarState === "sob os raios") score -= 4;
  if (JUBILEE_HOUSE[item.name] === h) score += 2;
  if (sectStatus(item, sect) === "em secto") score += 2;
  if (sectStatus(item, sect) === "fora de secto") score -= 2;
  if (angularConjunctions(chart, item) !== "não") score += 3;

  return score;
}

function strengthSummary(chart: BirthChart, item: Planet | undefined, sect: Sect): string {
  if (!item) return "planeta não encontrado";
  const d = dignity(item.longitudeRaw, item.name, sect);
  return [
    `${item.name} em ${lon(item.longitudeRaw)}`,
    `casa ${houseOf(chart, item.longitudeRaw)}`,
    `essencial ${d.condition} (${essentialScore(d)})`,
    `acidental ${accidentalScore(chart, item, sect)}`,
    motion(item),
    speed(item),
    sunCondition(item, getPlanet(chart, "sun")),
  ].join("; ");
}

function isViaCombusta(longitude: number): boolean {
  const value = norm(longitude);
  return value >= 195 && value <= 225;
}

function isAngularHouse(house: number): boolean {
  return HOUSE_TYPE[house - 1]?.includes("Angular") ?? false;
}

function isCadentHouse(house: number): boolean {
  return HOUSE_TYPE[house - 1]?.includes("Cadente") ?? false;
}

function signMode(longitude: number): string {
  return SIGN_MODE[signIdx(longitude)] ?? "não calculado";
}

function check(
  label: string,
  status: CheckStatus,
  detail: string,
  weight = 0
): TechnicalCheck {
  return { label, status, detail, weight };
}

function formatWeight(value: number): string {
  if (value === 0) return "0";
  return `${value > 0 ? "+" : ""}${value}`;
}

function formatChecks(checks: TechnicalCheck[]): string {
  return checks
    .map(
      (item) =>
        `${item.label}: ${item.status}; ${item.detail}; peso ${formatWeight(item.weight)}`
    )
    .join("\n");
}

function checksScore(checks: TechnicalCheck[]): number {
  return checks.reduce((sum, item) => sum + item.weight, 0);
}

function planetsInHouse(chart: BirthChart, house: number, types = REPORT_TYPES): Planet[] {
  return getPlanets(chart, types).filter(
    (item) => houseOf(chart, item.longitudeRaw) === house
  );
}

function aspectNature(row: AspectRow | undefined): string {
  if (!row) return "sem aspecto por orbe";
  if (HARMONIC_ASPECTS.has(row.type)) return "harmônico";
  if (HARD_ASPECTS.has(row.type)) return "duro";
  return "misto";
}

function timedAspectText(entry: TimedAspect | undefined): string {
  if (!entry) return "não detectado";
  return `${entry.label} com ${entry.planet.name}; em ${n(entry.days, 2)} dias; perfeição por signo: ${yn(
    entry.bySign
  )}; alvo retrógrado: ${yn(entry.planet.isRetrograde)}`;
}

function pointConjunctions(
  chart: BirthChart,
  points: { name: string; longitude: number }[],
  predicate: (item: Planet) => boolean,
  maxOrb = ORB
): string {
  const hits = getPlanets(chart).flatMap((item) => {
    if (!predicate(item)) return [];
    return points.flatMap((point) => {
      const pointOrb = distance(item.longitudeRaw, point.longitude);
      return pointOrb <= maxOrb
        ? [`${item.name} com ${point.name} (${orb(pointOrb)})`]
        : [];
    });
  });
  return hits.join("; ") || "nenhum";
}

function conditionLine(chart: BirthChart, item: Planet, sect: Sect): string {
  const itemHouse = houseOf(chart, item.longitudeRaw);
  return [
    `${item.name} em ${lon(item.longitudeRaw)}`,
    `Casa ${itemHouse}`,
    `essencial: ${dignity(item.longitudeRaw, item.name, sect).condition}`,
    `acidental: ${HOUSE_TYPE[itemHouse - 1] ?? "não classificada"}`,
    motion(item),
  ].join("; ");
}

function aspectBySign(a: number, b: number): AspectType | undefined {
  const signs = (signIdx(b) - signIdx(a) + 12) % 12;
  if (signs === 0) return "conjunction";
  if (signs === 2 || signs === 10) return "sextile";
  if (signs === 3 || signs === 9) return "square";
  if (signs === 4 || signs === 8) return "trine";
  if (signs === 6) return "opposition";
  return undefined;
}

function aspectOrb(a: number, b: number, angle: number): number {
  return Math.abs(distance(a, b) - angle);
}

function isApplying(a: Planet, b: Planet, angle: number): boolean {
  const current = aspectOrb(a.longitudeRaw, b.longitudeRaw, angle);
  const future = aspectOrb(
    a.longitudeRaw + a.longitudeSpeed * 0.25,
    b.longitudeRaw + b.longitudeSpeed * 0.25,
    angle
  );
  return future < current;
}

function resolveAspect(
  a: { name: string; longitude: number; speed: number },
  b: { name: string; longitude: number; speed: number },
  maxOrb = ORB
): AspectRow | undefined {
  const candidates = ASPECTS.map((aspect) => ({
    ...aspect,
    orb: aspectOrb(a.longitude, b.longitude, aspect.angle),
  })).filter((aspect) => aspect.orb <= maxOrb);
  candidates.sort((first, second) => first.orb - second.orb);
  const match = candidates[0];
  if (!match) return undefined;

  const aPlanet = {
    name: a.name,
    longitudeRaw: a.longitude,
    longitudeSpeed: a.speed,
  } as Planet;
  const bPlanet = {
    name: b.name,
    longitudeRaw: b.longitude,
    longitudeSpeed: b.speed,
  } as Planet;
  const aFaster = Math.abs(a.speed) >= Math.abs(b.speed);

  return {
    a: a.name,
    b: b.name,
    label: match.label,
    type: match.type,
    orb: match.orb,
    applying: isApplying(aPlanet, bPlanet, match.angle),
    bySign: aspectBySign(a.longitude, b.longitude) === match.type,
    faster: aFaster ? a.name : b.name,
    slower: aFaster ? b.name : a.name,
  };
}

function aspectRows(chart: BirthChart): AspectRow[] {
  const items = getPlanets(chart, REPORT_TYPES);
  const rows: AspectRow[] = [];

  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const a = items[i];
      const b = items[j];
      const row = resolveAspect(
        { name: a.name, longitude: a.longitudeRaw, speed: a.longitudeSpeed },
        { name: b.name, longitude: b.longitudeRaw, speed: b.longitudeSpeed },
        NODE_TYPES.includes(a.type) || NODE_TYPES.includes(b.type) ? 3 : ORB
      );
      if (row) rows.push(row);
    }
  }

  return rows.sort((a, b) => a.orb - b.orb);
}

function aspectsToPoint(chart: BirthChart, pointName: string, longitude: number): AspectRow[] {
  return getPlanets(chart)
    .map((item) =>
      resolveAspect(
        { name: item.name, longitude: item.longitudeRaw, speed: item.longitudeSpeed },
        { name: pointName, longitude, speed: 0 }
      )
    )
    .filter((row): row is AspectRow => Boolean(row));
}

function aspectsToPlanet(chart: BirthChart, target: Planet): AspectRow[] {
  return getPlanets(chart)
    .filter((item) => item.type !== target.type)
    .map((item) =>
      resolveAspect(
        { name: item.name, longitude: item.longitudeRaw, speed: item.longitudeSpeed },
        { name: target.name, longitude: target.longitudeRaw, speed: target.longitudeSpeed }
      )
    )
    .filter((row): row is AspectRow => Boolean(row));
}

function formatAspectList(rows: AspectRow[]): string {
  if (rows.length === 0) return "nenhum";
  return rows
    .map((row) => `${row.a} ${row.label} ${row.b} (${orb(row.orb)}, ${row.applying ? "aplicativo" : "separativo"})`)
    .join("; ");
}

function formatAspectTable(chart: BirthChart, rows: AspectRow[], sect: Sect): string {
  if (rows.length === 0) return "nenhum aspecto por orbe tradicional";
  return rows
    .map(
      (row) =>
        `${row.a} | ${row.b} | ${row.label} | ${
          row.applying ? "aplicativo" : "separativo"
        } | orbe ${orb(row.orb)} | perfeição por grau: sim | perfeição por signo: ${yn(
          row.bySign
        )} | ${row.orb <= 1 ? "partil" : "plático"} | impedimento presente? ${aspectRowImpediments(
          chart,
          row,
          sect
        )} | planeta mais rápido: ${
          row.faster
        } | planeta mais lento: ${row.slower}`
    )
    .join("\n");
}

function receptionsFor(receiver: string, guestLongitude: number, sect: Sect): string[] {
  const d = dignity(guestLongitude, receiver, sect);
  const result: string[] = [];
  if (d.domicileOk) result.push("domicílio");
  if (d.exaltationOk) result.push("exaltação");
  if (d.triplicityOk) result.push("triplicidade");
  if (d.termOk) result.push("termo");
  if (d.faceOk) result.push("face");
  if (d.detriment) result.push("detrimento");
  if (d.fall) result.push("queda");
  return result;
}

function receptionText(receiver: Planet, guest: Planet, sect: Sect): string {
  return receptionsFor(receiver.name, guest.longitudeRaw, sect).join(", ") || "não";
}

function pairReception(a: Planet, b: Planet, sect: Sect): string {
  const ab = receptionText(a, b, sect);
  const ba = receptionText(b, a, sect);
  return `${a.name} recebe ${b.name}? ${ab}; ${b.name} recebe ${a.name}? ${ba}; recepção mútua? ${yn(
    ab !== "não" && ba !== "não"
  )}; recepção unilateral? ${yn((ab !== "não") !== (ba !== "não"))}`;
}

function antiscion(longitude: number): number {
  return norm(540 - norm(longitude));
}

function contraAntiscion(longitude: number): number {
  return norm(antiscion(longitude) + 180);
}

function fixedStars(chart: BirthChart, pointName: string, longitude: number): string[] {
  const decimalYear =
    chart.birthDate.year + ((chart.birthDate.month - 1) * 30 + chart.birthDate.day) / 365;
  return FIXED_STARS.flatMap((star) => {
    const starLongitude = norm(star.lon + (decimalYear - 2000) * PRECESSION_RATE);
    const starOrb = distance(longitude, starLongitude);
    if (starOrb > STAR_ORB) return [];
    return [
      `${pointName}: ${star.name}; distância ${orb(starOrb)}; natureza ${
        star.nature ?? "não informada"
      }; posição ${lon(starLongitude)}`,
    ];
  });
}

function nodes(chart: BirthChart, longitude: number): string[] {
  return getPlanets(chart, NODE_TYPES).flatMap((item) => {
    const nodeOrb = distance(item.longitudeRaw, longitude);
    return nodeOrb <= ORB ? [`${item.name} (${orb(nodeOrb)})`] : [];
  });
}

function antiscionHits(chart: BirthChart, longitude: number): string[] {
  const points = [
    ...getPlanets(chart, REPORT_TYPES).map((item) => ({ name: item.name, longitude: item.longitudeRaw })),
    ...chart.housesData.house.map((cusp, index) => ({ name: houseName(index + 1), longitude: cusp })),
  ];

  return points.flatMap((point) => {
    const hits: string[] = [];
    const anti = distance(antiscion(point.longitude), longitude);
    const contra = distance(contraAntiscion(point.longitude), longitude);
    if (anti <= ORB) hits.push(`antíscia de ${point.name} (${orb(anti)})`);
    if (contra <= ORB) hits.push(`contra-antíscia de ${point.name} (${orb(contra)})`);
    return hits;
  });
}

function phase(chart: BirthChart): {
  phase: string;
  age: number;
  light: string;
  illumination: number;
} {
  const sun = getPlanet(chart, "sun");
  const moon = getPlanet(chart, "moon");
  if (!sun || !moon) {
    return { phase: "não calculada", age: 0, light: "não calculada", illumination: 0 };
  }
  const elongation = norm(moon.longitudeRaw - sun.longitudeRaw);
  const age = (elongation / 360) * 29.530588;
  const illumination = ((1 - Math.cos((elongation * Math.PI) / 180)) / 2) * 100;
  let label = "Lua Nova";
  if (elongation >= 45 && elongation < 90) label = "Crescente";
  else if (elongation >= 90 && elongation < 135) label = "Quarto Crescente";
  else if (elongation >= 135 && elongation < 180) label = "Gibosa Crescente";
  else if (elongation >= 180 && elongation < 225) label = "Lua Cheia";
  else if (elongation >= 225 && elongation < 270) label = "Gibosa Minguante";
  else if (elongation >= 270 && elongation < 315) label = "Quarto Minguante";
  else if (elongation >= 315) label = "Balsâmica";
  return {
    phase: label,
    age,
    light: elongation < 180 ? "crescente" : "minguante",
    illumination,
  };
}

function timeToLeaveSign(item: Planet): number {
  if (Math.abs(item.longitudeSpeed) <= EPSILON) return Number.POSITIVE_INFINITY;
  return item.longitudeSpeed > 0
    ? (30 - degInSign(item.longitudeRaw)) / item.longitudeSpeed
    : degInSign(item.longitudeRaw) / Math.abs(item.longitudeSpeed);
}

function solveTime(currentDiff: number, relativeSpeed: number, target: number): number {
  if (Math.abs(relativeSpeed) <= EPSILON) return Number.POSITIVE_INFINITY;
  if (relativeSpeed > 0) {
    const arc = norm(target - currentDiff);
    return arc <= EPSILON ? Number.POSITIVE_INFINITY : arc / relativeSpeed;
  }
  const arc = norm(currentDiff - target);
  return arc <= EPSILON ? Number.POSITIVE_INFINITY : arc / Math.abs(relativeSpeed);
}

interface TimedAspect {
  planet: Planet;
  label: string;
  type: AspectType;
  days: number;
  bySign: boolean;
}

function timedAspects(
  subject: Planet,
  others: Planet[],
  direction: "next" | "last",
  maxDays = 30,
  beforeSignChange = false
): TimedAspect[] {
  const limit = beforeSignChange ? Math.min(maxDays, timeToLeaveSign(subject)) : maxDays;
  const matches: TimedAspect[] = [];

  others
    .filter((item) => item.type !== subject.type)
    .forEach((item) => {
      const currentDiff = norm(item.longitudeRaw - subject.longitudeRaw);
      const relativeSpeed =
        direction === "next"
          ? item.longitudeSpeed - subject.longitudeSpeed
          : subject.longitudeSpeed - item.longitudeSpeed;
      ASPECTS.forEach((aspect) => {
        const days = solveTime(currentDiff, relativeSpeed, aspect.angle);
        if (!Number.isFinite(days) || days <= EPSILON || days > limit) return;
        matches.push({
          planet: item,
          label: aspect.label,
          type: aspect.type,
          days,
          bySign: aspectBySign(subject.longitudeRaw, item.longitudeRaw) === aspect.type,
        });
      });
    });

  return matches.sort((a, b) => a.days - b.days);
}

function adjacentAspect(
  subject: Planet,
  others: Planet[],
  direction: "next" | "last",
  maxDays = 30,
  beforeSignChange = false
): string {
  const match = timedAspects(subject, others, direction, maxDays, beforeSignChange)[0];
  if (!match) return "não detectado";
  return `${match.label} com ${match.planet.name}; em ${n(
    match.days,
    2
  )} dias; deslocamento ${n(
    Math.abs(subject.longitudeSpeed) * match.days,
    2
  )}°; perfeição por signo: ${yn(match.bySign)}; perfeição por grau: sim`;
}

function nextAspectSequence(subject: Planet, others: Planet[]): string {
  const entries = timedAspects(subject, others, "next")
    .slice(0, 5)
    .map((entry) => `${entry.label} com ${entry.planet.name} em ${n(entry.days, 2)} dias`);
  return entries.join(" | ") || "não detectada";
}

function timedAspectBetween(
  subject: Planet,
  target: Planet,
  direction: "next" | "last",
  maxDays = 30,
  beforeSignChange = false
): TimedAspect | undefined {
  return timedAspects(subject, [target], direction, maxDays, beforeSignChange)[0];
}

function signChangeBeforePerfection(subject: Planet, aspect: TimedAspect | undefined): string {
  if (!aspect) return "sem perfeição detectada";
  const subjectLeaves = timeToLeaveSign(subject);
  const targetLeaves = timeToLeaveSign(aspect.planet);
  const events: string[] = [];
  if (subjectLeaves < aspect.days) {
    events.push(`${subject.name} muda de signo em ${n(subjectLeaves, 2)} dias`);
  }
  if (targetLeaves < aspect.days) {
    events.push(`${aspect.planet.name} muda de signo em ${n(targetLeaves, 2)} dias`);
  }
  return events.join("; ") || "não";
}

function besiegementText(chart: BirthChart, item: Planet): string {
  const forward = getPlanets(chart)
    .filter((planet) => planet.type !== item.type)
    .sort((a, b) => norm(a.longitudeRaw - item.longitudeRaw) - norm(b.longitudeRaw - item.longitudeRaw))[0];
  const backward = getPlanets(chart)
    .filter((planet) => planet.type !== item.type)
    .sort((a, b) => norm(item.longitudeRaw - a.longitudeRaw) - norm(item.longitudeRaw - b.longitudeRaw))[0];

  if (forward && backward && isMalefic(forward) && isMalefic(backward)) {
    return `sim; entre ${backward.name} e ${forward.name} por posição zodiacal`;
  }

  return "não";
}

function translationOfLightText(subject: Planet, others: Planet[]): string {
  const last = timedAspects(subject, others, "last", 30)[0];
  const next = timedAspects(subject, others, "next", 30)[0];
  if (!last || !next) return "não";
  return `possível; ${subject.name} separa-se de ${last.planet.name} por ${last.label} e aplica-se a ${next.planet.name} por ${next.label}`;
}

function collectionOfLightText(subject: Planet, others: Planet[]): string {
  const applicants = others
    .filter((item) => item.type !== subject.type && Math.abs(item.longitudeSpeed) > Math.abs(subject.longitudeSpeed))
    .flatMap((item) => {
      const next = timedAspectBetween(item, subject, "next", 30);
      return next ? [`${item.name} aplica ${next.label} em ${n(next.days, 2)} dias`] : [];
    })
    .slice(0, 3);

  return applicants.length >= 2
    ? `possível; ${subject.name} recolhe aplicações de ${applicants.join("; ")}`
    : "não";
}

function prohibitionText(subject: Planet, others: Planet[]): string {
  const next = timedAspects(subject, others, "next", 30)[0];
  if (!next) return "não";
  const blockers = others
    .filter((item) => item.type !== subject.type && item.type !== next.planet.type)
    .flatMap((item) => {
      const blockerAspect = timedAspectBetween(item, next.planet, "next", next.days);
      return blockerAspect
        ? [`${item.name} alcança ${next.planet.name} por ${blockerAspect.label} em ${n(blockerAspect.days, 2)} dias antes de ${subject.name}`]
        : [];
    });
  return blockers[0] ? `possível; ${blockers[0]}` : "não";
}

function frustrationText(subject: Planet, others: Planet[]): string {
  const next = timedAspects(subject, others, "next", 30)[0];
  if (!next) return "não";
  const targetNext = timedAspects(
    next.planet,
    others.filter((item) => item.type !== subject.type),
    "next",
    next.days
  )[0];
  return targetNext
    ? `possível; ${next.planet.name} perfecciona ${targetNext.label} com ${targetNext.planet.name} em ${n(
        targetNext.days,
        2
      )} dias antes da aplicação de ${subject.name}`
    : "não";
}

function abscissionText(subject: Planet, others: Planet[]): string {
  const next = timedAspects(subject, others, "next", 30)[0];
  const signChange = signChangeBeforePerfection(subject, next);
  return signChange === "não" || signChange === "sem perfeição detectada"
    ? "não"
    : `possível; ${signChange}`;
}

function impedimentText(chart: BirthChart, item: Planet, sect: Sect): string {
  const sun = getPlanet(chart, "sun");
  const issues: string[] = [];
  const solar = sunCondition(item, sun);
  const h = houseOf(chart, item.longitudeRaw);
  if (solar === "combusto" || solar === "sob os raios") issues.push(solar);
  if (item.isRetrograde) issues.push("retrógrado");
  if (speed(item) === "lento" || speed(item) === "estacionário") issues.push(speed(item));
  if (isCadentHouse(h)) issues.push(`cadente na Casa ${h}`);
  const hardMalefics = getPlanets(chart)
    .filter(isMalefic)
    .filter((other) => other.type !== item.type)
    .map((other) =>
      resolveAspect(
        { name: item.name, longitude: item.longitudeRaw, speed: item.longitudeSpeed },
        { name: other.name, longitude: other.longitudeRaw, speed: other.longitudeSpeed },
        LUNAR_IMPEDIMENT_ORB
      )
    )
    .filter((row): row is AspectRow => Boolean(row))
    .filter((row) => HARD_ASPECTS.has(row.type));
  if (hardMalefics.length > 0) {
    issues.push(
      hardMalefics
        .map((row) => `${row.label} ${row.applying ? "aplicativa" : "separativa"} com ${row.b}`)
        .join("; ")
    );
  }
  const d = dignity(item.longitudeRaw, item.name, sect);
  if (d.detriment) issues.push("detrimento");
  if (d.fall) issues.push("queda");
  return issues.join("; ") || "não";
}

function mechanicsText(chart: BirthChart, item: Planet, sect: Sect): string {
  const others = getPlanets(chart).filter((planet) => planet.type !== item.type);
  return [
    `sitiado? ${besiegementText(chart, item)}`,
    `besiegement? ${besiegementText(chart, item)}`,
    `impedido? ${impedimentText(chart, item, sect)}`,
    `frustrado? ${frustrationText(item, others)}`,
    `recoleção? ${collectionOfLightText(item, others)}`,
    `transferência de luz? ${translationOfLightText(item, others)}`,
    `proibição? ${prohibitionText(item, others)}`,
    `abscisão? ${abscissionText(item, others)}`,
  ].join("; ");
}

function aspectRowImpediments(chart: BirthChart, row: AspectRow, sect: Sect): string {
  const a = getPlanetByName(chart, row.a);
  const b = getPlanetByName(chart, row.b);
  const sun = getPlanet(chart, "sun");
  const issues: string[] = [];

  if (HARD_ASPECTS.has(row.type) && ((a && isMalefic(a)) || (b && isMalefic(b)))) {
    issues.push("aspecto duro com maléfico natural");
  }
  [a, b].forEach((item) => {
    if (!item) return;
    if (item.isRetrograde) issues.push(`${item.name} retrógrado`);
    const solar = sunCondition(item, sun);
    if (solar === "combusto" || solar === "sob os raios") issues.push(`${item.name} ${solar}`);
    const d = dignity(item.longitudeRaw, item.name, sect);
    if (d.detriment) issues.push(`${item.name} em detrimento`);
    if (d.fall) issues.push(`${item.name} em queda`);
  });

  return issues.join("; ") || "não";
}

function chain(chart: BirthChart, longitude: number): {
  first: string;
  second: string;
  text: string;
  final: string;
  closed: boolean;
  noExit: boolean;
} {
  const links = [rulerOf(longitude)];
  const seen = new Set<string>();
  let current = links[0];
  let closed = false;
  let noExit = false;

  for (let index = 0; index < 12; index += 1) {
    if (seen.has(current)) {
      closed = true;
      break;
    }
    seen.add(current);
    const currentPlanet = getPlanetByName(chart, current);
    if (!currentPlanet) {
      noExit = true;
      break;
    }
    const next = rulerOf(currentPlanet.longitudeRaw);
    if (next === current) break;
    links.push(next);
    current = next;
  }

  return {
    first: links[0],
    second: links[1] ?? links[0],
    text: links.join(" > "),
    final: links[links.length - 1],
    closed,
    noExit,
  };
}

function lots(chart: BirthChart): LotEntry[] {
  const values = calculateArabicLots(chart, "traditional");
  const entries = [
    { label: "Parte da Fortuna", lot: values.fortune },
    { label: "Parte do Espírito", lot: values.spirit },
    { label: "Parte da Necessidade", lot: values.necessity },
    { label: "Parte da Vitória", lot: values.victory },
    { label: "Parte da Base / Fundamentação", lot: values.captivity },
    { label: "Parte do Amor", lot: values.love },
    { label: "Parte do Valor", lot: values.valor },
  ];

  return entries.flatMap((entry) =>
    entry.lot
      ? [
          {
            label: entry.label,
            formulaDescription: entry.lot.formulaDescription,
            longitude: entry.lot.longitude,
          },
        ]
      : []
  );
}

function fixedText(lines: string[]): string {
  return lines.join("; ") || "nenhuma por orbe de 2°";
}

function conjunctions(chart: BirthChart, longitude: number): string[] {
  return getPlanets(chart, REPORT_TYPES).flatMap((item) => {
    const itemOrb = distance(item.longitudeRaw, longitude);
    return itemOrb <= ORB ? [`${item.name} (${orb(itemOrb)})`] : [];
  });
}

function dateText(chart: BirthChart): string {
  const { day, month, year } = chart.birthDate;
  return `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
}

function timeText(chart: BirthChart): string {
  const value = String(chart.birthDate.time ?? "");
  if (value.includes(":")) return value;
  const decimal = Number(value);
  if (!Number.isFinite(decimal)) return value || "não informada";
  const hour = Math.floor(decimal);
  const minute = Math.round((decimal - hour) * 60);
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function localDecimalTime(chart: BirthChart): number {
  const value = String(chart.birthDate.time ?? "");
  if (value.includes(":")) {
    const [hour, minute] = value.split(":").map((part) => Number(part));
    return (Number.isFinite(hour) ? hour : 0) + (Number.isFinite(minute) ? minute : 0) / 60;
  }

  const decimal = Number(value);
  return Number.isFinite(decimal) ? decimal : 12;
}

function dayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 0);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86400000);
}

function solarEventUtcMinutes(
  year: number,
  month: number,
  day: number,
  latitude: number,
  longitude: number,
  sunrise: boolean
): number | undefined {
  const zenith = 90.833;
  const nDay = dayOfYear(year, month, day);
  const lngHour = longitude / 15;
  const t = nDay + ((sunrise ? 6 : 18) - lngHour) / 24;
  const meanAnomaly = 0.9856 * t - 3.289;
  const trueLongitude = norm(
    meanAnomaly +
      1.916 * Math.sin((meanAnomaly * Math.PI) / 180) +
      0.02 * Math.sin((2 * meanAnomaly * Math.PI) / 180) +
      282.634
  );
  let rightAscension =
    (Math.atan(0.91764 * Math.tan((trueLongitude * Math.PI) / 180)) * 180) /
    Math.PI;
  rightAscension = norm(rightAscension);
  rightAscension +=
    Math.floor(trueLongitude / 90) * 90 - Math.floor(rightAscension / 90) * 90;
  rightAscension /= 15;

  const sinDeclination = 0.39782 * Math.sin((trueLongitude * Math.PI) / 180);
  const cosDeclination = Math.cos(Math.asin(sinDeclination));
  const cosHour =
    (Math.cos((zenith * Math.PI) / 180) -
      sinDeclination * Math.sin((latitude * Math.PI) / 180)) /
    (cosDeclination * Math.cos((latitude * Math.PI) / 180));

  if (cosHour > 1 || cosHour < -1) return undefined;

  let hourAngle = (Math.acos(cosHour) * 180) / Math.PI;
  if (sunrise) hourAngle = 360 - hourAngle;
  hourAngle /= 15;

  const localMeanTime = hourAngle + rightAscension - 0.06571 * t - 6.622;
  return norm((localMeanTime - lngHour) * 15) * 4;
}

function utcMinutesToLocalDecimal(
  year: number,
  month: number,
  day: number,
  minutes: number,
  zone: string
): number {
  const base = moment
    .utc(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")} 00:00`, "YYYY-MM-DD HH:mm")
    .add(minutes, "minutes")
    .tz(zone);
  return base.hour() + base.minute() / 60 + base.second() / 3600;
}

function sunriseSunsetLocal(
  chart: BirthChart,
  year: number,
  month: number,
  day: number,
  zone: string
): { sunrise?: number; sunset?: number } {
  const coordinates = chart.birthDate.coordinates;
  const latitude = Number(coordinates?.latitude);
  const longitude = Number(coordinates?.longitude);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return {};
  }

  const sunriseUtc = solarEventUtcMinutes(year, month, day, latitude, longitude, true);
  const sunsetUtc = solarEventUtcMinutes(year, month, day, latitude, longitude, false);

  return {
    sunrise:
      sunriseUtc === undefined
        ? undefined
        : utcMinutesToLocalDecimal(year, month, day, sunriseUtc, zone),
    sunset:
      sunsetUtc === undefined
        ? undefined
        : utcMinutesToLocalDecimal(year, month, day, sunsetUtc, zone),
  };
}

function decimalHourText(value: number | undefined): string {
  if (!Number.isFinite(value ?? Number.NaN)) return "não calculado";
  const totalMinutes = Math.round((value ?? 0) * 60);
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = ((totalMinutes % 60) + 60) % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function planetaryHour(chart: BirthChart): {
  dayRuler: string;
  hourRuler: string;
  period: string;
  hourNumber: number;
  sunrise?: number;
  sunset?: number;
  zone: string;
  note: string;
} {
  const { year, month, day } = chart.birthDate;
  const zone = resolveTimezone(chart.birthDate.coordinates);
  const localTime = localDecimalTime(chart);
  const current = sunriseSunsetLocal(chart, year, month, day, zone);
  const date = moment.tz(
    `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    "YYYY-MM-DD",
    zone
  );

  if (!Number.isFinite(current.sunrise ?? Number.NaN) || !Number.isFinite(current.sunset ?? Number.NaN)) {
    const civilDayRuler = WEEKDAY_RULERS[date.day()];
    return {
      dayRuler: civilDayRuler,
      hourRuler: "não calculado",
      period: "sem nascer/pôr do Sol calculável",
      hourNumber: 0,
      zone,
      note: "hora planetária requer nascer e pôr do Sol locais",
    };
  }

  const sunrise = current.sunrise ?? 6;
  const sunset = current.sunset ?? 18;
  let effectiveDate = date.clone();
  let dayRuler = WEEKDAY_RULERS[date.day()];
  let hourNumber = 1;
  let period = "diurno";

  if (localTime >= sunrise && localTime < sunset) {
    const hourLength = (sunset - sunrise) / 12;
    hourNumber = Math.min(12, Math.max(1, Math.floor((localTime - sunrise) / hourLength) + 1));
  } else if (localTime >= sunset) {
    const nextDate = date.clone().add(1, "day");
    const next = sunriseSunsetLocal(chart, nextDate.year(), nextDate.month() + 1, nextDate.date(), zone);
    const nextSunrise = (next.sunrise ?? sunrise) + 24;
    const hourLength = (nextSunrise - sunset) / 12;
    hourNumber = Math.min(24, Math.max(13, 13 + Math.floor((localTime - sunset) / hourLength)));
    period = "noturno";
  } else {
    effectiveDate = date.clone().subtract(1, "day");
    dayRuler = WEEKDAY_RULERS[effectiveDate.day()];
    const previous = sunriseSunsetLocal(
      chart,
      effectiveDate.year(),
      effectiveDate.month() + 1,
      effectiveDate.date(),
      zone
    );
    const previousSunset = previous.sunset ?? sunset;
    const hourLength = (24 - previousSunset + sunrise) / 12;
    hourNumber = Math.min(24, Math.max(13, 13 + Math.floor((24 - previousSunset + localTime) / hourLength)));
    period = "noturno antes do nascer do Sol";
  }

  const startIndex = CHALDEAN_ORDER.indexOf(dayRuler);
  const hourRuler =
    startIndex >= 0
      ? CHALDEAN_ORDER[(startIndex + hourNumber - 1) % CHALDEAN_ORDER.length]
      : "não calculado";

  return {
    dayRuler,
    hourRuler,
    period,
    hourNumber,
    sunrise,
    sunset,
    zone,
    note: "cálculo aproximado por nascer/pôr do Sol local e sequência caldaica",
  };
}

function locationText(chart: BirthChart): string {
  const coordinates = chart.birthDate.coordinates;
  return `${coordinates?.name || "local informado por coordenadas"} (${signed(
    coordinates?.latitude,
    4
  )} lat., ${signed(coordinates?.longitude, 4)} lon.)`;
}

function natalReferenceSection(
  electionChart: BirthChart,
  natalChart: BirthChart | undefined,
  natalProfileName: string | undefined,
  topicHouse: number,
  sect: Sect
): string[] {
  if (!natalChart) {
    return [
      "Referência natal: não informada",
      "Promessa natal: não julgada automaticamente",
      "Regentes natais a fortalecer: não calculados",
    ];
  }

  const natalSun = getPlanet(natalChart, "sun");
  const natalSect: Sect = natalSun
    ? getSect(natalSun.longitudeRaw, natalChart.housesData.ascendant, natalChart.housesData.house)
    : "Diurno";
  const natalAsc = natalChart.housesData.ascendant;
  const natalMc = natalChart.housesData.mc;
  const natalTopicCusp = natalChart.housesData.house[topicHouse - 1];
  const natalAscRulerName = rulerOf(natalAsc);
  const natalTopicRulerName = rulerOf(natalTopicCusp);
  const natalAscRuler = getPlanetByName(natalChart, natalAscRulerName);
  const natalTopicRuler = getPlanetByName(natalChart, natalTopicRulerName);
  const electedNatalAscRuler = getPlanetByName(electionChart, natalAscRulerName);
  const electedNatalTopicRuler = getPlanetByName(electionChart, natalTopicRulerName);

  return [
    `Referência natal: ${natalProfileName || "perfil selecionado"}`,
    `Data natal: ${dateText(natalChart)}; hora natal: ${timeText(natalChart)}; local natal: ${locationText(natalChart)}`,
    `Asc natal: ${lon(natalAsc)}; MC natal: ${lon(natalMc)}; secto natal: ${natalSect}`,
    `Casa natal correspondente ao tema: ${houseName(topicHouse)}; cúspide natal: ${lon(natalTopicCusp)}; regente natal do tema: ${natalTopicRulerName}`,
    `Regente natal do Ascendente: ${natalAscRulerName}; estado natal: ${strengthSummary(natalChart, natalAscRuler, natalSect)}`,
    `Regente natal do tema: ${natalTopicRulerName}; estado natal: ${strengthSummary(natalChart, natalTopicRuler, natalSect)}`,
    `Regente natal do Ascendente na eleição: ${strengthSummary(electionChart, electedNatalAscRuler, sect)}`,
    `Regente natal do tema na eleição: ${strengthSummary(electionChart, electedNatalTopicRuler, sect)}`,
    "Promessa natal: requer julgamento manual; o sistema apenas lista os regentes natais relevantes e sua condição na eleição",
  ];
}

function topicModeText(theme: ElectionalTheme, topicCusp: number): string {
  const cuspMode = SIGN_MODE[signIdx(topicCusp)];
  const matches =
    theme.preferredMode === "não inferido" ? "não aplicável" : yn(cuspMode === theme.preferredMode);
  return `qualidade da cúspide do tema: ${cuspMode}; qualidade sugerida: ${theme.preferredMode}; coincidência técnica: ${matches}; critério: ${theme.preferredModeReason}`;
}

function pointHits(
  chart: BirthChart,
  points: { name: string; longitude: number }[],
  predicate: (item: Planet) => boolean
): string {
  const hits = getPlanets(chart).flatMap((item) => {
    if (!predicate(item)) return [];
    return points.flatMap((point) => {
      const pointOrb = distance(item.longitudeRaw, point.longitude);
      return pointOrb <= ORB ? [`${item.name} com ${point.name} (${orb(pointOrb)})`] : [];
    });
  });
  return hits.join("; ") || "nenhum";
}

function naturalSignificatorSummary(
  chart: BirthChart,
  names: string[],
  sect: Sect
): string {
  return names
    .map((name) => {
      const item = getPlanetByName(chart, name);
      return `${name}: ${strengthSummary(chart, item, sect)}`;
    })
    .join(" | ");
}

function desiredLunarLight(theme: ElectionalTheme): "crescente" | "minguante" | "não inferida" {
  const destructiveKeywords = [
    "cirurgia",
    "operacao",
    "doenca",
    "perda",
    "divida",
    "morte",
    "segredo",
    "isolamento",
  ];
  if (theme.matchedKeywords.some((keyword) => destructiveKeywords.includes(keyword))) {
    return "minguante";
  }
  if (theme.preferredMode !== "não inferido" || theme.topicHouse !== 12) return "crescente";
  return "não inferida";
}

function moonElectionalChecks(
  chart: BirthChart,
  theme: ElectionalTheme,
  moon: Planet | undefined,
  sect: Sect
): TechnicalCheck[] {
  if (!moon) {
    return [check("Lua", "não calculado", "posição lunar ausente no mapa", 0)];
  }

  const sun = getPlanet(chart, "sun");
  const lunar = phase(chart);
  const moonHouse = houseOf(chart, moon.longitudeRaw);
  const moonSign = signIdx(moon.longitudeRaw);
  const nextBeforeSign = timedAspects(moon, getPlanets(chart), "next", 30, true)[0];
  const hardMalefics = getPlanets(chart)
    .filter(isMalefic)
    .map((malefic) =>
      resolveAspect(
        { name: moon.name, longitude: moon.longitudeRaw, speed: moon.longitudeSpeed },
        { name: malefic.name, longitude: malefic.longitudeRaw, speed: malefic.longitudeSpeed },
        LUNAR_IMPEDIMENT_ORB
      )
    )
    .filter((row): row is AspectRow => Boolean(row))
    .filter((row) => HARD_ASPECTS.has(row.type));
  const nodeHits = getPlanets(chart, NODE_TYPES)
    .map((node) => ({ node, orb: distance(moon.longitudeRaw, node.longitudeRaw) }))
    .filter((entry) => entry.orb <= LUNAR_IMPEDIMENT_ORB);
  const lateSignMalefics = getPlanets(chart)
    .filter(isMalefic)
    .filter((item) => signIdx(item.longitudeRaw) === moonSign);
  const desiredLight = desiredLunarLight(theme);
  const nearNewHours = Math.min(lunar.age, LUNAR_MONTH - lunar.age) * 24;
  const nearFullHours = Math.abs(lunar.age - LUNAR_MONTH / 2) * 24;
  const solarDistance = sun ? distance(moon.longitudeRaw, sun.longitudeRaw) : Number.NaN;
  const oppositionDistance = sun ? Math.abs(distance(moon.longitudeRaw, sun.longitudeRaw) - 180) : Number.NaN;

  return [
    sun
      ? check(
          "Lua sob o Sol",
          solarDistance <= LUNAR_IMPEDIMENT_ORB ? "impedimento" : "favorável",
          `distância Sol-Lua ${orb(solarDistance)}; critério Robson: evitar Lua combust/sob raios, especialmente até 12°`,
          solarDistance <= LUNAR_IMPEDIMENT_ORB ? -4 : 1
        )
      : check("Lua sob o Sol", "não calculado", "Sol ausente para medir distância", 0),
    sun
      ? check(
          "Lua próxima da oposição ao Sol",
          oppositionDistance <= LUNAR_IMPEDIMENT_ORB ? "atenção" : "neutro",
          `distância da oposição exata ${orb(oppositionDistance)}; aplicação à sizígia: ${yn(
            isApplying(moon, sun, 180)
          )}`,
          oppositionDistance <= LUNAR_IMPEDIMENT_ORB ? -2 : 0
        )
      : check("Lua próxima da oposição ao Sol", "não calculado", "Sol ausente para medir oposição", 0),
    check(
      "Lua em queda ou detrimento",
      moonSign === 7 || moonSign === 9 ? "impedimento" : "favorável",
      `signo ${SIGNS[moonSign]}; queda em Escorpião: ${yn(moonSign === 7)}; detrimento em Capricórnio: ${yn(
        moonSign === 9
      )}; grau de queda 3° Escorpião próximo: ${yn(moonSign === 7 && Math.abs(degInSign(moon.longitudeRaw) - 3) <= 1)}`,
      moonSign === 7 || moonSign === 9 ? -4 : 1
    ),
    check(
      "Lua em Áries ou Libra",
      moonSign === 0 || moonSign === 6 ? "atenção" : "neutro",
      `signo ${SIGNS[moonSign]}; registro tradicional como condição menos favorável à Lua`,
      moonSign === 0 || moonSign === 6 ? -1 : 0
    ),
    check(
      "Lua e maléficos",
      hardMalefics.length > 0 ? "impedimento" : "favorável",
      hardMalefics.length > 0
        ? hardMalefics
            .map((row) => `${row.label} ${row.applying ? "aplicativa" : "separativa"} com ${row.b}; orbe ${orb(row.orb)}`)
            .join("; ")
        : "sem conjunção, quadratura ou oposição a Marte/Saturno por orbe de 12°",
      hardMalefics.length > 0 ? -5 : 2
    ),
    check(
      "Lua e nodos",
      nodeHits.length > 0 ? "atenção" : "favorável",
      nodeHits.length > 0
        ? nodeHits.map((entry) => `${entry.node.name} a ${orb(entry.orb)}`).join("; ")
        : "sem contato nodal por orbe de 12°",
      nodeHits.length > 0 ? -2 : 1
    ),
    check(
      "Lua nos últimos graus com maléfico no signo",
      degInSign(moon.longitudeRaw) >= 27 && lateSignMalefics.length > 0 ? "atenção" : "neutro",
      `grau lunar ${n(degInSign(moon.longitudeRaw), 2)}°; maléficos no mesmo signo: ${
        lateSignMalefics.map((item) => item.name).join(", ") || "nenhum"
      }`,
      degInSign(moon.longitudeRaw) >= 27 && lateSignMalefics.length > 0 ? -2 : 0
    ),
    check(
      "Lua cadente ou via combusta",
      isCadentHouse(moonHouse) || isViaCombusta(moon.longitudeRaw) ? "impedimento" : "favorável",
      `casa ${moonHouse} (${HOUSE_TYPE[moonHouse - 1]}); via combusta: ${yn(isViaCombusta(moon.longitudeRaw))}`,
      isCadentHouse(moonHouse) || isViaCombusta(moon.longitudeRaw) ? -4 : 1
    ),
    check(
      "Velocidade lunar",
      Math.abs(moon.longitudeSpeed) < MOON_MEAN_SPEED ? "atenção" : "favorável",
      `velocidade ${signed(moon.longitudeSpeed)}°/dia; média tradicional ${n(MOON_MEAN_SPEED, 2)}°/dia`,
      Math.abs(moon.longitudeSpeed) < MOON_MEAN_SPEED ? -2 : 1
    ),
    check(
      "Lua vazia de curso",
      nextBeforeSign ? "favorável" : "impedimento",
      `critério: aspecto ptolomaico aplicativo antes de sair do signo; próximo: ${timedAspectText(nextBeforeSign)}`,
      nextBeforeSign ? 2 : -5
    ),
    check(
      "Próxima aplicação lunar",
      !nextBeforeSign
        ? "impedimento"
        : isMalefic(nextBeforeSign.planet) && HARD_ASPECTS.has(nextBeforeSign.type)
          ? "impedimento"
          : isBenefic(nextBeforeSign.planet) && HARMONIC_ASPECTS.has(nextBeforeSign.type)
            ? "favorável"
            : "neutro",
      nextBeforeSign
        ? `${timedAspectText(nextBeforeSign)}; natureza ${aspectNature({
            a: moon.name,
            b: nextBeforeSign.planet.name,
            label: nextBeforeSign.label,
            type: nextBeforeSign.type,
            orb: 0,
            applying: true,
            bySign: nextBeforeSign.bySign,
            faster: moon.name,
            slower: nextBeforeSign.planet.name,
          })}; recepção: ${pairReception(moon, nextBeforeSign.planet, sect)}`
        : "sem aplicação lunar antes da troca de signo",
      !nextBeforeSign
        ? -4
        : isMalefic(nextBeforeSign.planet) && HARD_ASPECTS.has(nextBeforeSign.type)
          ? -4
          : isBenefic(nextBeforeSign.planet) && HARMONIC_ASPECTS.has(nextBeforeSign.type)
            ? 3
            : 0
    ),
    check(
      "Luz lunar conforme propósito",
      desiredLight === "não inferida" ? "neutro" : lunar.light === desiredLight ? "favorável" : "atenção",
      `luz atual ${lunar.light}; luz sugerida para o propósito ${desiredLight}; critério: crescente para crescimento/progresso, minguante para cortar, reduzir ou remover`,
      desiredLight === "não inferida" ? 0 : lunar.light === desiredLight ? 2 : -1
    ),
    check(
      "Horas combustas de sizígia",
      nearNewHours <= 12 || nearFullHours <= 12 ? "atenção" : "neutro",
      `distância aproximada da Lua Nova ${n(nearNewHours, 1)}h; da Lua Cheia ${n(nearFullHours, 1)}h; critério aproximado de 12h`,
      nearNewHours <= 12 || nearFullHours <= 12 ? -2 : 0
    ),
  ];
}

function ascendantElectionalChecks(
  chart: BirthChart,
  theme: ElectionalTheme,
  ascRuler: Planet | undefined,
  sect: Sect
): TechnicalCheck[] {
  const asc = chart.housesData.ascendant;
  const ascDeg = degInSign(asc);
  const ascHousePlanets = planetsInHouse(chart, 1);
  const firstHouseMalefics = ascHousePlanets.filter(isMalefic);
  const maleficsOnAsc = getPlanets(chart)
    .filter(isMalefic)
    .filter((item) => distance(item.longitudeRaw, asc) <= ORB);
  const luminariesInAsc = ascHousePlanets.filter((item) => item.type === "sun" || item.type === "moon");
  const rulerHouse = ascRuler ? houseOf(chart, ascRuler.longitudeRaw) : 0;
  const rulerSolar = ascRuler ? sunCondition(ascRuler, getPlanet(chart, "sun")) : "não calculado";
  const modeMatches =
    theme.preferredMode === "não inferido" ? undefined : signMode(asc) === theme.preferredMode;

  return [
    check(
      "Grau do Ascendente",
      ascDeg < 3 || ascDeg >= 27 ? "atenção" : "favorável",
      `Asc ${lon(asc)}; condição ${ascDeg < 3 ? "inicial" : ascDeg >= 27 ? "tardia" : "média"}; cautela Lilly para graus extremos`,
      ascDeg < 3 || ascDeg >= 27 ? -2 : 1
    ),
    check(
      "Qualidade do signo ascendente",
      modeMatches === undefined ? "neutro" : modeMatches ? "favorável" : "atenção",
      `modo do Asc ${signMode(asc)}; modo sugerido ${theme.preferredMode}; ${theme.preferredModeReason}`,
      modeMatches === undefined ? 0 : modeMatches ? 2 : -1
    ),
    check(
      "Maléficos no Ascendente",
      firstHouseMalefics.length > 0 || maleficsOnAsc.length > 0 ? "impedimento" : "favorável",
      `Casa I: ${firstHouseMalefics.map((item) => item.name).join(", ") || "nenhum"}; conjunção ao Asc: ${
        maleficsOnAsc.map((item) => `${item.name} ${orb(distance(item.longitudeRaw, asc))}`).join(", ") || "nenhuma"
      }`,
      firstHouseMalefics.length > 0 || maleficsOnAsc.length > 0 ? -5 : 2
    ),
    check(
      "Sol ou Lua no Ascendente",
      luminariesInAsc.length > 0 ? "atenção" : "neutro",
      `luminares na Casa I: ${luminariesInAsc.map((item) => item.name).join(", ") || "nenhum"}; Robson evita especialmente a Lua no Asc salvo força clara`,
      luminariesInAsc.length > 0 ? -1 : 0
    ),
    ascRuler
      ? check(
          "Regente do Ascendente",
          ascRuler.isRetrograde || rulerSolar === "combusto" || isCadentHouse(rulerHouse)
            ? "impedimento"
            : "favorável",
          `${strengthSummary(chart, ascRuler, sect)}; casa ${rulerHouse}; condição solar ${rulerSolar}`,
          ascRuler.isRetrograde || rulerSolar === "combusto" || isCadentHouse(rulerHouse) ? -4 : 3
        )
      : check("Regente do Ascendente", "não calculado", "regente não encontrado", 0),
  ];
}

function topicElectionalChecks(
  chart: BirthChart,
  theme: ElectionalTheme,
  topicCusp: number,
  ascRuler: Planet | undefined,
  topicRuler: Planet | undefined,
  moon: Planet | undefined,
  fortune: LotEntry | undefined,
  sect: Sect
): TechnicalCheck[] {
  const topicOccupants = planetsInHouse(chart, theme.topicHouse);
  const topicMalefics = topicOccupants.filter(isMalefic);
  const topicBenefics = topicOccupants.filter(isBenefic);
  const topicRulerHouse = topicRuler ? houseOf(chart, topicRuler.longitudeRaw) : 0;
  const topicRulerSolar = topicRuler ? sunCondition(topicRuler, getPlanet(chart, "sun")) : "não calculado";
  const topicRulerScore = topicRuler
    ? essentialScore(dignity(topicRuler.longitudeRaw, topicRuler.name, sect)) +
      accidentalScore(chart, topicRuler, sect)
    : 0;
  const moonToTopic = moon && topicRuler
    ? timedAspectBetween(moon, topicRuler, "next", 30, true)
    : undefined;
  const ascTopicAspect = ascRuler && topicRuler
    ? resolveAspect(
        { name: ascRuler.name, longitude: ascRuler.longitudeRaw, speed: ascRuler.longitudeSpeed },
        { name: topicRuler.name, longitude: topicRuler.longitudeRaw, speed: topicRuler.longitudeSpeed },
        8
      )
    : undefined;
  const fortunaTopicAspect = fortune && topicRuler
    ? resolveAspect(
        { name: topicRuler.name, longitude: topicRuler.longitudeRaw, speed: topicRuler.longitudeSpeed },
        { name: "Parte da Fortuna", longitude: fortune.longitude, speed: 0 },
        6
      )
    : undefined;

  return [
    check(
      "Casa do assunto",
      topicMalefics.length > 0 ? "atenção" : topicBenefics.length > 0 ? "favorável" : "neutro",
      `casa ${houseName(theme.topicHouse)}; ocupantes benéficos: ${
        topicBenefics.map((item) => item.name).join(", ") || "nenhum"
      }; ocupantes maléficos: ${topicMalefics.map((item) => item.name).join(", ") || "nenhum"}`,
      topicMalefics.length > 0 ? -3 : topicBenefics.length > 0 ? 2 : 0
    ),
    check(
      "Qualidade da cúspide do assunto",
      theme.preferredMode === "não inferido"
        ? "neutro"
        : signMode(topicCusp) === theme.preferredMode
          ? "favorável"
          : "atenção",
      `cúspide ${lon(topicCusp)}; modo ${signMode(topicCusp)}; modo sugerido ${theme.preferredMode}; ${theme.preferredModeReason}`,
      theme.preferredMode === "não inferido" ? 0 : signMode(topicCusp) === theme.preferredMode ? 2 : -1
    ),
    topicRuler
      ? check(
          "Regente do assunto",
          topicRulerScore <= 0 || topicRuler.isRetrograde || topicRulerSolar === "combusto" || isCadentHouse(topicRulerHouse)
            ? "atenção"
            : "favorável",
          `${strengthSummary(chart, topicRuler, sect)}; condição solar ${topicRulerSolar}; soma essencial+acidental ${formatWeight(topicRulerScore)}`,
          topicRulerScore <= 0 || topicRuler.isRetrograde || topicRulerSolar === "combusto" || isCadentHouse(topicRulerHouse) ? -3 : 3
        )
      : check("Regente do assunto", "não calculado", "regente não encontrado", 0),
    check(
      "Lua aplicando ao regente do assunto",
      !moon || !topicRuler
        ? "não calculado"
        : moonToTopic
          ? isMalefic(topicRuler) && HARD_ASPECTS.has(moonToTopic.type)
            ? "atenção"
            : "favorável"
          : "atenção",
      moon && topicRuler
        ? `${timedAspectText(moonToTopic)}; mudança de signo antes da perfeição: ${signChangeBeforePerfection(moon, moonToTopic)}`
        : "Lua ou regente do assunto ausente",
      !moon || !topicRuler ? 0 : moonToTopic ? 2 : -2
    ),
    check(
      "Regente do Ascendente e regente do assunto",
      !ascRuler || !topicRuler
        ? "não calculado"
        : ascTopicAspect
          ? HARMONIC_ASPECTS.has(ascTopicAspect.type)
            ? "favorável"
            : "neutro"
          : "atenção",
      !ascRuler || !topicRuler
        ? "significadores ausentes"
        : ascTopicAspect
          ? `${ascTopicAspect.label}; ${ascTopicAspect.applying ? "aplicativo" : "separativo"}; orbe ${orb(
              ascTopicAspect.orb
            )}; recepção: ${pairReception(ascRuler, topicRuler, sect)}`
          : `sem aspecto por orbe de 8°; recepção: ${pairReception(ascRuler, topicRuler, sect)}`,
      !ascRuler || !topicRuler ? 0 : ascTopicAspect ? (HARMONIC_ASPECTS.has(ascTopicAspect.type) ? 2 : 0) : -2
    ),
    check(
      "Significadores naturais",
      "neutro",
      naturalSignificatorSummary(chart, theme.naturalSignificators, sect),
      0
    ),
    check(
      "Parte da Fortuna e regente do assunto",
      fortunaTopicAspect ? "favorável" : "neutro",
      fortunaTopicAspect
        ? `${topicRuler?.name} aspecta Fortuna por ${fortunaTopicAspect.label}; orbe ${orb(fortunaTopicAspect.orb)}`
        : "sem aspecto próximo por orbe de 6°",
      fortunaTopicAspect ? 1 : 0
    ),
  ];
}

function natalElectionalChecks(
  electionChart: BirthChart,
  natalChart: BirthChart | undefined,
  topicHouse: number,
  sect: Sect
): TechnicalCheck[] {
  if (!natalChart) {
    return [
      check(
        "Classe da eleição",
        "atenção",
        "sem natividade: o sistema trata a figura como eleição efêmera/horária; eleição radical exige promessa natal e regentes natais",
        -3
      ),
      check("Promessa natal", "não calculado", "direções/profecções/firdaria não avaliadas automaticamente", 0),
    ];
  }

  const natalAsc = natalChart.housesData.ascendant;
  const natalTenth = natalChart.housesData.house[9];
  const natalEleventh = natalChart.housesData.house[10];
  const natalTopic = natalChart.housesData.house[topicHouse - 1];
  const electionAsc = electionChart.housesData.ascendant;
  const electionTopic = electionChart.housesData.house[topicHouse - 1];
  const natalAscRulerName = rulerOf(natalAsc);
  const natalTopicRulerName = rulerOf(natalTopic);
  const electedNatalAscRuler = getPlanetByName(electionChart, natalAscRulerName);
  const electedNatalTopicRuler = getPlanetByName(electionChart, natalTopicRulerName);
  const ascSignMatches = [
    { label: "Asc natal", longitude: natalAsc },
    { label: "MC natal", longitude: natalTenth },
    { label: "Casa XI natal", longitude: natalEleventh },
    { label: "cúspide natal do assunto", longitude: natalTopic },
  ].filter((point) => signIdx(point.longitude) === signIdx(electionAsc));
  const topicSignMatch = signIdx(natalTopic) === signIdx(electionTopic);
  const natalSignifierIsMalefic = [natalAscRulerName, natalTopicRulerName].some((name) =>
    ["Marte", "Saturno"].includes(name)
  );

  return [
    check(
      "Classe da eleição",
      "favorável",
      "natividade recebida; regentes natais são listados e avaliados na figura eleita",
      2
    ),
    check(
      "Signo radical no Ascendente eleito",
      ascSignMatches.length > 0 ? "favorável" : "neutro",
      ascSignMatches.length > 0
        ? ascSignMatches.map((point) => `${point.label} em ${SIGNS[signIdx(point.longitude)]}`).join("; ")
        : "Asc eleito não replica signos natal Asc/MC/XI/tema",
      ascSignMatches.length > 0 ? 2 : 0
    ),
    check(
      "Cúspide radical do assunto",
      topicSignMatch ? "favorável" : "neutro",
      `cúspide natal ${lon(natalTopic)}; cúspide eleita ${lon(electionTopic)}; mesmo signo: ${yn(topicSignMatch)}`,
      topicSignMatch ? 1 : 0
    ),
    check(
      "Regente natal do Ascendente na eleição",
      electedNatalAscRuler ? "neutro" : "não calculado",
      strengthSummary(electionChart, electedNatalAscRuler, sect),
      electedNatalAscRuler ? 0 : 0
    ),
    check(
      "Regente natal do assunto na eleição",
      electedNatalTopicRuler ? "neutro" : "não calculado",
      strengthSummary(electionChart, electedNatalTopicRuler, sect),
      electedNatalTopicRuler ? 0 : 0
    ),
    check(
      "Maléfico como significador radical",
      natalSignifierIsMalefic ? "neutro" : "neutro",
      natalSignifierIsMalefic
        ? `Marte/Saturno aparece como regente natal relevante; Robson permite uso técnico quando o maléfico é significador radical`
        : "regentes natais principais não são Marte/Saturno",
      0
    ),
    check("Promessa natal", "não calculado", "o sistema não decide promessa ou negação natal; lista os dados para julgamento manual", 0),
  ];
}

function auxiliaryElectionalChecks(
  chart: BirthChart,
  theme: ElectionalTheme,
  fortune: LotEntry | undefined,
  ascRuler: Planet | undefined,
  topicRuler: Planet | undefined,
  moon: Planet | undefined,
  sect: Sect
): TechnicalCheck[] {
  const hour = planetaryHour(chart);
  const relevantPoints = [
    { name: "ASC", longitude: chart.housesData.ascendant },
    { name: "DSC", longitude: chart.housesData.house[6] },
    { name: "MC", longitude: chart.housesData.mc },
    { name: "IC", longitude: chart.housesData.house[3] },
    { name: "cúspide do tema", longitude: chart.housesData.house[theme.topicHouse - 1] },
    ...(fortune ? [{ name: "Parte da Fortuna", longitude: fortune.longitude }] : []),
    ...(moon ? [{ name: "Lua", longitude: moon.longitudeRaw }] : []),
    ...(ascRuler ? [{ name: "regente do Asc", longitude: ascRuler.longitudeRaw }] : []),
    ...(topicRuler ? [{ name: "regente do tema", longitude: topicRuler.longitudeRaw }] : []),
  ];
  const beneficAngular = getPlanets(chart)
    .filter(isBenefic)
    .filter((item) => isAngularHouse(houseOf(chart, item.longitudeRaw)) || angularConjunctions(chart, item) !== "não")
    .map((item) => `${item.name}: Casa ${houseOf(chart, item.longitudeRaw)}; ${angularConjunctions(chart, item)}`)
    .join("; ");
  const maleficAngular = getPlanets(chart)
    .filter(isMalefic)
    .filter((item) => isAngularHouse(houseOf(chart, item.longitudeRaw)) || angularConjunctions(chart, item) !== "não")
    .map((item) => `${item.name}: Casa ${houseOf(chart, item.longitudeRaw)}; ${angularConjunctions(chart, item)}`)
    .join("; ");
  const maleficCadent = getPlanets(chart)
    .filter(isMalefic)
    .filter((item) => isCadentHouse(houseOf(chart, item.longitudeRaw)))
    .map((item) => `${item.name} na Casa ${houseOf(chart, item.longitudeRaw)}`)
    .join("; ");
  const keyStarHits = relevantPoints
    .flatMap((point) =>
      fixedStars(chart, point.name, point.longitude).filter((line) =>
        FIXED_STAR_KEY_NAMES.some((star) => line.includes(star))
      )
    )
    .join("; ");
  const fortuneRuler = fortune ? getPlanetByName(chart, rulerOf(fortune.longitude)) : undefined;

  return [
    check(
      "Benéficos angulares",
      beneficAngular ? "favorável" : "neutro",
      beneficAngular || "nenhum benéfico natural angular ou conjunto a ângulo",
      beneficAngular ? 3 : 0
    ),
    check(
      "Maléficos angulares",
      maleficAngular ? "impedimento" : "favorável",
      maleficAngular || "nenhum maléfico natural angular ou conjunto a ângulo",
      maleficAngular ? -4 : 1
    ),
    check(
      "Maléficos cadentes",
      maleficCadent ? "favorável" : "neutro",
      maleficCadent || "Marte/Saturno não estão cadentes",
      maleficCadent ? 2 : 0
    ),
    check(
      "Dia e hora planetária",
      theme.naturalSignificators.includes(hour.dayRuler) || theme.naturalSignificators.includes(hour.hourRuler)
        ? "favorável"
        : "neutro",
      `dia ${hour.dayRuler}; hora ${hour.hourRuler}; período ${hour.period}; hora ${hour.hourNumber}; nascer ${decimalHourText(
        hour.sunrise
      )}; pôr ${decimalHourText(hour.sunset)}; fuso ${hour.zone}; critério: ${hour.note}`,
      theme.naturalSignificators.includes(hour.dayRuler) || theme.naturalSignificators.includes(hour.hourRuler) ? 1 : 0
    ),
    check(
      "Parte da Fortuna",
      fortuneRuler ? "neutro" : "não calculado",
      fortune
        ? `Fortuna ${lon(fortune.longitude)}; casa ${houseOf(chart, fortune.longitude)}; regente ${rulerOf(
            fortune.longitude
          )}; regente: ${strengthSummary(chart, fortuneRuler, sect)}`
        : "Parte da Fortuna ausente",
      0
    ),
    check(
      "Regulus/Spica",
      keyStarHits ? "favorável" : "neutro",
      keyStarHits || "nenhuma conjunção com Regulus/Spica nos pontos principais por orbe de 2°",
      keyStarHits ? 1 : 0
    ),
    check(
      "Contatos benéficos nos pontos principais",
      "neutro",
      pointConjunctions(chart, relevantPoints, isBenefic),
      0
    ),
    check(
      "Contatos maléficos nos pontos principais",
      "neutro",
      pointConjunctions(chart, relevantPoints, isMalefic),
      0
    ),
  ];
}

function electionalMatrix(
  chart: BirthChart,
  theme: ElectionalTheme,
  topicCusp: number,
  ascRuler: Planet | undefined,
  topicRuler: Planet | undefined,
  moon: Planet | undefined,
  fortune: LotEntry | undefined,
  sect: Sect,
  natalChart?: BirthChart
): string[] {
  const moonChecks = moonElectionalChecks(chart, theme, moon, sect);
  const ascChecks = ascendantElectionalChecks(chart, theme, ascRuler, sect);
  const topicChecks = topicElectionalChecks(
    chart,
    theme,
    topicCusp,
    ascRuler,
    topicRuler,
    moon,
    fortune,
    sect
  );
  const natalChecks = natalElectionalChecks(chart, natalChart, theme.topicHouse, sect);
  const auxiliaryChecks = auxiliaryElectionalChecks(
    chart,
    theme,
    fortune,
    ascRuler,
    topicRuler,
    moon,
    sect
  );
  const allChecks = [
    ...moonChecks,
    ...ascChecks,
    ...topicChecks,
    ...natalChecks,
    ...auxiliaryChecks,
  ];
  const score = checksScore(allChecks);

  return [
    "matriz de conformidade Robson/Lilly: enumeração técnica; não substitui julgamento do astrólogo",
    `saldo técnico de testemunhos: ${formatWeight(score)}; favoráveis ${allChecks.filter((item) => item.status === "favorável").length}; atenção ${
      allChecks.filter((item) => item.status === "atenção").length
    }; impedimentos ${allChecks.filter((item) => item.status === "impedimento").length}; não calculados ${
      allChecks.filter((item) => item.status === "não calculado").length
    }`,
    `natividade recebida: ${yn(Boolean(natalChart))}`,
    `tema inferido: ${theme.label}; casa principal ${houseName(theme.topicHouse)}; palavras-chave: ${theme.matchedKeywords.join(", ") || "nenhuma"}`,
    topicModeText(theme, topicCusp),
    `regente do Ascendente: ${strengthSummary(chart, ascRuler, sect)}`,
    `regente do evento: ${strengthSummary(chart, topicRuler, sect)}`,
    `significadores naturais do tema: ${naturalSignificatorSummary(chart, theme.naturalSignificators, sect)}`,
    "Lua — testes tradicionais",
    formatChecks(moonChecks),
    "Ascendente e agente",
    formatChecks(ascChecks),
    "Casa do assunto e significadores do evento",
    formatChecks(topicChecks),
    "Referência radical/natal",
    formatChecks(natalChecks),
    "Auxiliares: fortunas, maléficos, hora planetária, Fortuna e estrelas",
    formatChecks(auxiliaryChecks),
  ];
}

function pointSection(chart: BirthChart, name: string, longitude: number): string {
  return [
    `${name}: ${lon(longitude)}`,
    `regente: ${rulerOf(longitude)}`,
    `aspectos por planeta: ${formatAspectList(aspectsToPoint(chart, name, longitude))}`,
    `conjunções próximas: ${conjunctions(chart, longitude).join("; ") || "nenhuma"}`,
    `antíscia e contra-antíscia incidindo: ${antiscionHits(chart, longitude).join("; ") || "nenhuma"}`,
    `estrelas fixas próximas: ${fixedText(fixedStars(chart, name, longitude))}`,
    `nodos próximos: ${nodes(chart, longitude).join("; ") || "nenhum"}`,
  ].join("\n");
}

function houseSection(chart: BirthChart, house: number, sect: Sect): string {
  const cusp = chart.housesData.house[house - 1];
  const houseRulerName = rulerOf(cusp);
  const houseRuler = getPlanetByName(chart, houseRulerName);
  const occupants = getPlanets(chart, REPORT_TYPES)
    .filter((item) => houseOf(chart, item.longitudeRaw) === house)
    .map((item) => item.name)
    .join(", ");
  return [
    houseName(house),
    `signo na cúspide: ${SIGNS[signIdx(cusp)]}`,
    `grau da cúspide: ${lon(cusp)}`,
    `regente: ${houseRulerName}`,
    `condição do regente: ${houseRuler ? conditionLine(chart, houseRuler, sect) : "não encontrado"}`,
    `ocupantes: ${occupants || "nenhum"}`,
    `aspectos à cúspide: ${formatAspectList(aspectsToPoint(chart, houseName(house), cusp))}`,
    `aspectos ao regente: ${houseRuler ? formatAspectList(aspectsToPlanet(chart, houseRuler)) : "não encontrado"}`,
    `antíscia/contra-antíscia incidindo na cúspide: ${antiscionHits(chart, cusp).join("; ") || "nenhuma"}`,
    `nodo na casa: ${
      getPlanets(chart, NODE_TYPES)
        .filter((item) => houseOf(chart, item.longitudeRaw) === house)
        .map((item) => item.name)
        .join(", ") || "não"
    }`,
    `estrela fixa relevante: ${fixedText(fixedStars(chart, houseName(house), cusp))}`,
  ].join("\n");
}

function summaryRow(
  chart: BirthChart,
  label: string,
  longitude: number,
  item: Planet | undefined,
  sect: Sect
): string {
  const essential = item
    ? dignity(item.longitudeRaw, item.name, sect).condition
    : dignity(longitude, rulerOf(longitude), sect).condition;
  const accidental = item
    ? `${HOUSE_TYPE[houseOf(chart, item.longitudeRaw) - 1]}, ${motion(item)}`
    : `Casa ${houseOf(chart, longitude)}`;
  const next = item ? adjacentAspect(item, getPlanets(chart), "next") : "não aplicável";
  return `| ${label} | ${lon(longitude)} | ${houseOf(
    chart,
    longitude
  )} | ${essential} | ${accidental} | ${
    item ? sunCondition(item, getPlanet(chart, "sun")) : "ponto"
  } | ${next} | ${item ? receptionText(item, item, sect) : "não aplicável"} |`;
}

export function generateElectionalReport(
  chart: BirthChart,
  options: ElectionalReportOptions
): string {
  const theme = options.resolvedTheme ?? inferElectionalTheme(options);
  const topicHouse = clampHouse(theme.topicHouse);
  const secondaryHouses = Array.from(
    new Set(
      [...theme.secondaryHouses, ...(options.secondaryHouses ?? [])]
        .map((house) => clampHouse(house, 0))
        .filter((house) => house >= 1 && house <= 12 && house !== topicHouse)
    )
  );
  const sun = getPlanet(chart, "sun");
  const moon = getPlanet(chart, "moon");
  const northNode = getPlanet(chart, "northNode");
  const southNode = getPlanet(chart, "southNode");
  const sect: Sect = sun
    ? getSect(sun.longitudeRaw, chart.housesData.ascendant, chart.housesData.house)
    : "Diurno";
  const lunar = phase(chart);
  const asc = chart.housesData.ascendant;
  const desc = chart.housesData.house[6];
  const mc = chart.housesData.mc;
  const ic = chart.housesData.house[3];
  const topicCusp = chart.housesData.house[topicHouse - 1];
  const ascRulerName = rulerOf(asc);
  const mcRulerName = rulerOf(mc);
  const topicRulerName = rulerOf(topicCusp);
  const ascRuler = getPlanetByName(chart, ascRulerName);
  const topicRuler = getPlanetByName(chart, topicRulerName);
  const reportPlanets = getPlanets(chart, REPORT_TYPES);
  const traditionalPlanets = getPlanets(chart);
  const chartLots = lots(chart);
  const fortune = chartLots.find((entry) => entry.label === "Parte da Fortuna");
  const allAspects = aspectRows(chart);
  const sensitivePoints = [
    { name: "Ascendente", longitude: asc },
    { name: "Descendente", longitude: desc },
    { name: "MC", longitude: mc },
    { name: "IC", longitude: ic },
    { name: "cúspide da casa do tema", longitude: topicCusp },
    ...secondaryHouses.map((house) => ({
      name: `cúspide secundária ${houseName(house)}`,
      longitude: chart.housesData.house[house - 1],
    })),
  ];
  const relationPlanets = Array.from(
    new Map(
      [
        ascRuler,
        moon,
        topicRuler,
        ...secondaryHouses.map((house) =>
          getPlanetByName(chart, rulerOf(chart.housesData.house[house - 1]))
        ),
      ]
        .filter((item): item is Planet => Boolean(item))
        .map((item) => [item.type, item])
    ).values()
  );
  const report: string[] = [];

  report.push("RELATÓRIO ELETIVO TRADICIONAL");
  report.push("Linha clássica — estrutura para análise manual");
  report.push("");
  report.push("1. DADOS DA ELEIÇÃO");
  report.push(`Evento: ${options.event || "não informado"}`);
  report.push(`Objetivo declarado: ${options.objective || "não informado"}`);
  report.push(`Ação a ser iniciada: ${options.action || "não informado"}`);
  report.push("");
  report.push(`Data: ${dateText(chart)}`);
  report.push(`Hora: ${timeText(chart)}`);
  report.push(`Local: ${locationText(chart)}`);
  report.push("");
  report.push("1.1 REFERÊNCIA À NATIVIDADE");
  natalReferenceSection(
    chart,
    options.natalChart,
    options.natalProfileName,
    topicHouse,
    sect
  ).forEach((line) => report.push(line));
  report.push("");
  report.push("Zodíaco: tropical");
  report.push(`Secto: ${sect}`);
  report.push(`Condição do mapa: ${sect.toLowerCase()}`);
  report.push("");

  report.push("2. DADOS GERAIS DA FIGURA");
  report.push(`Ascendente em: ${SIGNS[signIdx(asc)]}`);
  report.push(`Grau do Ascendente: ${lon(asc)}`);
  report.push(
    `Condição do Ascendente: ${
      degInSign(asc) < 3 ? "inicial" : degInSign(asc) >= 27 ? "tardio" : "médio"
    }`
  );
  report.push(`Meio-do-Céu em: ${lon(mc)}`);
  report.push(`Regente do Ascendente: ${ascRulerName}`);
  report.push(`Regente do MC: ${mcRulerName}`);
  report.push(`Lua em: ${moon ? lon(moon.longitudeRaw) : "não calculada"}`);
  report.push(`Fase da Lua: ${lunar.phase}`);
  report.push(`Idade da Lua: ${n(lunar.age, 2)} dias`);
  report.push(
    `Velocidade da Lua: ${
      moon ? `${signed(moon.longitudeSpeed)}°/dia (${speed(moon)})` : "não calculada"
    }`
  );
  report.push(`Lua crescente / minguante: ${lunar.light}`);
  report.push(
    `Lua acima ou abaixo da terra: ${
      moon && houseOf(chart, moon.longitudeRaw) >= 7 && houseOf(chart, moon.longitudeRaw) <= 12
        ? "acima da terra"
        : "abaixo da terra"
    }`
  );
  report.push(`Parte da Fortuna: ${fortune ? lon(fortune.longitude) : "não calculada"}`);
  report.push(
    `Antíscia da Parte da Fortuna: ${
      fortune ? lon(antiscion(fortune.longitude)) : "não calculada"
    }`
  );
  report.push(
    `Contra-antíscia da Parte da Fortuna: ${
      fortune ? lon(contraAntiscion(fortune.longitude)) : "não calculada"
    }`
  );
  report.push("");

  report.push("3. TEMA DA ELEIÇÃO");
  report.push("3.1 Casa principal do evento");
  report.push(
    `Casa naturalmente atribuída ao tema: ${houseName(topicHouse)} — ${houseTopic(topicHouse)}`
  );
  report.push(`Signo na cúspide: ${SIGNS[signIdx(topicCusp)]}`);
  report.push(`Regente da casa: ${topicRulerName}`);
  report.push(
    `Ocupantes da casa: ${
      reportPlanets
        .filter((item) => houseOf(chart, item.longitudeRaw) === topicHouse)
        .map((item) => item.name)
        .join(", ") || "nenhum"
    }`
  );
  report.push(
    `Planetas que aspectam a cúspide: ${formatAspectList(
      aspectsToPoint(chart, houseName(topicHouse), topicCusp)
    )}`
  );
  report.push(
    `Planetas que aspectam o regente: ${
      topicRuler ? formatAspectList(aspectsToPlanet(chart, topicRuler)) : "regente não encontrado"
    }`
  );
  report.push("3.2 Casas secundárias envolvidas");
  if (secondaryHouses.length === 0) {
    report.push("nenhuma casa secundária informada");
  } else {
    secondaryHouses.forEach((house) => {
      const cusp = chart.housesData.house[house - 1];
      const secondaryRuler = getPlanetByName(chart, rulerOf(cusp));
      report.push(
        `${houseName(house)}; tema derivado: ${houseTopic(house)}; signo na cúspide: ${
          SIGNS[signIdx(cusp)]
        }; regente: ${rulerOf(cusp)}; ocupantes: ${
          reportPlanets
            .filter((item) => houseOf(chart, item.longitudeRaw) === house)
            .map((item) => item.name)
            .join(", ") || "nenhum"
        }; aspectos à cúspide: ${formatAspectList(aspectsToPoint(chart, houseName(house), cusp))}; aspectos ao regente: ${
          secondaryRuler ? formatAspectList(aspectsToPlanet(chart, secondaryRuler)) : "regente não encontrado"
        }`
      );
    });
  }
  report.push("3.3 Critérios eletivos derivados do tema");
  report.push(`Tema técnico inferido: ${theme.label}`);
  report.push(`Racional técnico: ${theme.rationale}`);
  report.push(
    `Palavras-chave encontradas: ${theme.matchedKeywords.join(", ") || "nenhuma; casa padrão utilizada"}`
  );
  report.push(`Significadores naturais priorizados: ${theme.naturalSignificators.join(", ")}`);
  report.push(topicModeText(theme, topicCusp));
  report.push("");

  report.push("4. SIGNIFICADORES PRINCIPAIS");
  report.push("4.1 Significador do agente");
  report.push(`Ascendente: ${lon(asc)}`);
  report.push(`Regente do Ascendente: ${ascRulerName}`);
  report.push(
    `Estado celeste do regente: ${
      ascRuler ? dignity(ascRuler.longitudeRaw, ascRuler.name, sect).condition : "não encontrado"
    }`
  );
  report.push(
    `Estado terrestre do regente: ${
      ascRuler ? `Casa ${houseOf(chart, ascRuler.longitudeRaw)}` : "não encontrado"
    }`
  );
  report.push("4.2 Significador do evento");
  report.push(`Casa do tema: ${houseName(topicHouse)}`);
  report.push(`Regente da casa: ${topicRulerName}`);
  report.push(
    `Estado celeste do regente: ${
      topicRuler ? dignity(topicRuler.longitudeRaw, topicRuler.name, sect).condition : "não encontrado"
    }`
  );
  report.push(
    `Estado terrestre do regente: ${
      topicRuler ? `Casa ${houseOf(chart, topicRuler.longitudeRaw)}` : "não encontrado"
    }`
  );
  report.push("4.3 Significadores naturais");
  traditionalPlanets.forEach((item) => {
    report.push(
      `${item.name}: por que relevante: ${NATURAL_NOTES[item.name]}; posição zodiacal: ${lon(
        item.longitudeRaw
      )}; casa: ${houseOf(chart, item.longitudeRaw)}; dignidades: ${
        dignity(item.longitudeRaw, item.name, sect).condition
      }; aspectos: ${formatAspectList(aspectsToPlanet(chart, item))}; recepções: ${traditionalPlanets
        .filter((other) => other.type !== item.type)
        .map((other) => `${other.name}: ${receptionText(item, other, sect)}`)
        .join("; ")}`
    );
  });
  report.push("");

  report.push("5. POSIÇÕES PLANETÁRIAS COMPLETAS");
  reportPlanets.forEach((item) => {
    const d = dignity(item.longitudeRaw, item.name, sect);
    const h = houseOf(chart, item.longitudeRaw);
    report.push(
      `${item.name}: signo ${SIGNS[signIdx(item.longitudeRaw)]}; grau ${lon(
        item.longitudeRaw
      )}; minuto incluído no grau; casa ${h}; movimento ${motion(
        item
      )}; velocidade ${signed(item.longitudeSpeed)}°/dia; latitude celeste ${signed(
        item.latitude
      )}°; declinação ${signed(item.declination)}°; ${solarPhase(
        item,
        sun
      )}; visível/invisível: ${visibility(item, sun)}; combusto/sob raios/livre/cazimi: ${sunCondition(
        item,
        sun
      )}; dignidade essencial ${d.condition}; dignidade acidental ${
        HOUSE_TYPE[h - 1] ?? "não classificada"
      }; dispositor por signo ${d.domicile}; dispositor por exaltação ${
        d.exaltation
      }; dispositor por triplicidade ${d.triplicity}; dispositor por termo ${
        d.term
      }; dispositor por face ${d.face}`
    );
  });
  report.push("");

  report.push("6. DIGNIDADES ESSENCIAIS COMPLETAS");
  traditionalPlanets.forEach((item) => {
    const d = dignity(item.longitudeRaw, item.name, sect);
    report.push(`${item.name} em ${SIGNS[signIdx(item.longitudeRaw)]}`);
    report.push(`domicílio: ${yn(d.domicileOk)}`);
    report.push(`exaltação: ${yn(d.exaltationOk)}`);
    report.push(`triplicidade: ${yn(d.triplicityOk)}`);
    report.push(`termo: ${d.term}`);
    report.push(`face: ${d.face}`);
    report.push(`condição: ${d.condition}`);
  });
  report.push("");

  report.push("7. DIGNIDADES ACIDENTAIS COMPLETAS");
  traditionalPlanets.forEach((item) => {
    const h = houseOf(chart, item.longitudeRaw);
    report.push(
      `${item.name}: casa angular/sucedente/cadente: ${
        HOUSE_TYPE[h - 1] ?? "não classificada"
      }; força por casa: ${HOUSE_SCORES[h - 1] ?? 0}; direto/retrógrado: ${motion(
        item
      )}; rápido/lento: ${speed(item)}; combusto/sob raios/livre/cazimi: ${sunCondition(
        item,
        sun
      )}; em alegria? ${yn(JUBILEE_HOUSE[item.name] === h)}; ${sectStatus(
        item,
        sect
      )}; ${solarPhase(item, sun)}; conjunto a estrela fixa? ${fixedText(
        fixedStars(chart, item.name, item.longitudeRaw)
      )}; conjunto a nodo? ${nodes(chart, item.longitudeRaw).join("; ") || "não"}; conjunto a cúspide angular? ${angularConjunctions(
        chart,
        item
      )}; ${mechanicsText(chart, item, sect)}`
    );
  });
  report.push("7.1 Matriz eletiva tradicional sem julgamento");
  electionalMatrix(
    chart,
    theme,
    topicCusp,
    ascRuler,
    topicRuler,
    moon,
    fortune,
    sect,
    options.natalChart
  ).forEach((line) => report.push(line));
  report.push("");

  report.push("8. A LUA — BLOCO COMPLETO");
  if (moon) {
    const d = dignity(moon.longitudeRaw, moon.name, sect);
    report.push(`8.1 Estado da Lua: signo ${SIGNS[signIdx(moon.longitudeRaw)]}; grau ${lon(moon.longitudeRaw)}; casa ${houseOf(chart, moon.longitudeRaw)}; dignidade essencial ${d.condition}; dignidade acidental ${HOUSE_TYPE[houseOf(chart, moon.longitudeRaw) - 1]}; velocidade ${signed(moon.longitudeSpeed)}°/dia (${speed(moon)}); fase ${lunar.phase}; luz ${lunar.light}; via combusta ${yn(isViaCombusta(moon.longitudeRaw))}; visibilidade ${visibility(moon, sun)}; secto ${sectStatus(moon, sect)}; dispositores signo ${d.domicile}, exaltação ${d.exaltation}, triplicidade ${d.triplicity}, termo ${d.term}, face ${d.face}`);
    report.push(`8.2 Aplicações e separações da Lua: último aspecto separado ${adjacentAspect(moon, traditionalPlanets, "last")}; próximo aspecto aplicativo ${adjacentAspect(moon, traditionalPlanets, "next")}; sequência ${nextAspectSequence(moon, traditionalPlanets)}; mecânicas: ${mechanicsText(chart, moon, sect)}`);
    report.push("8.2.1 Testes lunares Robson/Lilly");
    report.push(formatChecks(moonElectionalChecks(chart, theme, moon, sect)));
    const nextBeforeSignChange = adjacentAspect(moon, traditionalPlanets, "next", 30, true);
    report.push(`8.3 Curso da Lua: VOC ${nextBeforeSignChange === "não detectado" ? "sim" : "não"}; critério usado: aspecto ptolomaico aplicativo antes de sair do signo; observação técnica: ${nextBeforeSignChange}`);
    report.push(
      `8.4 Lua e recepções: quem recebe a Lua: ${traditionalPlanets
        .map((item) => `${item.name}: ${receptionsFor(item.name, moon.longitudeRaw, sect).join(", ") || "não"}`)
        .join("; ")}; quem a Lua recebe: ${traditionalPlanets
        .filter((item) => item.type !== "moon")
        .map((item) => `${item.name}: ${receptionsFor("Lua", item.longitudeRaw, sect).join(", ") || "não"}`)
        .join("; ")}`
    );
  } else {
    report.push("Lua não calculada");
  }
  report.push("");

  report.push("9. ASPECTOS GERAIS DO MAPA");
  report.push("9.1 Tabela completa de aspectos");
  report.push(formatAspectTable(chart, allAspects, sect));
  report.push("9.2 Aspectos dos significadores principais");
  [ascRuler, topicRuler, moon]
    .filter((item): item is Planet => Boolean(item))
    .forEach((item) => {
      report.push(`${item.name}: ${formatAspectList(aspectsToPlanet(chart, item))}`);
    });
  secondaryHouses.forEach((house) => {
    const item = getPlanetByName(chart, rulerOf(chart.housesData.house[house - 1]));
    if (item) report.push(`${item.name} (${houseName(house)}): ${formatAspectList(aspectsToPlanet(chart, item))}`);
  });
  if (fortune) {
    report.push(`Parte da Fortuna: ${formatAspectList(aspectsToPoint(chart, "Parte da Fortuna", fortune.longitude))}`);
  }
  report.push("");

  report.push("10. RECEPÇÕES");
  report.push("10.1 Recepção entre significadores");
  for (let i = 0; i < relationPlanets.length; i += 1) {
    for (let j = i + 1; j < relationPlanets.length; j += 1) {
      report.push(pairReception(relationPlanets[i], relationPlanets[j], sect));
    }
  }
  report.push("10.2 Rede de recepções do mapa");
  const network = traditionalPlanets.flatMap((receiver) =>
    traditionalPlanets.flatMap((guest) => {
      if (receiver.type === guest.type) return [];
      const categories = receptionsFor(receiver.name, guest.longitudeRaw, sect);
      return categories.length > 0
        ? [`${receiver.name} recebe ${guest.name}: ${categories.join(", ")}`]
        : [];
    })
  );
  report.push(network.join("\n") || "nenhuma recepção relevante por dignidade essencial");
  report.push(
    `cadeia dispositória: ${traditionalPlanets
      .map((item) => `${item.name}: ${chain(chart, item.longitudeRaw).text}`)
      .join("; ")}`
  );
  report.push(
    `recepções envolvendo Lua: ${
      moon
        ? traditionalPlanets
            .filter((item) => item.type !== "moon")
            .map((item) => pairReception(moon, item, sect))
            .join(" | ")
        : "Lua não calculada"
    }`
  );
  report.push(
    `recepções envolvendo regente do Ascendente: ${
      ascRuler
        ? traditionalPlanets
            .filter((item) => item.type !== ascRuler.type)
            .map((item) => pairReception(ascRuler, item, sect))
            .join(" | ")
        : "não encontrado"
    }`
  );
  report.push(
    `recepções envolvendo regente do evento: ${
      topicRuler
        ? traditionalPlanets
            .filter((item) => item.type !== topicRuler.type)
            .map((item) => pairReception(topicRuler, item, sect))
            .join(" | ")
        : "não encontrado"
    }`
  );
  report.push("");

  report.push("11. DISPOSITORES E CADEIAS DISPOSITÓRIAS");
  traditionalPlanets.forEach((item) => {
    const itemChain = chain(chart, item.longitudeRaw);
    report.push(
      `${item.name}: dispositor por signo ${itemChain.first}; dispositor do dispositor ${itemChain.second}; cadeia final ${itemChain.text}; encerramento em planeta final? ${yn(
        !itemChain.closed && !itemChain.noExit
      )}; recepção mútua dispositória? não calculada; circuito fechado? ${yn(
        itemChain.closed
      )}; planeta sem saída? ${yn(itemChain.noExit)}`
    );
  });
  report.push(`dispositor final do Ascendente: ${chain(chart, asc).final}`);
  report.push(`dispositor final da Lua: ${moon ? chain(chart, moon.longitudeRaw).final : "Lua não calculada"}`);
  report.push(
    `dispositor final do regente do evento: ${
      topicRuler ? chain(chart, topicRuler.longitudeRaw).final : "não encontrado"
    }`
  );
  report.push(`dispositor final da Parte da Fortuna: ${fortune ? chain(chart, fortune.longitude).final : "não calculada"}`);
  report.push("");

  report.push("12. CASAS — ANÁLISE ESTRUTURAL COMPLETA");
  for (let house = 1; house <= 12; house += 1) {
    report.push(houseSection(chart, house, sect));
    report.push("");
  }

  report.push("13. CÚSPIDES E GRAUS SENSÍVEIS");
  report.push(sensitivePoints.map((point) => pointSection(chart, point.name, point.longitude)).join("\n\n"));
  report.push("");

  report.push("14. PARTES ÁRABES");
  report.push("14.1 Partes essenciais");
  chartLots.forEach((entry) => {
    const lotRulerName = rulerOf(entry.longitude);
    const lotRuler = getPlanetByName(chart, lotRulerName);
    report.push(entry.label);
    report.push(`fórmula usada: ${entry.formulaDescription}`);
    report.push(`valor em signo e grau: ${lon(entry.longitude)}`);
    report.push(`casa: ${houseOf(chart, entry.longitude)}`);
    report.push(`regente: ${lotRulerName}`);
    report.push(`aspectos recebidos: ${formatAspectList(aspectsToPoint(chart, entry.label, entry.longitude))}`);
    report.push(
      `recepções do regente: ${
        lotRuler
          ? traditionalPlanets
              .filter((item) => item.type !== lotRuler.type)
              .map((item) => `${item.name}: ${receptionText(lotRuler, item, sect)}`)
              .join("; ")
          : "regente não encontrado"
      }`
    );
    report.push(
      `conjunções com planetas, cúspides, estrelas fixas, nodos: ${[
        ...conjunctions(chart, entry.longitude),
        ...fixedStars(chart, entry.label, entry.longitude),
        ...nodes(chart, entry.longitude),
      ].join("; ") || "nenhuma"}`
    );
  });
  report.push("Partes condicionais: Parte do Casamento, Comércio, Viagem, Doença e Litígio não calculadas neste módulo.");
  report.push("");

  report.push("15. ESTRELAS FIXAS");
  const starLines = [
    ...reportPlanets.flatMap((item) => fixedStars(chart, item.name, item.longitudeRaw)),
    ...sensitivePoints.flatMap((point) => fixedStars(chart, point.name, point.longitude)),
    ...(fortune ? fixedStars(chart, "Parte da Fortuna", fortune.longitude) : []),
  ];
  report.push(starLines.join("\n") || "nenhuma conjunção próxima por orbe de 2° nos pontos principais");
  report.push("");

  report.push("16. NODOS LUNARES");
  report.push(`Nodo Norte: ${northNode ? `${lon(northNode.longitudeRaw)}, Casa ${houseOf(chart, northNode.longitudeRaw)}` : "não calculado"}`);
  report.push(`Nodo Sul: ${southNode ? `${lon(southNode.longitudeRaw)}, Casa ${houseOf(chart, southNode.longitudeRaw)}` : "não calculado"}`);
  report.push(
    `conjunções com planetas: ${traditionalPlanets
      .flatMap((item) => nodes(chart, item.longitudeRaw).map((node) => `${node} com ${item.name}`))
      .join("; ") || "nenhuma"}`
  );
  report.push(
    `conjunções com cúspides: ${chart.housesData.house
      .flatMap((cusp, index) => nodes(chart, cusp).map((node) => `${node} com ${houseName(index + 1)}`))
      .join("; ") || "nenhuma"}`
  );
  report.push(
    `conjunções com partes árabes: ${chartLots
      .flatMap((entry) => nodes(chart, entry.longitude).map((node) => `${node} com ${entry.label}`))
      .join("; ") || "nenhuma"}`
  );
  report.push(`conjunções com a Lua: ${moon ? nodes(chart, moon.longitudeRaw).join("; ") || "nenhuma" : "Lua não calculada"}`);
  report.push(
    `conjunções com regentes principais: ${[ascRuler, topicRuler]
      .filter((item): item is Planet => Boolean(item))
      .flatMap((item) => nodes(chart, item.longitudeRaw).map((node) => `${node} com ${item.name}`))
      .join("; ") || "nenhuma"}`
  );
  report.push("");

  report.push("17. ANTÍSCIA E CONTRA-ANTÍSCIA");
  reportPlanets.forEach((item) => {
    report.push(
      `${item.name}: posição antíscia ${lon(antiscion(item.longitudeRaw))}; posição contra-antíscia ${lon(
        contraAntiscion(item.longitudeRaw)
      )}; conjunções com planetas/cúspides/Parte da Fortuna/nodos/pontos principais: ${
        antiscionHits(chart, item.longitudeRaw).join("; ") || "nenhuma"
      }`
    );
  });
  report.push(`antíscia do regente do Ascendente: ${ascRuler ? lon(antiscion(ascRuler.longitudeRaw)) : "não encontrado"}`);
  report.push(`antíscia do regente do evento: ${topicRuler ? lon(antiscion(topicRuler.longitudeRaw)) : "não encontrado"}`);
  report.push(`antíscia da Lua: ${moon ? lon(antiscion(moon.longitudeRaw)) : "Lua não calculada"}`);
  report.push("");

  report.push("18. IMPEDIMENTOS E MECÂNICAS TÉCNICAS");
  report.push(`Lua via combusta: ${moon ? yn(isViaCombusta(moon.longitudeRaw)) : "Lua não calculada"}`);
  report.push(
    `Lua vazia de curso: ${
      moon ? yn(timedAspects(moon, traditionalPlanets, "next", 30, true).length === 0) : "Lua não calculada"
    }`
  );
  report.push(
    `maléficos em ângulos: ${getPlanets(chart)
      .filter(isMalefic)
      .filter((item) => angularConjunctions(chart, item) !== "não")
      .map((item) => `${item.name}: ${angularConjunctions(chart, item)}`)
      .join("; ") || "nenhum"}`
  );
  report.push(
    `maléficos em conjunção a significadores principais: ${pointHits(
      chart,
      [
        ...(ascRuler ? [{ name: "regente do Asc", longitude: ascRuler.longitudeRaw }] : []),
        ...(topicRuler ? [{ name: "regente do evento", longitude: topicRuler.longitudeRaw }] : []),
        ...(moon ? [{ name: "Lua", longitude: moon.longitudeRaw }] : []),
      ],
      isMalefic
    )}`
  );
  report.push(
    `proibição: ${
      moon ? prohibitionText(moon, traditionalPlanets.filter((item) => item.type !== "moon")) : "Lua não calculada"
    }`
  );
  report.push(
    `frustração: ${
      moon ? frustrationText(moon, traditionalPlanets.filter((item) => item.type !== "moon")) : "Lua não calculada"
    }`
  );
  report.push(
    `recoleção: ${topicRuler ? collectionOfLightText(topicRuler, traditionalPlanets) : "regente do tema não encontrado"}`
  );
  report.push(
    `tradução de luz: ${moon ? translationOfLightText(moon, traditionalPlanets.filter((item) => item.type !== "moon")) : "Lua não calculada"}`
  );
  report.push(
    `coleção de luz: ${topicRuler ? collectionOfLightText(topicRuler, traditionalPlanets) : "regente do tema não encontrado"}`
  );
  report.push(
    `abscisão: ${moon ? abscissionText(moon, traditionalPlanets.filter((item) => item.type !== "moon")) : "Lua não calculada"}`
  );
  report.push(
    `impedimento por combustão: ${traditionalPlanets
      .filter((item) => sunCondition(item, sun) === "combusto")
      .map((item) => item.name)
      .join(", ") || "nenhum"}`
  );
  report.push(
    `impedimento por retrogradação: ${traditionalPlanets
      .filter((item) => item.isRetrograde)
      .map((item) => item.name)
      .join(", ") || "nenhum"}`
  );
  report.push(
    `impedimento por mudança de signo antes da perfeição: ${
      moon
        ? signChangeBeforePerfection(
            moon,
            timedAspects(moon, traditionalPlanets, "next", 30, true)[0]
          )
        : "Lua não calculada"
    }`
  );
  report.push("impedimento por mudança de casa: calculado indiretamente por casa/cadência do significador; trânsito de cúspide futuro não integrado");
  report.push(
    `impedimento por planeta intermediário: ${
      moon ? prohibitionText(moon, traditionalPlanets.filter((item) => item.type !== "moon")) : "Lua não calculada"
    }`
  );
  report.push(
    `perfeição sem recepção: ${
      moon && timedAspects(moon, traditionalPlanets, "next", 30, true)[0]
        ? pairReception(moon, timedAspects(moon, traditionalPlanets, "next", 30, true)[0].planet, sect).includes("não;")
          ? "possível na próxima aplicação lunar; conferir seção 8"
          : "não na próxima aplicação lunar"
        : "sem próxima aplicação lunar"
    }`
  );
  report.push("recepção sem aspecto: conferir rede de recepções na seção 10; o sistema lista recepções independentes do aspecto");
  report.push("");

  report.push("19. RELAÇÃO ENTRE SIGNIFICADORES");
  for (let i = 0; i < relationPlanets.length; i += 1) {
    for (let j = i + 1; j < relationPlanets.length; j += 1) {
      const a = relationPlanets[i];
      const b = relationPlanets[j];
      const aspect = resolveAspect(
        { name: a.name, longitude: a.longitudeRaw, speed: a.longitudeSpeed },
        { name: b.name, longitude: b.longitudeRaw, speed: b.longitudeSpeed }
      );
      report.push(`${a.name} / ${b.name}`);
      report.push(
        `aspecto entre eles: ${
          aspect
            ? `${aspect.label}; ${aspect.applying ? "aplicativo" : "separativo"}; orbe ${orb(aspect.orb)}`
            : "não por orbe tradicional"
        }`
      );
      report.push(`recepção: ${pairReception(a, b, sect)}`);
      report.push(`dispositores: ${a.name}: ${chain(chart, a.longitudeRaw).text}; ${b.name}: ${chain(chart, b.longitudeRaw).text}`);
      report.push(`antíscia: ${a.name} ${lon(antiscion(a.longitudeRaw))}; ${b.name} ${lon(antiscion(b.longitudeRaw))}`);
      report.push(`impedimentos: ${a.name}: ${impedimentText(chart, a, sect)} | ${b.name}: ${impedimentText(chart, b, sect)}`);
      report.push(`mudança iminente de signo: ${a.name} em ${n(timeToLeaveSign(a), 2)} dias; ${b.name} em ${n(timeToLeaveSign(b), 2)} dias`);
      report.push(`mudança iminente de casa: casa atual ${a.name} ${houseOf(chart, a.longitudeRaw)}; ${b.name} ${houseOf(chart, b.longitudeRaw)}; trânsito futuro por cúspide não integrado`);
      report.push(`estado cósmico comparado: ${conditionLine(chart, a, sect)} | ${conditionLine(chart, b, sect)}`);
      report.push("");
    }
  }

  report.push("20. CRONOLOGIA TÉCNICA DO MAPA");
  report.push(`próxima mudança de signo da Lua: ${moon ? `${n(timeToLeaveSign(moon), 2)} dias` : "Lua não calculada"}`);
  report.push(`próximo aspecto da Lua: ${moon ? adjacentAspect(moon, traditionalPlanets, "next") : "Lua não calculada"}`);
  report.push(`próxima mudança de signo do regente do evento: ${topicRuler ? `${n(timeToLeaveSign(topicRuler), 2)} dias` : "não encontrado"}`);
  report.push(`próximo aspecto do regente do evento: ${topicRuler ? adjacentAspect(topicRuler, traditionalPlanets, "next", 60) : "não encontrado"}`);
  report.push(`próxima mudança de signo do regente do Ascendente: ${ascRuler ? `${n(timeToLeaveSign(ascRuler), 2)} dias` : "não encontrado"}`);
  report.push(
    `próximos contatos com cúspides relevantes: ${sensitivePoints
      .map((point) => `${point.name}: ${formatAspectList(aspectsToPoint(chart, point.name, point.longitude))}`)
      .join(" | ")}`
  );
  report.push(
    `próxima conjunção com ângulos: ${[ascRuler, topicRuler, moon]
      .filter((item): item is Planet => Boolean(item))
      .map((item) => {
        const hits = [asc, desc, mc, ic]
          .flatMap((point, index) => {
            const pointOrb = distance(point, item.longitudeRaw);
            return pointOrb <= ORB
              ? [`${["ASC", "DSC", "MC", "IC"][index]} (${orb(pointOrb)})`]
              : [];
          })
          .join("; ");
        return `${item.name}: ${hits || "nenhuma"}`;
      })
      .join(" | ")}`
  );
  report.push(
    `próximo contato com nodo, estrela fixa ou parte árabe relevante: ${[ascRuler, topicRuler, moon]
      .filter((item): item is Planet => Boolean(item))
      .map(
        (item) =>
          `${item.name}: nodos ${nodes(chart, item.longitudeRaw).join("; ") || "nenhum"}; estrelas ${fixedText(
            fixedStars(chart, item.name, item.longitudeRaw)
          )}`
      )
      .join(" | ")}`
  );
  report.push("");

  report.push("21. TABELA-SÍNTESE DOS PONTOS PRINCIPAIS");
  report.push("| Elemento | Signo/Grau | Casa | Dignidade Essencial | Dignidade Acidental | Estado | Próximo Aspecto | Recepção |");
  report.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
  report.push(summaryRow(chart, "Ascendente", asc, undefined, sect));
  if (ascRuler) report.push(summaryRow(chart, "regente do Ascendente", ascRuler.longitudeRaw, ascRuler, sect));
  if (moon) report.push(summaryRow(chart, "Lua", moon.longitudeRaw, moon, sect));
  if (topicRuler) report.push(summaryRow(chart, "regente do tema", topicRuler.longitudeRaw, topicRuler, sect));
  if (fortune) report.push(summaryRow(chart, "Parte da Fortuna", fortune.longitude, undefined, sect));
  secondaryHouses.forEach((house) => {
    const item = getPlanetByName(chart, rulerOf(chart.housesData.house[house - 1]));
    if (item) report.push(summaryRow(chart, `regente secundário ${houseName(house)}`, item.longitudeRaw, item, sect));
  });
  if (northNode) report.push(summaryRow(chart, "Nodo Norte", northNode.longitudeRaw, northNode, sect));
  if (southNode) report.push(summaryRow(chart, "Nodo Sul", southNode.longitudeRaw, southNode, sect));
  chartLots.forEach((entry) => {
    report.push(summaryRow(chart, entry.label, entry.longitude, undefined, sect));
  });

  return report.join("\n");
}

/*

  report.push("4. SIGNIFICADORES PRINCIPAIS");
  report.push("4.1 Significador do agente");
  report.push(`Ascendente: ${lon(asc)}`);
  report.push(`Regente do Ascendente: ${ascRulerName}`);
  report.push(
    `Estado celeste do regente: ${
      ascRuler ? dignity(ascRuler.longitudeRaw, ascRuler.name, sect).condition : "não encontrado"
    }`
  );
  report.push(
    `Estado terrestre do regente: ${
      ascRuler
        ? `Casa ${houseOf(chart, ascRuler.longitudeRaw)}, ${
            HOUSE_TYPE[houseOf(chart, ascRuler.longitudeRaw) - 1]
          }`
        : "não encontrado"
    }`
  );
  report.push("4.2 Significador do evento");
  report.push(`Casa do tema: ${houseName(topicHouse)}`);
  report.push(`Regente da casa: ${topicRulerName}`);
  report.push(
    `Estado celeste do regente: ${
      topicRuler
        ? dignity(topicRuler.longitudeRaw, topicRuler.name, sect).condition
        : "não encontrado"
    }`
  );
  report.push(
    `Estado terrestre do regente: ${
      topicRuler
        ? `Casa ${houseOf(chart, topicRuler.longitudeRaw)}, ${
            HOUSE_TYPE[houseOf(chart, topicRuler.longitudeRaw) - 1]
          }`
        : "não encontrado"
    }`
  );
  report.push("4.3 Significadores naturais");
  traditionalPlanets.forEach((item) => {
    report.push(
      `${item.name}: por que relevante: ${NATURAL_NOTES[item.name]}; posição zodiacal: ${lon(
        item.longitudeRaw
      )}; casa: ${houseOf(chart, item.longitudeRaw)}; dignidades: ${
        dignity(item.longitudeRaw, item.name, sect).condition
      }; aspectos: ${formatAspectList(aspectsToPlanet(chart, item))}; recepções: ${traditionalPlanets
        .filter((other) => other.type !== item.type)
        .map((other) => `${other.name}: ${receptionText(item, other, sect)}`)
        .join("; ")}`
    );
  });
  report.push("");

  report.push("5. POSIÇÕES PLANETÁRIAS COMPLETAS");
  reportPlanets.forEach((item) => {
    const d = dignity(item.longitudeRaw, item.name, sect);
    const h = houseOf(chart, item.longitudeRaw);
    report.push(
      `${item.name}: signo ${SIGNS[signIdx(item.longitudeRaw)]}; grau ${lon(
        item.longitudeRaw
      )}; minuto incluído no grau; casa ${h}; movimento ${motion(
        item
      )}; velocidade ${signed(item.longitudeSpeed)}°/dia; latitude celeste ${signed(
        item.latitude
      )}°; declinação ${signed(item.declination)}°; ${solarPhase(
        item,
        sun
      )}; visível/invisível: ${visibility(item, sun)}; combusto/sob raios/livre/cazimi: ${sunCondition(
        item,
        sun
      )}; dignidade essencial ${d.condition}; dignidade acidental ${
        HOUSE_TYPE[h - 1] ?? "não classificada"
      }; dispositor por signo ${d.domicile}; dispositor por exaltação ${
        d.exaltation
      }; dispositor por triplicidade ${d.triplicity}; dispositor por termo ${
        d.term
      }; dispositor por face ${d.face}`
    );
  });
  report.push("");

  report.push("6. DIGNIDADES ESSENCIAIS COMPLETAS");
  traditionalPlanets.forEach((item) => {
    const d = dignity(item.longitudeRaw, item.name, sect);
    report.push(`${item.name} em ${SIGNS[signIdx(item.longitudeRaw)]}`);
    report.push(`domicílio: ${yn(d.domicileOk)}`);
    report.push(`exaltação: ${yn(d.exaltationOk)}`);
    report.push(`triplicidade: ${yn(d.triplicityOk)}`);
    report.push(`termo: ${d.term}`);
    report.push(`face: ${d.face}`);
    report.push(`condição: ${d.condition}`);
  });
  report.push("");

  report.push("7. DIGNIDADES ACIDENTAIS COMPLETAS");
  traditionalPlanets.forEach((item) => {
    const h = houseOf(chart, item.longitudeRaw);
    const angularConjunctions = [asc, desc, mc, ic]
      .flatMap((point, index) => {
        const pointOrb = distance(point, item.longitudeRaw);
        return pointOrb <= ORB
          ? [`${["ASC", "DSC", "MC", "IC"][index]} (${orb(pointOrb)})`]
          : [];
      })
      .join("; ");
    report.push(
      `${item.name}: casa angular/sucedente/cadente: ${
        HOUSE_TYPE[h - 1] ?? "não classificada"
      }; força por casa: ${HOUSE_SCORES[h - 1] ?? 0}; direto/retrógrado: ${motion(
        item
      )}; rápido/lento: ${speed(item)}; combusto/sob raios/livre/cazimi: ${sunCondition(
        item,
        sun
      )}; em alegria? ${yn(JUBILEE_HOUSE[item.name] === h)}; ${sectStatus(
        item,
        sect
      )}; ${solarPhase(item, sun)}; conjunto a estrela fixa? ${fixedText(
        fixedStars(chart, item.name, item.longitudeRaw)
      )}; conjunto a nodo? ${nodes(chart, item.longitudeRaw).join("; ") || "não"}; conjunto a cúspide angular? ${
        angularConjunctions || "não"
      }; sitiado? não identificado; besiegement? não identificado; impedido? não identificado; frustrado? não identificado; recoleção? não identificado; transferência de luz? não identificada; proibição? não identificada; abscisão? não identificada`
    );
  });
  report.push("");

  report.push("8. A LUA — BLOCO COMPLETO");
  if (moon) {
    const d = dignity(moon.longitudeRaw, moon.name, sect);
    report.push("8.1 Estado da Lua");
    report.push(`signo: ${SIGNS[signIdx(moon.longitudeRaw)]}`);
    report.push(`grau: ${lon(moon.longitudeRaw)}`);
    report.push(`casa: ${houseOf(chart, moon.longitudeRaw)}`);
    report.push(`dignidade essencial: ${d.condition}`);
    report.push(`dignidade acidental: ${HOUSE_TYPE[houseOf(chart, moon.longitudeRaw) - 1]}`);
    report.push(`velocidade: ${signed(moon.longitudeSpeed)}°/dia (${speed(moon)})`);
    report.push(`fase: ${lunar.phase}; iluminação ${n(lunar.illumination, 1)}%`);
    report.push(`visibilidade: ${visibility(moon, sun)}`);
    report.push(`secto: ${sectStatus(moon, sect)}`);
    report.push(
      `dispositores: signo ${d.domicile}; exaltação ${d.exaltation}; triplicidade ${d.triplicity}; termo ${d.term}; face ${d.face}`
    );
    report.push("8.2 Aplicações e separações da Lua");
    report.push(`último aspecto separado: ${adjacentAspect(moon, traditionalPlanets, "last")}`);
    report.push(`próximo aspecto aplicativo: ${adjacentAspect(moon, traditionalPlanets, "next")}`);
    report.push(`sequência de próximos aspectos: ${nextAspectSequence(moon, traditionalPlanets)}`);
    report.push("tipo de aspecto / orbe / perfeição por signo / perfeição por grau: listados nas linhas acima");
    report.push("impedimento? não identificado pelo critério automático");
    report.push("proibição? não identificada");
    report.push("frustração? não identificada");
    report.push("abscisão? não identificada");
    report.push("8.3 Curso da Lua");
    const nextBeforeSignChange = adjacentAspect(moon, traditionalPlanets, "next", 30, true);
    report.push(`VOC: ${nextBeforeSignChange === "não detectado" ? "sim" : "não"}`);
    report.push("critério usado para VOC: aspecto ptolomaico aplicativo antes de a Lua sair do signo atual");
    report.push(`observação técnica do critério: ${nextBeforeSignChange}`);
    report.push("8.4 Lua e recepções");
    report.push(
      `quem recebe a Lua: ${traditionalPlanets
        .map((item) => `${item.name}: ${receptionsFor(item.name, moon.longitudeRaw, sect).join(", ") || "não"}`)
        .join("; ")}`
    );
    report.push(
      `quem a Lua recebe: ${traditionalPlanets
        .filter((item) => item.type !== "moon")
        .map((item) => `${item.name}: ${receptionsFor("Lua", item.longitudeRaw, sect).join(", ") || "não"}`)
        .join("; ")}`
    );
  report.push("recepção por: domicílio, exaltação, triplicidade, termo e face conforme listado acima");
  } else {
    report.push("Lua não calculada");
  }
  report.push("");
*/
