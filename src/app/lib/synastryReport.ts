import { AspectType } from "@/interfaces/AstroChartInterfaces";
import { BirthChart, FixedStarMatch, Planet, PlanetType } from "@/interfaces/BirthChartInterfaces";
import {
  getAbsoluteAngularDistance,
  getAspectAngleFromType,
  getTraditionalAspectOrbFromLongitudes,
  isApplyingByMotion,
  normalizeLongitude,
  TRADITIONAL_FIXED_ORB_DEGREES,
} from "./aspectDynamics";
import { formatDegrees, getAlmuten, getHouseIndex, getSect } from "./traditionalCalculations";
import {
  AVERAGE_DAILY_SPEED,
  DETRIMENT,
  DOMICILE_RULER,
  EGYPTIAN_TERMS,
  EXALTATION,
  FACES,
  FALL,
  HOUSE_SCORES,
  HOUSE_TYPE,
  JUBILEE_HOUSE,
  SIGN_ELEMENT,
  SIGNS,
  TRIPLICITY_RULERS,
} from "./traditionalTables";
import { calculateTemperament } from "./traditionalTemperament";
import { calculateArabicLots, DEFAULT_ARABIC_PARTS_MODE } from "./arabicLots";
import { calculateFixedStarMatches } from "./fixedStars";

export type SynastryMode = "frawley" | "expanded";

export interface SynastryReportOptions {
  chartA: BirthChart;
  chartB: BirthChart;
  nameA?: string;
  nameB?: string;
  mode?: SynastryMode;
}

export interface SynastryPositionRow {
  planet: string;
  sign: string;
  degree: string;
  house: string;
  motion: string;
}

export interface SynastryEssentialRow {
  planet: string;
  domicile: string;
  exaltation: string;
  triplicity: string;
  term: string;
  face: string;
  score: number;
  state: string;
}

export interface SynastryAccidentalRow {
  planet: string;
  house: string;
  houseType: string;
  speed: string;
  motion: string;
  solarCondition: string;
  latitude: string;
  receivedAspects: string;
  score: number;
  state: string;
}

export interface SynastryOverlayRow {
  planet: string;
  position: string;
  house: string;
}

export interface SynastryHouseCuspRow {
  house: number;
  label?: string;
  position: string;
  almuten: string;
  antiscion: string;
}

export interface SynastryAspectRow {
  planetA: string;
  aspect: AspectType;
  aspectLabel: string;
  planetB: string;
  orb: number;
  orbLabel: string;
  state: string;
  hierarchy: string;
  includesOuterPoint: boolean;
}

export interface SynastryReceptionRow {
  pair: string;
  planetASignRuler: string;
  planetBSignRuler: string;
  aReceivesB: string;
  bReceivesA: string;
  aStrength: string;
  bStrength: string;
  mutual: boolean;
}

export interface SynastrySignificatorRow {
  owner: "A" | "B";
  role: string;
  planet: string;
  position: string;
  house: string;
}

export interface SynastryConditionRow {
  owner: "A" | "B";
  role: string;
  planet: string;
  essential: string;
  accidental: string;
  receivesCounterpart: string;
  aspectWithCounterpart: string;
}

export interface SynastryMoonRow {
  owner: "A" | "B";
  position: string;
  house: string;
  dignity: string;
  lastAspect: string;
  nextAspect: string;
  nextCrossApplication: string;
  crossConnections: string;
  voidOfCourse: string;
  relationToVenusMars: string;
}

export interface SynastryAntisciaRow {
  planetA: string;
  antiscion: string;
  planetB: string;
  orbLabel: string;
  orb: number;
}

export interface SynastryDispositorRow {
  owner: "A" | "B";
  planet: string;
  dispositor: string;
  chain: string;
}

export interface SynastryArabicPartRow {
  owner: "A" | "B";
  name: string;
  planet?: PlanetType;
  position: string;
  house: string;
  formula: string;
  almuten: string;
  antiscion: string;
  crossAspects: string;
}

export interface SynastryFixedStarRow {
  owner: "A" | "B";
  pointName: string;
  pointPlanetType?: PlanetType;
  starName: string;
  starLongitudeLabel: string;
  orbLabel: string;
  nature: string;
  isRelevant: boolean;
}

export interface SynastryDissociatedAspectRow {
  planetA: string;
  planetB: string;
  aspect: AspectType;
  aspectLabel: string;
  orbLabel: string;
  relationBySign: string;
}

export interface SynastryTechnicalData {
  nameA: string;
  nameB: string;
  metaA: string;
  metaB: string;
  temperamentA: string;
  temperamentB: string;
  mode: SynastryMode;
  sectA: "Diurno" | "Noturno";
  sectB: "Diurno" | "Noturno";
  positionsA: SynastryPositionRow[];
  positionsB: SynastryPositionRow[];
  essentialA: SynastryEssentialRow[];
  essentialB: SynastryEssentialRow[];
  accidentalA: SynastryAccidentalRow[];
  accidentalB: SynastryAccidentalRow[];
  houseCuspsA: SynastryHouseCuspRow[];
  houseCuspsB: SynastryHouseCuspRow[];
  significatorsA: SynastrySignificatorRow[];
  significatorsB: SynastrySignificatorRow[];
  overlayAToB: SynastryOverlayRow[];
  overlayBToA: SynastryOverlayRow[];
  aspects: SynastryAspectRow[];
  receptions: SynastryReceptionRow[];
  conditions: SynastryConditionRow[];
  moons: SynastryMoonRow[];
  antiscia: SynastryAntisciaRow[];
  arabicPartsA: SynastryArabicPartRow[];
  arabicPartsB: SynastryArabicPartRow[];
  fixedStarsA: SynastryFixedStarRow[];
  fixedStarsB: SynastryFixedStarRow[];
  dissociatedAspects: SynastryDissociatedAspectRow[];
  dispositors: SynastryDispositorRow[];
  almutenRelationship: {
    axisWinner: string;
    axisScores: string;
    venusMars: string;
  };
  summary: {
    totalMajorAspects: number;
    mutualReceptions: number;
    dominantPlanets: string;
    debilitatedPlanets: string;
    venusMarsStrength: string;
    applyingAspects: number;
    separatingAspects: number;
    strongReceptions: number;
    mediumReceptions: number;
    weakReceptions: number;
  };
}

const TRADITIONAL_PLANET_TYPES: PlanetType[] = [
  "sun",
  "moon",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
];

const OUTER_POINT_TYPES: PlanetType[] = ["uranus", "neptune", "pluto"];
const RELATIONAL_POINT_TYPES: PlanetType[] = [
  ...TRADITIONAL_PLANET_TYPES,
  ...OUTER_POINT_TYPES,
];

const ASPECT_TYPES: AspectType[] = [
  "conjunction",
  "sextile",
  "square",
  "trine",
  "opposition",
];

const ASPECT_LABELS: Record<AspectType, string> = {
  conjunction: "conjunção",
  sextile: "sextil",
  square: "quadratura",
  trine: "trígono",
  opposition: "oposição",
};

const TRADITIONAL_PLANET_NAMES = [
  "Sol",
  "Lua",
  "Mercúrio",
  "Vênus",
  "Marte",
  "Júpiter",
  "Saturno",
];

const SOLAR_PROXIMITY_TYPES = new Set<PlanetType>([
  "moon",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
]);

const CAZIMI_ORB_DEGREES = 17.5 / 60;
const COMBUSTION_ORB_DEGREES = 8.5;
const SUN_BEAMS_ORB_DEGREES = 17;
const RETROGRADE_SPEED_EPSILON = 1e-6;
const SEPARATOR = "--------------------------------------------------------------------";

function getChartName(name: string | undefined, fallback: string): string {
  return name?.trim() || fallback;
}

function getTraditionalPlanets(chart: BirthChart): Planet[] {
  return TRADITIONAL_PLANET_TYPES.flatMap((type) => {
    const planet = chart.planets.find((candidate) => candidate.type === type);
    return planet ? [planet] : [];
  });
}

function getRelationalPoints(chart: BirthChart): Planet[] {
  return RELATIONAL_POINT_TYPES.flatMap((type) => {
    const planet = chart.planets.find((candidate) => candidate.type === type);
    return planet ? [planet] : [];
  });
}

function getPlanet(chart: BirthChart, type: PlanetType): Planet | undefined {
  return chart.planets.find((planet) => planet.type === type);
}

function getPlanetByName(chart: BirthChart, name: string): Planet | undefined {
  return chart.planets.find((planet) => planet.name === name);
}

function getSignIndex(longitude: number): number {
  return Math.floor(normalizeLongitude(longitude) / 30) % 12;
}

function getDegreeInSign(longitude: number): number {
  return normalizeLongitude(longitude) % 30;
}

function formatDegreeOnly(longitude: number): string {
  const totalMinutes = Math.round(getDegreeInSign(longitude) * 60);
  const degrees = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${degrees}°${minutes.toString().padStart(2, "0")}'`;
}

function formatOrb(distance: number): string {
  const totalMinutes = Math.round(Math.abs(distance) * 60);
  const degrees = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${degrees}°${minutes.toString().padStart(2, "0")}'`;
}

function formatSignedScore(score: number): string {
  return score > 0 ? `+${score}` : `${score}`;
}

function formatDate(chart: BirthChart): string {
  const { day, month, year, time } = chart.birthDate;
  return `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year} ${formatTime(time)}`;
}

function formatTime(time: string | number | undefined): string {
  const rawTime = `${time ?? ""}`.trim();

  if (rawTime.includes(":")) {
    const [hour = "00", minute = "00"] = rawTime.split(":");
    return `${hour.padStart(2, "0")}:${minute.padStart(2, "0").slice(0, 2)}`;
  }

  const decimal = Number(rawTime);
  if (!Number.isFinite(decimal)) return "00:00";

  const totalMinutes = Math.round(decimal * 60);
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function formatPlace(chart: BirthChart): string {
  const { coordinates } = chart.birthDate;
  if (coordinates.name?.trim()) return coordinates.name.trim();
  return `${coordinates.latitude.toFixed(4)}, ${coordinates.longitude.toFixed(4)}`;
}

function getSectForChart(chart: BirthChart): "Diurno" | "Noturno" {
  const sun = getPlanet(chart, "sun")!;
  return getSect(sun.longitudeRaw, chart.housesData.ascendant, chart.housesData.house);
}

function getHouseLabel(chart: BirthChart, planet: Planet): string {
  return `Casa ${getHouseIndex(planet.longitudeRaw, chart.housesData.house)}`;
}

function getRulerOfSign(signIndex: number): string {
  return DOMICILE_RULER[((signIndex % 12) + 12) % 12];
}

function getHouseRuler(chart: BirthChart, house: number): string {
  const cusp = chart.housesData.house[house - 1] ?? chart.housesData.ascendant;
  return getRulerOfSign(getSignIndex(cusp));
}

function getExaltationRuler(signIndex: number): string {
  return (
    Object.entries(EXALTATION).find(([, exaltedSign]) => exaltedSign === signIndex)?.[0] ??
    "nenhum"
  );
}

function getTermRuler(signIndex: number, degreeInSign: number): string {
  return (
    EGYPTIAN_TERMS[signIndex].find((entry) => degreeInSign < entry.endDeg)?.ruler ??
    "nenhum"
  );
}

function getDignityRulers(longitude: number, sect: "Diurno" | "Noturno") {
  const signIndex = getSignIndex(longitude);
  const degree = getDegreeInSign(longitude);
  const triplicity = TRIPLICITY_RULERS[SIGN_ELEMENT[signIndex]];

  return {
    signIndex,
    sign: SIGNS[signIndex],
    domicile: DOMICILE_RULER[signIndex],
    exaltation: getExaltationRuler(signIndex),
    triplicity: sect === "Diurno" ? triplicity.day : triplicity.night,
    term: getTermRuler(signIndex, degree),
    face: FACES[signIndex][Math.min(2, Math.floor(degree / 10))],
  };
}

function getEssentialScore(planet: Planet, sect: "Diurno" | "Noturno"): number {
  const rulers = getDignityRulers(planet.longitudeRaw, sect);
  let score = 0;

  if (planet.name === rulers.domicile) score += 5;
  if (planet.name === rulers.exaltation) score += 4;
  if (planet.name === rulers.triplicity) score += 3;
  if (planet.name === rulers.term) score += 2;
  if (planet.name === rulers.face) score += 1;
  if (DETRIMENT[planet.name]?.includes(rulers.signIndex)) score -= 5;
  if (FALL[planet.name] === rulers.signIndex) score -= 4;

  return score;
}

function classifyEssential(score: number): string {
  if (score >= 5) return "forte";
  if (score >= 3) return "dignidade substancial";
  if (score === 2) return "dignidade menor";
  if (score < 0) return "debilitado";
  return "peregrino";
}

function classifyAccidental(score: number): string {
  if (score >= 5) return "forte";
  if (score > 0) return "moderado";
  if (score < 0) return "debilitado";
  return "neutro";
}

function getMotion(planet: Planet): string {
  if (planet.isRetrograde || planet.longitudeSpeed < -RETROGRADE_SPEED_EPSILON) {
    return "retrógrado";
  }

  return "direto";
}

function getSpeedLabel(planet: Planet): string {
  const average = AVERAGE_DAILY_SPEED[planet.name];
  if (!average || !Number.isFinite(planet.longitudeSpeed)) return "não calculada";
  if (planet.isRetrograde || planet.longitudeSpeed < -RETROGRADE_SPEED_EPSILON) {
    return "retrógrado";
  }

  return Math.abs(planet.longitudeSpeed) >= average * 0.85 ? "rápido" : "lento";
}

function getSolarCondition(planet: Planet, sun: Planet): string {
  if (planet.type === "sun" || !SOLAR_PROXIMITY_TYPES.has(planet.type)) {
    return "não aplicável";
  }

  const distance = getAbsoluteAngularDistance(planet.longitudeRaw, sun.longitudeRaw);
  const sameSign = getSignIndex(planet.longitudeRaw) === getSignIndex(sun.longitudeRaw);

  if (distance <= CAZIMI_ORB_DEGREES) return `cazimi (${formatOrb(distance)})`;
  if (distance <= COMBUSTION_ORB_DEGREES && sameSign) return `combusto (${formatOrb(distance)})`;
  if (distance <= SUN_BEAMS_ORB_DEGREES) return `sob os raios (${formatOrb(distance)})`;
  if (distance <= COMBUSTION_ORB_DEGREES) return `proximidade solar sem combustão (${formatOrb(distance)})`;

  return "livre";
}

function getOrientationLabel(planet: Planet, sun: Planet): "oriental" | "ocidental" {
  const distanceFromSun = normalizeLongitude(sun.longitudeRaw - planet.longitudeRaw);
  return distanceFromSun < 180 ? "oriental" : "ocidental";
}

function getPreferredOrientation(
  planetName: string,
  sect: "Diurno" | "Noturno",
): "oriental" | "ocidental" | null {
  if (planetName === "Saturno" || planetName === "Júpiter" || planetName === "Marte") return "oriental";
  if (planetName === "Lua" || planetName === "Vênus") return "ocidental";
  if (planetName === "Mercúrio") return sect === "Diurno" ? "oriental" : "ocidental";
  return null;
}

function isPlanetInHalb(
  planet: Planet,
  houseIndex: number,
  sect: "Diurno" | "Noturno",
  sun: Planet,
): boolean {
  const isAboveHorizon = houseIndex >= 7 && houseIndex <= 12;
  const isDiurnalPlanet =
    planet.name === "Mercúrio"
      ? getOrientationLabel(planet, sun) === "oriental"
      : planet.name === "Sol" || planet.name === "Júpiter" || planet.name === "Saturno";
  const shouldBeAboveHorizon = sect === "Diurno" ? isDiurnalPlanet : !isDiurnalPlanet;

  return isAboveHorizon === shouldBeAboveHorizon;
}

function getAccidentalScore(
  planet: Planet,
  chart: BirthChart,
  sect: "Diurno" | "Noturno",
): number {
  const sun = getPlanet(chart, "sun")!;
  const houseIndex = getHouseIndex(planet.longitudeRaw, chart.housesData.house);
  let score = HOUSE_SCORES[houseIndex - 1] ?? 0;

  if (planet.type !== "sun") {
    score += getSpeedLabel(planet) === "rápido" ? 2 : -2;

    const solarDistance = getAbsoluteAngularDistance(planet.longitudeRaw, sun.longitudeRaw);
    const sameSign = getSignIndex(planet.longitudeRaw) === getSignIndex(sun.longitudeRaw);
    if (solarDistance <= CAZIMI_ORB_DEGREES) score += 5;
    else if (solarDistance <= COMBUSTION_ORB_DEGREES && sameSign) score -= 5;
    else if (solarDistance <= SUN_BEAMS_ORB_DEGREES) score -= 4;
    else score += 5;

    const preferred = getPreferredOrientation(planet.name, sect);
    if (preferred) score += getOrientationLabel(planet, sun) === preferred ? 2 : -2;
  }

  if (isPlanetInHalb(planet, houseIndex, sect, sun)) score += 2;

  const joyHouse = JUBILEE_HOUSE[planet.name];
  if (joyHouse === houseIndex) score += 2;
  else if (joyHouse && (((joyHouse + 5) % 12) + 1) === houseIndex) score -= 1;

  return score;
}

function isOuterPoint(planet: Planet): boolean {
  return OUTER_POINT_TYPES.includes(planet.type);
}

function aspectAllowed(first: Planet, second: Planet, aspectType: AspectType): boolean {
  if (!isOuterPoint(first) && !isOuterPoint(second)) return true;
  return aspectType === "conjunction" || aspectType === "opposition";
}

function getAspectBetween(first: Planet, second: Planet): SynastryAspectRow | null {
  const candidates = ASPECT_TYPES.flatMap((aspectType) => {
    if (!aspectAllowed(first, second, aspectType)) return [];

    const orb = getTraditionalAspectOrbFromLongitudes(
      first.longitudeRaw,
      second.longitudeRaw,
      aspectType,
    );

    if (orb > TRADITIONAL_FIXED_ORB_DEGREES) return [];

    return [
      {
        planetA: first.name,
        aspect: aspectType,
        aspectLabel: ASPECT_LABELS[aspectType],
        planetB: second.name,
        orb,
        orbLabel: formatOrb(orb),
        state: isApplyingByMotion({
          firstLongitude: first.longitudeRaw,
          firstSpeed: first.longitudeSpeed,
          secondLongitude: second.longitudeRaw,
          secondSpeed: second.longitudeSpeed,
          aspectAngle: getAspectAngleFromType(aspectType),
        })
          ? "aplicativo"
          : "separativo",
        hierarchy: "não classificado",
        includesOuterPoint: isOuterPoint(first) || isOuterPoint(second),
      } satisfies SynastryAspectRow,
    ];
  });

  candidates.sort((firstCandidate, secondCandidate) => {
    if (firstCandidate.orb !== secondCandidate.orb) return firstCandidate.orb - secondCandidate.orb;
    return getAspectAngleFromType(firstCandidate.aspect) - getAspectAngleFromType(secondCandidate.aspect);
  });

  return candidates[0] ?? null;
}

function buildCrossAspects(chartA: BirthChart, chartB: BirthChart): SynastryAspectRow[] {
  const aspects: SynastryAspectRow[] = [];

  getRelationalPoints(chartA).forEach((planetA) => {
    getRelationalPoints(chartB).forEach((planetB) => {
      const aspect = getAspectBetween(planetA, planetB);
      if (aspect) aspects.push(aspect);
    });
  });

  return aspects.sort((first, second) => first.orb - second.orb);
}

function hasPositiveReception(reception: SynastryReceptionRow | undefined): boolean {
  if (!reception) return false;
  return [reception.aStrength, reception.bStrength].some((strength) =>
    strength === "forte" || strength === "média" || strength === "fraca",
  );
}

function withAspectHierarchy(
  aspects: SynastryAspectRow[],
  receptions: SynastryReceptionRow[],
): SynastryAspectRow[] {
  return aspects.map((aspect) => {
    const reception = receptions.find(
      (candidate) =>
        candidate.pair === `${aspect.planetA} A ${aspect.aspectLabel} ${aspect.planetB} B`,
    );

    if (aspect.state === "separativo") {
      return { ...aspect, hierarchy: "fraco" };
    }

    return {
      ...aspect,
      hierarchy: hasPositiveReception(reception) ? "dominante" : "ok",
    };
  });
}

function buildPositions(chart: BirthChart): SynastryPositionRow[] {
  return getTraditionalPlanets(chart).map((planet) => ({
    planet: planet.name,
    sign: SIGNS[getSignIndex(planet.longitudeRaw)],
    degree: formatDegreeOnly(planet.longitudeRaw),
    house: getHouseLabel(chart, planet),
    motion: getMotion(planet),
  }));
}

function buildEssentialRows(
  chart: BirthChart,
  sect: "Diurno" | "Noturno",
): SynastryEssentialRow[] {
  return getTraditionalPlanets(chart).map((planet) => {
    const rulers = getDignityRulers(planet.longitudeRaw, sect);
    const score = getEssentialScore(planet, sect);

    return {
      planet: planet.name,
      domicile: rulers.domicile,
      exaltation: rulers.exaltation,
      triplicity: rulers.triplicity,
      term: rulers.term,
      face: rulers.face,
      score,
      state: classifyEssential(score),
    };
  });
}

function getReceivedAspectLabels(chart: BirthChart, planet: Planet): string {
  const labels = getTraditionalPlanets(chart)
    .filter((candidate) => candidate.type !== planet.type)
    .flatMap((candidate) => {
      const aspect = getAspectBetween(candidate, planet);
      return aspect ? [`${candidate.name} ${aspect.aspectLabel} (${aspect.orbLabel})`] : [];
    });

  return labels.length > 0 ? labels.join("; ") : "nenhum dentro da orbe";
}

function buildAccidentalRows(
  chart: BirthChart,
  sect: "Diurno" | "Noturno",
): SynastryAccidentalRow[] {
  const sun = getPlanet(chart, "sun")!;

  return getTraditionalPlanets(chart).map((planet) => {
    const houseIndex = getHouseIndex(planet.longitudeRaw, chart.housesData.house);
    const score = getAccidentalScore(planet, chart, sect);

    return {
      planet: planet.name,
      house: `Casa ${houseIndex}`,
      houseType: HOUSE_TYPE[houseIndex - 1] ?? "não calculada",
      speed: getSpeedLabel(planet),
      motion: getMotion(planet),
      solarCondition: getSolarCondition(planet, sun),
      latitude: "não disponível nos dados atuais",
      receivedAspects: getReceivedAspectLabels(chart, planet),
      score,
      state: classifyAccidental(score),
    };
  });
}

function buildOverlayRows(source: BirthChart, target: BirthChart): SynastryOverlayRow[] {
  return getRelationalPoints(source).map((planet) => ({
    planet: planet.name,
    position: formatDegrees(planet.longitudeRaw),
    house: `Casa ${getHouseIndex(planet.longitudeRaw, target.housesData.house)}`,
  }));
}

function getHouseAngleLabel(house: number): string | undefined {
  if (house === 1) return "Ascendente";
  if (house === 4) return "Fundo do Céu";
  if (house === 7) return "Descendente";
  if (house === 10) return "Meio do Céu";
  return undefined;
}

function buildHouseCuspRows(
  chart: BirthChart,
  sect: "Diurno" | "Noturno",
): SynastryHouseCuspRow[] {
  return chart.housesData.house.map((longitude, index) => ({
    house: index + 1,
    label: getHouseAngleLabel(index + 1),
    position: formatDegrees(longitude),
    almuten: getAlmuten(longitude, sect),
    antiscion: formatDegrees(getAntiscionLongitude(longitude)),
  }));
}

function buildSignificators(
  chart: BirthChart,
  owner: "A" | "B",
): SynastrySignificatorRow[] {
  const roles = [
    { role: "Regente do Ascendente (identidade)", planet: getPlanetByName(chart, getHouseRuler(chart, 1)) },
    { role: "Regente da Casa 7 (parceiro)", planet: getPlanetByName(chart, getHouseRuler(chart, 7)) },
    { role: "Vênus (amor/atração)", planet: getPlanet(chart, "venus") },
    { role: "Marte (desejo)", planet: getPlanet(chart, "mars") },
    { role: "Lua (emoção e vínculo)", planet: getPlanet(chart, "moon") },
  ];

  return roles.flatMap(({ role, planet }) => {
    if (!planet) return [];
    return [
      {
        owner,
        role,
        planet: planet.name,
        position: formatDegrees(planet.longitudeRaw),
        house: getHouseLabel(chart, planet),
      },
    ];
  });
}

function getReception(
  receiver: Planet,
  received: Planet,
  receivedSect: "Diurno" | "Noturno",
): { positive: string[]; negative: string[]; label: string } {
  const rulers = getDignityRulers(received.longitudeRaw, receivedSect);
  const positive: string[] = [];
  const negative: string[] = [];

  if (receiver.name === rulers.domicile) positive.push("domicílio");
  if (receiver.name === rulers.exaltation) positive.push("exaltação");
  if (receiver.name === rulers.triplicity) positive.push("triplicidade");
  if (receiver.name === rulers.term) positive.push("termo");
  if (receiver.name === rulers.face) positive.push("face");
  if (DETRIMENT[receiver.name]?.includes(rulers.signIndex)) negative.push("detrimento");
  if (FALL[receiver.name] === rulers.signIndex) negative.push("queda");

  const parts: string[] = [];
  if (positive.length > 0) parts.push(positive.join(", "));
  if (negative.length > 0) parts.push(`debilidade: ${negative.join(", ")}`);

  return {
    positive,
    negative,
    label: parts.length > 0 ? parts.join(" | ") : "não",
  };
}

function classifyReceptionStrength(reception: {
  positive: string[];
  negative: string[];
}): string {
  if (reception.positive.includes("domicílio") || reception.positive.includes("exaltação")) {
    return "forte";
  }

  if (reception.positive.includes("triplicidade")) {
    return "média";
  }

  if (reception.positive.includes("termo") || reception.positive.includes("face")) {
    return "fraca";
  }

  if (reception.negative.length > 0) {
    return "por debilidade";
  }

  return "não";
}

function formatReceptionContext(
  received: Planet,
  receivedOwner: "A" | "B",
  receiver: Planet,
  receiverOwner: "A" | "B",
  reception: { label: string },
): string {
  if (reception.label === "não") return "não";
  return `${received.name} ${receivedOwner} em ${reception.label} de ${receiver.name} ${receiverOwner}`;
}

function buildReceptionRows(
  aspects: SynastryAspectRow[],
  chartA: BirthChart,
  chartB: BirthChart,
  sectA: "Diurno" | "Noturno",
  sectB: "Diurno" | "Noturno",
): SynastryReceptionRow[] {
  return aspects.flatMap((aspect) => {
    const planetA = getPlanetByName(chartA, aspect.planetA);
    const planetB = getPlanetByName(chartB, aspect.planetB);
    if (!planetA || !planetB) return [];

    const aReceivesB = getReception(planetA, planetB, sectB);
    const bReceivesA = getReception(planetB, planetA, sectA);
    const aRulers = getDignityRulers(planetA.longitudeRaw, sectA);
    const bRulers = getDignityRulers(planetB.longitudeRaw, sectB);

    return [
      {
        pair: `${planetA.name} A ${aspect.aspectLabel} ${planetB.name} B`,
        planetASignRuler: `${aRulers.sign} / ${aRulers.domicile}`,
        planetBSignRuler: `${bRulers.sign} / ${bRulers.domicile}`,
        aReceivesB: formatReceptionContext(planetB, "B", planetA, "A", aReceivesB),
        bReceivesA: formatReceptionContext(planetA, "A", planetB, "B", bReceivesA),
        aStrength: classifyReceptionStrength(aReceivesB),
        bStrength: classifyReceptionStrength(bReceivesA),
        mutual: aReceivesB.positive.length > 0 && bReceivesA.positive.length > 0,
      },
    ];
  });
}

function getSignificatorPlanet(chart: BirthChart, role: string): Planet | undefined {
  if (role.startsWith("Regente do Ascendente")) return getPlanetByName(chart, getHouseRuler(chart, 1));
  if (role.startsWith("Regente da Casa 7")) return getPlanetByName(chart, getHouseRuler(chart, 7));
  if (role.startsWith("Vênus")) return getPlanet(chart, "venus");
  if (role.startsWith("Marte")) return getPlanet(chart, "mars");
  return getPlanet(chart, "moon");
}

function buildConditionRows(
  chartA: BirthChart,
  chartB: BirthChart,
  sectA: "Diurno" | "Noturno",
  sectB: "Diurno" | "Noturno",
): SynastryConditionRow[] {
  const roles = [
    "Regente do Ascendente (identidade)",
    "Regente da Casa 7 (parceiro)",
    "Vênus (amor/atração)",
    "Marte (desejo)",
    "Lua (emoção e vínculo)",
  ];
  const rows: SynastryConditionRow[] = [];

  roles.forEach((role) => {
    const planetA = getSignificatorPlanet(chartA, role);
    const planetB = getSignificatorPlanet(chartB, role);
    if (!planetA || !planetB) return;

    const aspect = getAspectBetween(planetA, planetB);
    const receptionA = getReception(planetA, planetB, sectB);
    const receptionB = getReception(planetB, planetA, sectA);
    const essentialA = getEssentialScore(planetA, sectA);
    const essentialB = getEssentialScore(planetB, sectB);
    const accidentalA = getAccidentalScore(planetA, chartA, sectA);
    const accidentalB = getAccidentalScore(planetB, chartB, sectB);

    rows.push({
      owner: "A",
      role,
      planet: planetA.name,
      essential: `${formatSignedScore(essentialA)} (${classifyEssential(essentialA)})`,
      accidental: `${formatSignedScore(accidentalA)} (${classifyAccidental(accidentalA)})`,
      receivesCounterpart: formatReceptionContext(planetB, "B", planetA, "A", receptionA),
      aspectWithCounterpart: aspect ? `${aspect.aspectLabel}, ${aspect.orbLabel}, ${aspect.state}` : "não",
    });
    rows.push({
      owner: "B",
      role,
      planet: planetB.name,
      essential: `${formatSignedScore(essentialB)} (${classifyEssential(essentialB)})`,
      accidental: `${formatSignedScore(accidentalB)} (${classifyAccidental(accidentalB)})`,
      receivesCounterpart: formatReceptionContext(planetA, "A", planetB, "B", receptionB),
      aspectWithCounterpart: aspect ? `${aspect.aspectLabel}, ${aspect.orbLabel}, ${aspect.state}` : "não",
    });
  });

  return rows;
}

function getMoonAspectCandidates(chart: BirthChart) {
  const moon = getPlanet(chart, "moon")!;
  const moonSign = getSignIndex(moon.longitudeRaw);
  const moonDegree = getDegreeInSign(moon.longitudeRaw);
  const planets = getTraditionalPlanets(chart).filter((planet) => planet.type !== "moon");
  const last: { planet: Planet; aspect: AspectType; distance: number }[] = [];
  const next: { planet: Planet; aspect: AspectType; distance: number }[] = [];

  planets.forEach((planet) => {
    ASPECT_TYPES.forEach((aspect) => {
      const angle = getAspectAngleFromType(aspect);
      [normalizeLongitude(planet.longitudeRaw + angle), normalizeLongitude(planet.longitudeRaw - angle)].forEach(
        (exactMoonLongitude) => {
          if (getSignIndex(exactMoonLongitude) !== moonSign) return;

          const exactDegree = getDegreeInSign(exactMoonLongitude);
          if (exactDegree > moonDegree) next.push({ planet, aspect, distance: exactDegree - moonDegree });
          else if (exactDegree < moonDegree) last.push({ planet, aspect, distance: moonDegree - exactDegree });
        },
      );
    });
  });

  last.sort((first, second) => first.distance - second.distance);
  next.sort((first, second) => first.distance - second.distance);

  return { last: last[0], next: next[0] };
}

function formatMoonCandidate(
  candidate: { planet: Planet; aspect: AspectType; distance: number } | undefined,
): string {
  if (!candidate) return "nenhum no signo atual";
  return `${ASPECT_LABELS[candidate.aspect]} ${candidate.planet.name} (${formatOrb(candidate.distance)})`;
}

function formatMoonRelations(
  moon: Planet,
  ownChart: BirthChart,
  otherChart: BirthChart,
): string {
  const pairs = [
    ["Vênus própria", getPlanet(ownChart, "venus")],
    ["Marte próprio", getPlanet(ownChart, "mars")],
    ["Vênus do outro mapa", getPlanet(otherChart, "venus")],
    ["Marte do outro mapa", getPlanet(otherChart, "mars")],
  ] as const;

  return pairs
    .map(([label, planet]) => {
      if (!planet) return `${label}: não calculado`;
      const aspect = getAspectBetween(moon, planet);
      return `${label}: ${
        aspect
          ? `${aspect.aspectLabel}, ${aspect.orbLabel}, ${aspect.state}`
          : "sem aspecto maior dentro da orbe"
      }`;
    })
    .join("; ");
}

function getMoonCrossAspects(moon: Planet, otherChart: BirthChart): SynastryAspectRow[] {
  return getRelationalPoints(otherChart)
    .flatMap((planet) => {
      const aspect = getAspectBetween(moon, planet);
      return aspect ? [aspect] : [];
    })
    .sort((first, second) => first.orb - second.orb);
}

function formatMoonCrossApplication(moon: Planet, otherChart: BirthChart): string {
  const next = getMoonCrossAspects(moon, otherChart).find(
    (aspect) => aspect.state === "aplicativo",
  );

  return next
    ? `${next.aspectLabel} ${next.planetB} (${next.orbLabel})`
    : "sem aplicação ao outro mapa dentro da orbe";
}

function formatMoonCrossConnections(moon: Planet, otherChart: BirthChart): string {
  const connections = getMoonCrossAspects(moon, otherChart);

  return connections.length > 0
    ? connections
        .map((aspect) => `${aspect.planetB}: ${aspect.aspectLabel}, ${aspect.orbLabel}, ${aspect.state}`)
        .join("; ")
    : "sem aspecto maior com planetas do outro mapa";
}

function buildMoonRows(
  chartA: BirthChart,
  chartB: BirthChart,
  sectA: "Diurno" | "Noturno",
  sectB: "Diurno" | "Noturno",
): SynastryMoonRow[] {
  const moonA = getPlanet(chartA, "moon")!;
  const moonB = getPlanet(chartB, "moon")!;
  const movementA = getMoonAspectCandidates(chartA);
  const movementB = getMoonAspectCandidates(chartB);
  const dignityA = getEssentialScore(moonA, sectA);
  const dignityB = getEssentialScore(moonB, sectB);

  return [
    {
      owner: "A",
      position: formatDegrees(moonA.longitudeRaw),
      house: getHouseLabel(chartA, moonA),
      dignity: `${formatSignedScore(dignityA)} (${classifyEssential(dignityA)})`,
      lastAspect: formatMoonCandidate(movementA.last),
      nextAspect: formatMoonCandidate(movementA.next),
      nextCrossApplication: formatMoonCrossApplication(moonA, chartB),
      crossConnections: formatMoonCrossConnections(moonA, chartB),
      voidOfCourse: movementA.next ? "não" : "sim",
      relationToVenusMars: formatMoonRelations(moonA, chartA, chartB),
    },
    {
      owner: "B",
      position: formatDegrees(moonB.longitudeRaw),
      house: getHouseLabel(chartB, moonB),
      dignity: `${formatSignedScore(dignityB)} (${classifyEssential(dignityB)})`,
      lastAspect: formatMoonCandidate(movementB.last),
      nextAspect: formatMoonCandidate(movementB.next),
      nextCrossApplication: formatMoonCrossApplication(moonB, chartA),
      crossConnections: formatMoonCrossConnections(moonB, chartA),
      voidOfCourse: movementB.next ? "não" : "sim",
      relationToVenusMars: formatMoonRelations(moonB, chartB, chartA),
    },
  ];
}

function getAntiscionLongitude(longitude: number): number {
  return normalizeLongitude(540 - longitude);
}

function buildAntisciaRows(chartA: BirthChart, chartB: BirthChart): SynastryAntisciaRow[] {
  const rows: SynastryAntisciaRow[] = [];

  getTraditionalPlanets(chartA).forEach((planetA) => {
    const antiscion = getAntiscionLongitude(planetA.longitudeRaw);
    getTraditionalPlanets(chartB).forEach((planetB) => {
      const orb = getAbsoluteAngularDistance(antiscion, planetB.longitudeRaw);
      if (orb <= TRADITIONAL_FIXED_ORB_DEGREES) {
        rows.push({
          planetA: planetA.name,
          antiscion: formatDegrees(antiscion),
          planetB: planetB.name,
          orbLabel: formatOrb(orb),
          orb,
        });
      }
    });
  });

  return rows.sort((first, second) => first.orb - second.orb);
}

function getAlmutenPointScores(
  longitude: number,
  sect: "Diurno" | "Noturno",
): Record<string, number> {
  const scores = Object.fromEntries(TRADITIONAL_PLANET_NAMES.map((planet) => [planet, 0]));
  const rulers = getDignityRulers(longitude, sect);

  scores[rulers.domicile] += 5;
  if (rulers.exaltation !== "nenhum") scores[rulers.exaltation] += 4;
  scores[rulers.triplicity] += 3;
  scores[rulers.term] += 2;
  scores[rulers.face] += 1;

  return scores;
}

function addScores(target: Record<string, number>, source: Record<string, number>) {
  Object.entries(source).forEach(([planet, score]) => {
    target[planet] = (target[planet] ?? 0) + score;
  });
}

function getCombinedPlanetScore(
  planetName: string,
  chartA: BirthChart,
  chartB: BirthChart,
  sectA: "Diurno" | "Noturno",
  sectB: "Diurno" | "Noturno",
): number {
  const planetA = getPlanetByName(chartA, planetName);
  const planetB = getPlanetByName(chartB, planetName);
  let total = 0;

  if (planetA) total += getEssentialScore(planetA, sectA) + getAccidentalScore(planetA, chartA, sectA);
  if (planetB) total += getEssentialScore(planetB, sectB) + getAccidentalScore(planetB, chartB, sectB);

  return total;
}

function buildAlmutenRelationship(
  chartA: BirthChart,
  chartB: BirthChart,
  sectA: "Diurno" | "Noturno",
  sectB: "Diurno" | "Noturno",
) {
  const scores = Object.fromEntries(TRADITIONAL_PLANET_NAMES.map((planet) => [planet, 0]));
  const points = [
    { longitude: chartA.housesData.ascendant, sect: sectA },
    { longitude: normalizeLongitude(chartA.housesData.ascendant + 180), sect: sectA },
    { longitude: chartB.housesData.ascendant, sect: sectB },
    { longitude: normalizeLongitude(chartB.housesData.ascendant + 180), sect: sectB },
  ];

  points.forEach((point) => addScores(scores, getAlmutenPointScores(point.longitude, point.sect)));

  const sortedScores = Object.entries(scores).sort((first, second) => second[1] - first[1]);
  const winner = sortedScores[0];
  const venusTotal = getCombinedPlanetScore("Vênus", chartA, chartB, sectA, sectB);
  const marsTotal = getCombinedPlanetScore("Marte", chartA, chartB, sectA, sectB);

  return {
    axisWinner: winner ? `${winner[0]} (${formatSignedScore(winner[1])})` : "não calculado",
    axisScores: sortedScores.map(([planet, score]) => `${planet} ${formatSignedScore(score)}`).join("; "),
    venusMars: `Vênus ${formatSignedScore(venusTotal)}; Marte ${formatSignedScore(marsTotal)}; maior pontuação: ${
      venusTotal >= marsTotal ? "Vênus" : "Marte"
    }`,
  };
}

function buildDispositorChain(planet: Planet, chart: BirthChart): string {
  const chain = [planet.name];
  let current = planet;
  const visited = new Set<string>([planet.name]);

  for (let index = 0; index < 12; index += 1) {
    const rulerName = getRulerOfSign(getSignIndex(current.longitudeRaw));
    const ruler = getPlanetByName(chart, rulerName);

    if (!ruler) {
      chain.push(rulerName);
      break;
    }

    chain.push(ruler.name);
    if (visited.has(ruler.name)) break;
    visited.add(ruler.name);
    current = ruler;
  }

  return chain.join(" -> ");
}

function buildDispositorRows(chartA: BirthChart, chartB: BirthChart): SynastryDispositorRow[] {
  const rows: SynastryDispositorRow[] = [];

  ([
    ["A", chartA],
    ["B", chartB],
  ] as const).forEach(([owner, chart]) => {
    const relevantPlanets = new Map<string, Planet>();
    buildSignificators(chart, owner).forEach((row) => {
      const planet = getPlanetByName(chart, row.planet);
      if (planet) relevantPlanets.set(planet.name, planet);
    });

    relevantPlanets.forEach((planet) => {
      const dispositorName = getRulerOfSign(getSignIndex(planet.longitudeRaw));
      rows.push({
        owner,
        planet: planet.name,
        dispositor: dispositorName,
        chain: buildDispositorChain(planet, chart),
      });
    });
  });

  return rows;
}

function buildSummary(
  chartA: BirthChart,
  chartB: BirthChart,
  sectA: "Diurno" | "Noturno",
  sectB: "Diurno" | "Noturno",
  aspects: SynastryAspectRow[],
  receptions: SynastryReceptionRow[],
) {
  const planetTotals = [
    ...getTraditionalPlanets(chartA).map((planet) => ({ label: `${planet.name} A`, planet, chart: chartA, sect: sectA })),
    ...getTraditionalPlanets(chartB).map((planet) => ({ label: `${planet.name} B`, planet, chart: chartB, sect: sectB })),
  ].map((entry) => ({
    label: entry.label,
    total: getEssentialScore(entry.planet, entry.sect) + getAccidentalScore(entry.planet, entry.chart, entry.sect),
    essential: getEssentialScore(entry.planet, entry.sect),
  }));
  const sortedTotals = [...planetTotals].sort((first, second) => second.total - first.total);
  const debilitatedPlanets = planetTotals
    .filter((entry) => entry.essential < 0)
    .map((entry) => `${entry.label} ${formatSignedScore(entry.essential)}`)
    .join("; ");

  return {
    totalMajorAspects: aspects.length,
    mutualReceptions: receptions.filter((reception) => reception.mutual).length,
    dominantPlanets:
      sortedTotals
        .slice(0, 3)
        .map((entry) => `${entry.label} ${formatSignedScore(entry.total)}`)
        .join("; ") || "nenhum",
    debilitatedPlanets: debilitatedPlanets || "nenhum",
    venusMarsStrength: `Vênus ${formatSignedScore(
      getCombinedPlanetScore("Vênus", chartA, chartB, sectA, sectB),
    )}; Marte ${formatSignedScore(getCombinedPlanetScore("Marte", chartA, chartB, sectA, sectB))}`,
    applyingAspects: aspects.filter((aspect) => aspect.state === "aplicativo").length,
    separatingAspects: aspects.filter((aspect) => aspect.state === "separativo").length,
    strongReceptions: receptions.filter((reception) =>
      [reception.aStrength, reception.bStrength].includes("forte"),
    ).length,
    mediumReceptions: receptions.filter((reception) =>
      [reception.aStrength, reception.bStrength].includes("média"),
    ).length,
    weakReceptions: receptions.filter((reception) =>
      [reception.aStrength, reception.bStrength].includes("fraca"),
    ).length,
  };
}

function getPointAspectLabels(longitude: number, otherChart: BirthChart): string {
  const labels = getRelationalPoints(otherChart).flatMap((planet) => {
    const candidates = ASPECT_TYPES.flatMap((aspectType) => {
      if (isOuterPoint(planet) && aspectType !== "conjunction" && aspectType !== "opposition") {
        return [];
      }

      const orb = getTraditionalAspectOrbFromLongitudes(longitude, planet.longitudeRaw, aspectType);
      if (orb > TRADITIONAL_FIXED_ORB_DEGREES) return [];

      return [
        {
          label: `${ASPECT_LABELS[aspectType]} ${planet.name} (${formatOrb(orb)})`,
          orb,
        },
      ];
    });

    candidates.sort((first, second) => first.orb - second.orb);
    return candidates[0] ? [candidates[0]] : [];
  });

  labels.sort((first, second) => first.orb - second.orb);

  return labels.length > 0
    ? labels.map((entry) => entry.label).join("; ")
    : "sem aspecto maior com o outro mapa";
}

function buildMarriageLot(
  chart: BirthChart,
  otherChart: BirthChart,
  sect: "Diurno" | "Noturno",
): SynastryArabicPartRow {
  const ascendant = chart.housesData.ascendant;
  const descendant = normalizeLongitude(ascendant + 180);
  const venus = getPlanet(chart, "venus")!;
  const longitude = normalizeLongitude(ascendant + descendant - venus.longitudeRaw);
  const antiscion = getAntiscionLongitude(longitude);

  return {
    owner: "A",
    name: "Casamento",
    planet: "venus",
    position: formatDegrees(longitude),
    house: `Casa ${getHouseIndex(longitude, chart.housesData.house)}`,
    formula: "ASC + DESC - Vênus",
    almuten: getAlmuten(longitude, sect),
    antiscion: formatDegrees(antiscion),
    crossAspects: getPointAspectLabels(longitude, otherChart),
  };
}

function buildArabicPartRows(
  chart: BirthChart,
  owner: "A" | "B",
  otherChart: BirthChart,
  sect: "Diurno" | "Noturno",
): SynastryArabicPartRow[] {
  const lots = calculateArabicLots(chart, DEFAULT_ARABIC_PARTS_MODE);
  const rows = Object.values(lots).flatMap((part) => {
    if (!part) return [];

    return [
      {
        owner,
        name: part.name,
        planet: part.planet,
        position: formatDegrees(part.longitude),
        house: `Casa ${getHouseIndex(part.longitude, chart.housesData.house)}`,
        formula: part.formulaDescription,
        almuten: getAlmuten(part.longitude, sect),
        antiscion: formatDegrees(part.antiscionRaw),
        crossAspects: getPointAspectLabels(part.longitude, otherChart),
      },
    ];
  });
  const marriageLot = buildMarriageLot(chart, otherChart, sect);

  return [...rows, { ...marriageLot, owner }];
}

function mapFixedStar(owner: "A" | "B", match: FixedStarMatch): SynastryFixedStarRow {
  return {
    owner,
    pointName: match.pointName,
    pointPlanetType: match.pointPlanetType,
    starName: match.starName,
    starLongitudeLabel: match.starLongitudeLabel,
    orbLabel: match.orbLabel,
    nature: [match.nature, match.note].filter(Boolean).join(" - ") || "-",
    isRelevant: match.isRelevant,
  };
}

function buildFixedStarRows(chart: BirthChart, owner: "A" | "B"): SynastryFixedStarRow[] {
  return (chart.fixedStarMatches ?? calculateFixedStarMatches(chart)).map((match) =>
    mapFixedStar(owner, match),
  );
}

function getAspectTypeByElementDistance(
  first: Planet,
  second: Planet,
): { aspect: AspectType; orb: number } | null {
  const candidates = ASPECT_TYPES.map((aspect) => ({
    aspect,
    orb: getTraditionalAspectOrbFromLongitudes(first.longitudeRaw, second.longitudeRaw, aspect),
  })).filter((candidate) => candidate.orb <= TRADITIONAL_FIXED_ORB_DEGREES);

  candidates.sort((firstCandidate, secondCandidate) => firstCandidate.orb - secondCandidate.orb);
  return candidates[0] ?? null;
}

function getAspectTypeBySigns(first: Planet, second: Planet): AspectType | undefined {
  const distance = (getSignIndex(second.longitudeRaw) - getSignIndex(first.longitudeRaw) + 12) % 12;
  if (distance === 0) return "conjunction";
  if (distance === 2 || distance === 10) return "sextile";
  if (distance === 3 || distance === 9) return "square";
  if (distance === 4 || distance === 8) return "trine";
  if (distance === 6) return "opposition";
  return undefined;
}

function buildDissociatedAspects(chartA: BirthChart, chartB: BirthChart): SynastryDissociatedAspectRow[] {
  const rows: SynastryDissociatedAspectRow[] = [];

  getTraditionalPlanets(chartA).forEach((planetA) => {
    getTraditionalPlanets(chartB).forEach((planetB) => {
      const degreeAspect = getAspectTypeByElementDistance(planetA, planetB);
      if (!degreeAspect) return;

      const signAspect = getAspectTypeBySigns(planetA, planetB);
      if (signAspect === degreeAspect.aspect) return;

      rows.push({
        planetA: planetA.name,
        planetB: planetB.name,
        aspect: degreeAspect.aspect,
        aspectLabel: ASPECT_LABELS[degreeAspect.aspect],
        orbLabel: formatOrb(degreeAspect.orb),
        relationBySign: signAspect ? ASPECT_LABELS[signAspect] : "sem testemunho por signo",
      });
    });
  });

  return rows;
}

export function buildTraditionalSynastryData(options: SynastryReportOptions): SynastryTechnicalData {
  const nameA = getChartName(options.nameA, "Nativo A");
  const nameB = getChartName(options.nameB, "Nativo B");
  const sectA = getSectForChart(options.chartA);
  const sectB = getSectForChart(options.chartB);
  const rawAspects = buildCrossAspects(options.chartA, options.chartB);
  const receptions = buildReceptionRows(rawAspects, options.chartA, options.chartB, sectA, sectB);
  const aspects = withAspectHierarchy(rawAspects, receptions);
  const almutenRelationship = buildAlmutenRelationship(options.chartA, options.chartB, sectA, sectB);

  return {
    nameA,
    nameB,
    metaA: `${formatDate(options.chartA)} | ${formatPlace(options.chartA)}`,
    metaB: `${formatDate(options.chartB)} | ${formatPlace(options.chartB)}`,
    temperamentA: calculateTemperament(options.chartA).summary,
    temperamentB: calculateTemperament(options.chartB).summary,
    mode: options.mode ?? "frawley",
    sectA,
    sectB,
    positionsA: buildPositions(options.chartA),
    positionsB: buildPositions(options.chartB),
    essentialA: buildEssentialRows(options.chartA, sectA),
    essentialB: buildEssentialRows(options.chartB, sectB),
    accidentalA: buildAccidentalRows(options.chartA, sectA),
    accidentalB: buildAccidentalRows(options.chartB, sectB),
    houseCuspsA: buildHouseCuspRows(options.chartA, sectA),
    houseCuspsB: buildHouseCuspRows(options.chartB, sectB),
    significatorsA: buildSignificators(options.chartA, "A"),
    significatorsB: buildSignificators(options.chartB, "B"),
    overlayAToB: buildOverlayRows(options.chartA, options.chartB),
    overlayBToA: buildOverlayRows(options.chartB, options.chartA),
    aspects,
    receptions,
    conditions: buildConditionRows(options.chartA, options.chartB, sectA, sectB),
    moons: buildMoonRows(options.chartA, options.chartB, sectA, sectB),
    antiscia: buildAntisciaRows(options.chartA, options.chartB),
    arabicPartsA: buildArabicPartRows(options.chartA, "A", options.chartB, sectA),
    arabicPartsB: buildArabicPartRows(options.chartB, "B", options.chartA, sectB),
    fixedStarsA: buildFixedStarRows(options.chartA, "A"),
    fixedStarsB: buildFixedStarRows(options.chartB, "B"),
    dissociatedAspects: buildDissociatedAspects(options.chartA, options.chartB),
    dispositors: buildDispositorRows(options.chartA, options.chartB),
    almutenRelationship,
    summary: buildSummary(options.chartA, options.chartB, sectA, sectB, aspects, receptions),
  };
}

function ownerLabel(owner: "A" | "B", data: SynastryTechnicalData): string {
  return owner === "A" ? data.nameA : data.nameB;
}

function romanHouse(value: number): string {
  return ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][value - 1] ?? `${value}`;
}

function formatHouseLabel(label: string): string {
  const match = label.match(/Casa\s+(\d+)/i);
  if (!match) return label;
  return `Casa ${romanHouse(Number(match[1]))}`;
}

function capitalize(value: string): string {
  return value ? `${value.charAt(0).toUpperCase()}${value.slice(1)}` : value;
}

function renderPositionLines(rows: SynastryPositionRow[]): string[] {
  return rows.map((row) =>
    `${row.planet} em ${row.sign}, a ${row.degree}, na ${formatHouseLabel(row.house)} (Movimento ${capitalize(row.motion)}).`,
  );
}

function renderHouseCuspLines(rows: SynastryHouseCuspRow[]): string[] {
  return rows.map((row) => {
    const label = row.label ? ` (${row.label})` : "";
    return `Casa ${romanHouse(row.house)} em ${row.position}${label}, almuten ${row.almuten}. (antiscion: ${row.antiscion}).`;
  });
}

function getPositionSummary(planet: string, positions: SynastryPositionRow[]): string {
  const position = positions.find((row) => row.planet === planet);
  if (!position) return planet;
  return `${planet} em ${position.sign} ${position.degree}`;
}

function renderEssentialLines(
  rows: SynastryEssentialRow[],
  positions: SynastryPositionRow[],
): string[] {
  return rows.map((row) => {
    const exaltation = row.exaltation === "nenhum" ? "sem exaltação" : `Exaltação de ${row.exaltation}`;
    return `${getPositionSummary(row.planet, positions)} — Domicílio de ${row.domicile}, ${exaltation}, Triplicidade de ${row.triplicity}, Termo de ${row.term}, Face de ${row.face} → ${formatSignedScore(row.score)} (${row.state}).`;
  });
}

function renderAccidentalLines(rows: SynastryAccidentalRow[]): string[] {
  return rows.map((row) =>
    `${row.planet} (${formatHouseLabel(row.house)} – ${row.houseType}) — Velocidade: ${row.speed}; Movimento: ${row.motion}; Condição solar: ${row.solarCondition}; Aspectos recebidos: ${row.receivedAspects} → ${formatSignedScore(row.score)} (${row.state}).`,
  );
}

function renderSignificatorLines(
  data: SynastryTechnicalData,
  rows: SynastrySignificatorRow[],
): string[] {
  return rows.map((row) =>
    `${ownerLabel(row.owner, data)} — ${row.role}: ${row.planet} em ${row.position}, na ${formatHouseLabel(row.house)}.`,
  );
}

function renderOverlayLines(
  sourceName: string,
  targetName: string,
  rows: SynastryOverlayRow[],
): string[] {
  return rows.map((row) =>
    `${row.planet} de ${sourceName} cai na ${formatHouseLabel(row.house)} de ${targetName} (${row.position}).`,
  );
}

function renderAspectLines(rows: SynastryAspectRow[]): string[] {
  if (rows.length === 0) return ["Nenhum aspecto maior entre os mapas dentro da orbe técnica."];

  return rows.map((row) =>
    `${row.planetA} de A ${row.aspectLabel} ${row.planetB} de B — orbe ${row.orbLabel}, ${row.state}, hierarquia: ${row.hierarchy}${row.includesOuterPoint ? " (ponto externo tradicionalmente observado apenas por conjunção/oposição)" : ""}.`,
  );
}

function renderReceptionLines(rows: SynastryReceptionRow[]): string[] {
  if (rows.length === 0) return ["Nenhuma recepção nos aspectos listados."];

  return rows.flatMap((row) => {
    const lines = [`${row.pair}.`];
    lines.push(`A recebe B: ${row.aReceivesB} (${row.aStrength}).`);
    lines.push(`B recebe A: ${row.bReceivesA} (${row.bStrength}).`);
    lines.push(`Recepção mútua: ${row.mutual ? "sim" : "não"}.`);
    return lines;
  });
}

function renderConditionLines(
  data: SynastryTechnicalData,
  rows: SynastryConditionRow[],
): string[] {
  return rows.map((row) =>
    `${ownerLabel(row.owner, data)} — ${row.role}: ${row.planet}. Essencial: ${row.essential}. Acidental: ${row.accidental}. Recepção da contraparte: ${row.receivesCounterpart}. Aspecto com contraparte: ${row.aspectWithCounterpart}.`,
  );
}

function renderMoonLines(data: SynastryTechnicalData): string[] {
  return data.moons.map((row) =>
    `${ownerLabel(row.owner, data)} — Lua em ${row.position}, na ${formatHouseLabel(row.house)}. Dignidade: ${row.dignity}. Último aspecto: ${row.lastAspect}. Próximo aspecto: ${row.nextAspect}. Aplicação ao outro mapa: ${row.nextCrossApplication}. Conexões com o outro mapa: ${row.crossConnections}. Lua vazia de curso: ${row.voidOfCourse}. Relação com Vênus/Marte: ${row.relationToVenusMars}.`,
  );
}

function renderAntisciaLines(rows: SynastryAntisciaRow[]): string[] {
  if (rows.length === 0) return ["Nenhuma conjunção por antíscia entre planetas tradicionais dentro da orbe técnica."];

  return rows.map((row) =>
    `${row.planetA} de A — antiscion em ${row.antiscion}; conjunção por antíscia com ${row.planetB} de B, orbe ${row.orbLabel}.`,
  );
}

function renderDissociatedLines(rows: SynastryDissociatedAspectRow[]): string[] {
  if (rows.length === 0) return ["Nenhum aspecto dissociado dentro da orbe técnica."];

  return rows.map((row) =>
    `${row.planetA} de A e ${row.planetB} de B — ${row.aspectLabel} por grau, orbe ${row.orbLabel}; por signo: ${row.relationBySign}; hierarquia: quase irrelevante.`,
  );
}

function renderArabicPartTable(
  data: SynastryTechnicalData,
  rows: SynastryArabicPartRow[],
): string[] {
  if (rows.length === 0) return ["nenhuma parte calculada"];

  return rows.flatMap((row) => [
    `${row.name} de ${ownerLabel(row.owner, data)} em ${row.position}, na ${formatHouseLabel(row.house)}, almuten ${row.almuten}. (antiscion: ${row.antiscion}).`,
    `Fórmula: ${row.formula}.`,
    `Aspectos com ${row.owner === "A" ? data.nameB : data.nameA}: ${row.crossAspects}.`,
    "",
  ]);
}

function renderFixedStarTable(
  data: SynastryTechnicalData,
  rows: SynastryFixedStarRow[],
): string[] {
  if (rows.length === 0) return ["Nenhuma conjunção relevante com estrelas fixas."];

  return rows.map((row) =>
    `${ownerLabel(row.owner, data)} — ${row.pointName}: com ${row.starName} (${row.starLongitudeLabel}, orbe ${row.orbLabel}${row.nature !== "-" ? `, natureza ${row.nature}` : ""})${row.isRelevant ? " – relevante" : ""}.`,
  );
}

function renderAlmutenRelationshipLines(data: SynastryTechnicalData): string[] {
  return [
    `Planeta com maior dignidade combinada no eixo I–VII: ${data.almutenRelationship.axisWinner}.`,
    `Pontuação do eixo: ${data.almutenRelationship.axisScores}.`,
    `Vênus/Marte: ${data.almutenRelationship.venusMars}.`,
  ];
}

function renderDispositorLines(
  data: SynastryTechnicalData,
  rows: SynastryDispositorRow[],
): string[] {
  if (rows.length === 0) return ["Nenhuma cadeia dispositória calculada para os significadores."];

  return rows.map((row) =>
    `${ownerLabel(row.owner, data)} — ${row.planet}: dispositor ${row.dispositor}; cadeia: ${row.chain}.`,
  );
}

export function generateTraditionalSynastryReport(data: SynastryTechnicalData): string {
  const sections: string[][] = [
    [
      "RELATÓRIO TRADICIONAL DE SINASTRIA",
      "",
      `Nativo A: ${data.nameA}`,
      `Data e local A: ${data.metaA}`,
      "",
      `Nativo B: ${data.nameB}`,
      `Data e local B: ${data.metaB}`,
    ],
    [
      "SECTO:",
      `${data.nameA}: ${data.sectA}.`,
      `${data.nameB}: ${data.sectB}.`,
    ],
    [
      "TEMPERAMENTOS:",
      `${data.nameA}: ${data.temperamentA}.`,
      `${data.nameB}: ${data.temperamentB}.`,
    ],
    [
      "POSIÇÕES PLANETÁRIAS - NATIVO A",
      ...renderPositionLines(data.positionsA),
    ],
    [
      "POSIÇÕES PLANETÁRIAS - NATIVO B",
      ...renderPositionLines(data.positionsB),
    ],
    [
      "CÚSPIDES DAS CASAS - NATIVO A",
      ...renderHouseCuspLines(data.houseCuspsA),
    ],
    [
      "CÚSPIDES DAS CASAS - NATIVO B",
      ...renderHouseCuspLines(data.houseCuspsB),
    ],
    [
      "DIGNIDADES E DEBILIDADES ESSENCIAIS - NATIVO A",
      ...renderEssentialLines(data.essentialA, data.positionsA),
    ],
    [
      "DIGNIDADES E DEBILIDADES ESSENCIAIS - NATIVO B",
      ...renderEssentialLines(data.essentialB, data.positionsB),
    ],
    [
      "DIGNIDADES E DEBILIDADES ACIDENTAIS - NATIVO A",
      ...renderAccidentalLines(data.accidentalA),
    ],
    [
      "DIGNIDADES E DEBILIDADES ACIDENTAIS - NATIVO B",
      ...renderAccidentalLines(data.accidentalB),
    ],
    [
      "SIGNIFICADORES DO RELACIONAMENTO",
      ...renderSignificatorLines(data, [...data.significatorsA, ...data.significatorsB]),
    ],
    [
      "SOBREPOSIÇÃO DE CASAS",
      "Planetas do Nativo A nas casas do Nativo B",
      ...renderOverlayLines(data.nameA, data.nameB, data.overlayAToB),
      "",
      "Planetas do Nativo B nas casas do Nativo A",
      ...renderOverlayLines(data.nameB, data.nameA, data.overlayBToA),
    ],
    [
      "ASPECTOS ENTRE OS MAPAS",
      `Aplicativos: ${data.summary.applyingAspects}`,
      `Separativos: ${data.summary.separatingAspects}`,
      "",
      ...renderAspectLines(data.aspects),
    ],
    [
      "RECEPÇÕES NOS ASPECTOS",
      `Fortes (domicílio/exaltação): ${data.summary.strongReceptions}`,
      `Médias (triplicidade): ${data.summary.mediumReceptions}`,
      `Fracas (termo/face): ${data.summary.weakReceptions}`,
      "",
      ...renderReceptionLines(data.receptions),
    ],
    [
      "CONDIÇÃO DOS SIGNIFICADORES",
      ...renderConditionLines(data, data.conditions),
    ],
    [
      "LUA NOS DOIS MAPAS",
      ...renderMoonLines(data),
    ],
    [
      "ANTÍSCIA ENTRE OS MAPAS",
      "Conexões por reflexo nos eixos solsticiais.",
      ...renderAntisciaLines(data.antiscia),
    ],
    [
      "ASPECTOS DISSOCIADOS",
      "Aspectos por grau com relação por signo diferente.",
      ...renderDissociatedLines(data.dissociatedAspects),
    ],
    [
      "PARTES ÁRABES - NATIVO A",
      ...renderArabicPartTable(data, data.arabicPartsA),
    ],
    [
      "PARTES ÁRABES - NATIVO B",
      ...renderArabicPartTable(data, data.arabicPartsB),
    ],
    [
      "ESTRELAS FIXAS - NATIVO A",
      ...renderFixedStarTable(data, data.fixedStarsA),
    ],
    [
      "ESTRELAS FIXAS - NATIVO B",
      ...renderFixedStarTable(data, data.fixedStarsB),
    ],
    [
      "ALMUTEN DO RELACIONAMENTO",
      ...renderAlmutenRelationshipLines(data),
    ],
    [
      "DISPOSITORES",
      ...renderDispositorLines(data, data.dispositors),
    ],
  ];

  return `${sections.map((section) => section.join("\n")).join(`\n\n${SEPARATOR}\n\n`)}\n`;
}

export function generateTraditionalSynastryReportFromOptions(
  options: SynastryReportOptions,
): string {
  return generateTraditionalSynastryReport(buildTraditionalSynastryData(options));
}

export function getSynastryChartMeta(options: SynastryReportOptions): string {
  const sectA = getSectForChart(options.chartA);
  const sectB = getSectForChart(options.chartB);

  return [
    `${getChartName(options.nameA, "Nativo A")}: ${formatDate(options.chartA)} | ${formatPlace(options.chartA)}`,
    `${getChartName(options.nameB, "Nativo B")}: ${formatDate(options.chartB)} | ${formatPlace(options.chartB)}`,
    `Almutens principais: ASC A ${getAlmuten(options.chartA.housesData.ascendant, sectA)}; ASC B ${getAlmuten(
      options.chartB.housesData.ascendant,
      sectB,
    )}`,
  ].join("\n");
}
