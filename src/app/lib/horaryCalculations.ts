import {
  BirthChart,
  Planet,
  PlanetType,
} from "@/interfaces/BirthChartInterfaces";
import {
  BlockingTestimony,
  HoraryData,
  HorarySignificators,
  HoraryWitness,
  IndirectPerfection,
  MoonState,
  PerfectingAspect,
  PlanetCondition,
  ReceptionData,
} from "@/interfaces/HoraryInterfaces";
import { calculateFixedStarMatches } from "./fixedStars";
import { formatDegrees, getHouseIndex, getSect } from "./traditionalCalculations";
import {
  AVERAGE_DAILY_SPEED,
  DETRIMENT,
  DOMICILE_RULER,
  EGYPTIAN_TERMS,
  EXALTATION,
  FALL,
  FACES,
  JUBILEE_HOUSE,
  SIGN_ELEMENT,
  SIGNS,
  TRIPLICITY_RULERS,
} from "./traditionalTables";
import {
  CAZIMI_DISTANCE,
  COMBUST_DISTANCE,
  HORARY_TOPICS,
  PLANET_NAME_TO_TYPE,
  SUNBEAMS_DISTANCE,
} from "./horaryTables";
import { AspectType } from "@/interfaces/AstroChartInterfaces";

const TRADITIONAL_TYPES: PlanetType[] = [
  "sun",
  "moon",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
];

const IMPORTANT_FIXED_STARS = new Set(["Regulus", "Spica", "Algol"]);
const ASPECT_LABELS: Record<AspectType, string> = {
  conjunction: "conjuncao",
  sextile: "sextil",
  square: "quadratura",
  trine: "trigono",
  opposition: "oposicao",
};
const EARLY_ASC_DEGREES = 3;
const LATE_ASC_DEGREES = 27;
const MOON_LONG_VOID_THRESHOLD = 15;
const CLOSE_NODE_ORB = 3;
const RECENT_SEPARATION_THRESHOLD = 5;
const NEXT_SIGN_PERFECTION_LIMIT = 4;
const EPSILON = 1e-6;

interface AspectEvent {
  aspectType: AspectType;
  aspectLabel: string;
  applyingPlanet: string;
  receivingPlanet: string;
  degreesUntilPerfection: number;
  daysUntilPerfection: number;
  description: string;
}

interface SignChangeLink {
  changingPlanet: string;
  degreesInsideNextSign: number;
  description: string;
}

function normalizeLongitude(longitude: number): number {
  return ((longitude % 360) + 360) % 360;
}

function getSignIndex(longitude: number): number {
  return Math.floor(normalizeLongitude(longitude) / 30) % 12;
}

function getDegreeInSign(longitude: number): number {
  return normalizeLongitude(longitude) % 30;
}

function angularDistance(first: number, second: number): number {
  const diff = Math.abs(normalizeLongitude(first) - normalizeLongitude(second));
  return diff > 180 ? 360 - diff : diff;
}

function isTraditionalPlanet(planetType: PlanetType): boolean {
  return TRADITIONAL_TYPES.includes(planetType);
}

function getPlanet(chart: BirthChart, type: PlanetType): Planet | undefined {
  return chart.planets.find((planet) => planet.type === type);
}

function getPlanetByName(chart: BirthChart, name: string): Planet | undefined {
  const planetType = PLANET_NAME_TO_TYPE[name] as PlanetType | undefined;
  return planetType ? getPlanet(chart, planetType) : undefined;
}

function getRulerOfSign(signIndex: number): string {
  return DOMICILE_RULER[((signIndex % 12) + 12) % 12];
}

function getAspectTypeFromSignDistance(signDistance: number): AspectType | undefined {
  if (signDistance === 0) return "conjunction";
  if (signDistance === 2 || signDistance === 10) return "sextile";
  if (signDistance === 3 || signDistance === 9) return "square";
  if (signDistance === 4 || signDistance === 8) return "trine";
  if (signDistance === 6) return "opposition";
  return undefined;
}

function getHouseIndexWithFrawleyCuspRule(chart: BirthChart, longitude: number): number {
  const cusps = chart.housesData.house;
  const rawHouse = getHouseIndex(longitude, cusps);
  const nextHouse = rawHouse === 12 ? 1 : rawHouse + 1;
  const nextCuspLongitude = normalizeLongitude(cusps[nextHouse - 1]);
  const degreeToNextCusp =
    (nextCuspLongitude - normalizeLongitude(longitude) + 360) % 360;

  if (degreeToNextCusp > 5) {
    return rawHouse;
  }

  if (getSignIndex(longitude) !== getSignIndex(nextCuspLongitude)) {
    return rawHouse;
  }

  return nextHouse;
}

function getHouseClassification(house: number): string {
  if ([1, 4, 7, 10].includes(house)) {
    return "Angular (forte)";
  }

  if ([3, 9].includes(house)) {
    return "Cadente honoraria (funciona como sucedente)";
  }

  if ([6, 8, 12].includes(house)) {
    return "Casa enfraquecida (6/8/12)";
  }

  return "Neutra";
}

function getEssentialDignitiesForPlanet(planet: Planet, chartCondition: "Diurno" | "Noturno") {
  const signIndex = getSignIndex(planet.longitudeRaw);
  const degreeInSign = getDegreeInSign(planet.longitudeRaw);
  const planetName = planet.name;
  const dignities: string[] = [];
  const debilities: string[] = [];

  if (getRulerOfSign(signIndex) === planetName) {
    dignities.push("domicilio");
  }

  if (EXALTATION[planetName] === signIndex) {
    dignities.push("exaltacao");
  }

  const triplicity = TRIPLICITY_RULERS[SIGN_ELEMENT[signIndex]];
  if (
    (chartCondition === "Diurno" && triplicity.day === planetName) ||
    (chartCondition === "Noturno" && triplicity.night === planetName)
  ) {
    dignities.push("triplicidade");
  }

  const term = EGYPTIAN_TERMS[signIndex].find((entry) => degreeInSign < entry.endDeg);
  if (term?.ruler === planetName) {
    dignities.push("termo");
  }

  if (FACES[signIndex][Math.floor(degreeInSign / 10)] === planetName) {
    dignities.push("face");
  }

  if (DETRIMENT[planetName]?.includes(signIndex)) {
    debilities.push("detrimento");
  }

  if (FALL[planetName] === signIndex) {
    debilities.push("queda");
  }

  return { dignities, debilities };
}

function getSpeedLabel(planetName: string, speed: number): "swift" | "slow" | "average" | "stationary" {
  const averageSpeed = AVERAGE_DAILY_SPEED[planetName] ?? 0;
  const absoluteSpeed = Math.abs(speed);

  if (!averageSpeed || absoluteSpeed <= averageSpeed * 0.15) {
    return "stationary";
  }

  if (absoluteSpeed >= averageSpeed * 1.15) {
    return "swift";
  }

  if (absoluteSpeed <= averageSpeed * 0.85) {
    return "slow";
  }

  return "average";
}

function getSunState(planet: Planet, sun: Planet | undefined) {
  if (!sun || planet.type === "sun") {
    return "free" as const;
  }

  const distance = angularDistance(planet.longitudeRaw, sun.longitudeRaw);
  if (distance <= CAZIMI_DISTANCE) return "cazimi" as const;
  if (distance <= COMBUST_DISTANCE) return "combust" as const;
  if (distance <= SUNBEAMS_DISTANCE) return "under_beams" as const;
  return "free" as const;
}

function getImportantFixedStarNotes(chart: BirthChart, pointName: string): string[] {
  const matches = chart.fixedStarMatches ?? calculateFixedStarMatches(chart);

  return matches
    .filter((match) => match.pointName === pointName && IMPORTANT_FIXED_STARS.has(match.starName))
    .map((match) => `${match.starName} a ${match.orbLabel}`)
    .slice(0, 3);
}

function buildPlanetCondition(
  chart: BirthChart,
  planet: Planet,
  chartCondition: "Diurno" | "Noturno"
): PlanetCondition {
  const house = getHouseIndexWithFrawleyCuspRule(chart, planet.longitudeRaw);
  const { dignities, debilities } = getEssentialDignitiesForPlanet(
    planet,
    chartCondition
  );
  const sun = getPlanet(chart, "sun");
  const sunState = getSunState(planet, sun);
  const speedLabel = getSpeedLabel(planet.name, planet.longitudeSpeed);
  const northNode = getPlanet(chart, "northNode");
  const southNode = getPlanet(chart, "southNode");
  const accidentalNotes: string[] = [];

  accidentalNotes.push(getHouseClassification(house));

  if (JUBILEE_HOUSE[planet.name] === house) {
    accidentalNotes.push("em sua alegria");
  }

  if (planet.isRetrograde) {
    accidentalNotes.push("retrogrado");
  }

  if (speedLabel === "stationary") {
    accidentalNotes.push("quase estacionario");
  } else if (speedLabel === "swift") {
    accidentalNotes.push("movimento rapido");
  } else if (speedLabel === "slow") {
    accidentalNotes.push("movimento lento");
  }

  if (sunState === "cazimi") accidentalNotes.push("cazimi");
  if (sunState === "combust") accidentalNotes.push("combusto");
  if (sunState === "under_beams") accidentalNotes.push("sob os raios do Sol");

  if (northNode && angularDistance(planet.longitudeRaw, northNode.longitudeRaw) <= CLOSE_NODE_ORB) {
    accidentalNotes.push("conjunto ao Nodo Norte");
  }

  if (southNode && angularDistance(planet.longitudeRaw, southNode.longitudeRaw) <= CLOSE_NODE_ORB) {
    accidentalNotes.push("conjunto ao Nodo Sul");
  }

  return {
    planetName: planet.name,
    planetType: planet.type,
    longitude: planet.longitudeRaw,
    sign: SIGNS[getSignIndex(planet.longitudeRaw)],
    degreeInSign: getDegreeInSign(planet.longitudeRaw),
    house,
    houseClassification: getHouseClassification(house),
    essentialDignities: dignities,
    essentialDebilities: debilities,
    accidentalNotes,
    fixedStarNotes: getImportantFixedStarNotes(chart, planet.name),
    motion: {
      isRetrograde: planet.isRetrograde,
      isStationary: speedLabel === "stationary",
      speedLabel,
    },
    sunState,
  };
}

function buildHorarySignificators(
  chart: BirthChart,
  topic: string,
  chartCondition: "Diurno" | "Noturno"
): HorarySignificators {
  const ascendantSignIndex = getSignIndex(chart.housesData.ascendant);
  const querentRulerName = getRulerOfSign(ascendantSignIndex);
  const querentPlanet = getPlanetByName(chart, querentRulerName) ?? getPlanet(chart, "sun")!;

  const topicData = HORARY_TOPICS[topic] ?? {
    label: topic || "Pergunta geral",
    house: 7,
  };
  const derivedHouse = topicData.house;
  const quesitedCusp = chart.housesData.house[derivedHouse - 1];
  const quesitedRulerName = getRulerOfSign(getSignIndex(quesitedCusp));
  const quesitedPlanet = getPlanetByName(chart, quesitedRulerName) ?? getPlanet(chart, "venus")!;
  const moon = getPlanet(chart, "moon")!;

  return {
    querent: {
      lord: querentPlanet.type,
      lordName: querentRulerName,
      house: 1,
      condition: buildPlanetCondition(chart, querentPlanet, chartCondition),
    },
    quesited: {
      lord: quesitedPlanet.type,
      lordName: quesitedRulerName,
      house: derivedHouse,
      topicLabel: topicData.label,
      condition: buildPlanetCondition(chart, quesitedPlanet, chartCondition),
    },
    moon: buildPlanetCondition(chart, moon, chartCondition),
    derivedHouse,
    topic,
    topicLabel: topicData.label,
  };
}

function getReceptionBreakdown(planetName: string, signIndex: number): {
  categories: string[];
  negativeCategories: string[];
} {
  const categories: string[] = [];
  const negativeCategories: string[] = [];

  if (getRulerOfSign(signIndex) === planetName) {
    categories.push("domicilio");
  }

  if (EXALTATION[planetName] === signIndex) {
    categories.push("exaltacao");
  }

  const triplicity = TRIPLICITY_RULERS[SIGN_ELEMENT[signIndex]];
  if (triplicity.day === planetName || triplicity.night === planetName) {
    categories.push("triplicidade");
  }

  if (EGYPTIAN_TERMS[signIndex].some((entry) => entry.ruler === planetName)) {
    categories.push("termo");
  }

  if (FACES[signIndex].some((entry) => entry === planetName)) {
    categories.push("face");
  }

  if (DETRIMENT[planetName]?.includes(signIndex)) {
    negativeCategories.push("detrimento");
  }

  if (FALL[planetName] === signIndex) {
    negativeCategories.push("queda");
  }

  return { categories, negativeCategories };
}

function summarizeReception(data: {
  categories: string[];
  negativeCategories: string[];
}): string {
  if (data.negativeCategories.includes("queda")) {
    return "recebe por queda";
  }

  if (data.negativeCategories.includes("detrimento")) {
    return "recebe por detrimento";
  }

  if (data.categories.includes("domicilio")) {
    return "recebe por domicilio";
  }

  if (data.categories.includes("exaltacao")) {
    return "recebe por exaltacao";
  }

  if (data.categories.includes("triplicidade")) {
    return "recebe por triplicidade";
  }

  if (data.categories.includes("termo")) {
    return "recebe por termo";
  }

  if (data.categories.includes("face")) {
    return "recebe por face";
  }

  return "sem recepcao";
}

function buildReceptions(significators: HorarySignificators, chart: BirthChart): ReceptionData[] {
  const querentPlanet = getPlanetByName(chart, significators.querent.lordName);
  const quesitedPlanet = getPlanetByName(chart, significators.quesited.lordName);

  if (!querentPlanet || !quesitedPlanet) {
    return [];
  }

  const querentInQuesited = getReceptionBreakdown(
    significators.quesited.lordName,
    getSignIndex(querentPlanet.longitudeRaw)
  );
  const quesitedInQuerent = getReceptionBreakdown(
    significators.querent.lordName,
    getSignIndex(quesitedPlanet.longitudeRaw)
  );

  return [
    {
      fromPlanet: significators.querent.lordName,
      toPlanet: significators.quesited.lordName,
      categories: querentInQuesited.categories,
      negativeCategories: querentInQuesited.negativeCategories,
      summary: summarizeReception(querentInQuesited),
    },
    {
      fromPlanet: significators.quesited.lordName,
      toPlanet: significators.querent.lordName,
      categories: quesitedInQuerent.categories,
      negativeCategories: quesitedInQuerent.negativeCategories,
      summary: summarizeReception(quesitedInQuerent),
    },
  ];
}

function getTimeToLeaveCurrentSign(planet: Planet): number {
  const speed = planet.longitudeSpeed;
  const degree = getDegreeInSign(planet.longitudeRaw);

  if (Math.abs(speed) <= EPSILON) {
    return Number.POSITIVE_INFINITY;
  }

  if (speed > 0) {
    return (30 - degree) / speed;
  }

  return degree / Math.abs(speed);
}

function computeCurrentSignAspectEvent(firstPlanet: Planet, secondPlanet: Planet): AspectEvent | undefined {
  const signDistance =
    (getSignIndex(secondPlanet.longitudeRaw) - getSignIndex(firstPlanet.longitudeRaw) + 12) % 12;
  const aspectType = getAspectTypeFromSignDistance(signDistance);

  if (!aspectType) {
    return undefined;
  }

  const firstDegree = getDegreeInSign(firstPlanet.longitudeRaw);
  const secondDegree = getDegreeInSign(secondPlanet.longitudeRaw);
  const degreeDelta = secondDegree - firstDegree;
  const relativeSpeed = firstPlanet.longitudeSpeed - secondPlanet.longitudeSpeed;

  if (Math.abs(relativeSpeed) <= EPSILON) {
    return undefined;
  }

  const daysUntilPerfection = degreeDelta / relativeSpeed;

  if (daysUntilPerfection <= EPSILON) {
    return undefined;
  }

  const lastMoment =
    Math.min(getTimeToLeaveCurrentSign(firstPlanet), getTimeToLeaveCurrentSign(secondPlanet));

  if (daysUntilPerfection - lastMoment > EPSILON) {
    return undefined;
  }

  const applyingPlanet =
    relativeSpeed > 0 ? firstPlanet.name : secondPlanet.name;
  const receivingPlanet =
    applyingPlanet === firstPlanet.name ? secondPlanet.name : firstPlanet.name;
  const degreesUntilPerfection = Math.abs(degreeDelta);
  const aspectLabel = ASPECT_LABELS[aspectType];

  return {
    aspectType,
    aspectLabel,
    applyingPlanet,
    receivingPlanet,
    degreesUntilPerfection,
    daysUntilPerfection,
    description: `${applyingPlanet} aplica a ${receivingPlanet} por ${aspectLabel} e perfaz em ${degreesUntilPerfection.toFixed(
      2
    )}°.`,
  };
}

function computeAspectAfterSignChange(firstPlanet: Planet, secondPlanet: Planet): SignChangeLink | undefined {
  const candidates: SignChangeLink[] = [];

  [firstPlanet, secondPlanet].forEach((changingPlanet) => {
    const otherPlanet = changingPlanet === firstPlanet ? secondPlanet : firstPlanet;
    const timeToChange = getTimeToLeaveCurrentSign(changingPlanet);

    if (!Number.isFinite(timeToChange) || timeToChange <= EPSILON) {
      return;
    }

    const changedPlanetSnapshot: Planet = {
      ...changingPlanet,
      longitudeRaw: normalizeLongitude(
        changingPlanet.longitudeRaw + changingPlanet.longitudeSpeed * (timeToChange + 0.01)
      ),
      longitude: normalizeLongitude(
        changingPlanet.longitude + changingPlanet.longitudeSpeed * (timeToChange + 0.01)
      ),
    };

    const otherPlanetSnapshot: Planet = {
      ...otherPlanet,
      longitudeRaw: normalizeLongitude(
        otherPlanet.longitudeRaw + otherPlanet.longitudeSpeed * (timeToChange + 0.01)
      ),
      longitude: normalizeLongitude(
        otherPlanet.longitude + otherPlanet.longitudeSpeed * (timeToChange + 0.01)
      ),
    };

    const nextEvent = computeCurrentSignAspectEvent(
      changingPlanet === firstPlanet ? changedPlanetSnapshot : otherPlanetSnapshot,
      changingPlanet === firstPlanet ? otherPlanetSnapshot : changedPlanetSnapshot
    );

    if (!nextEvent) {
      return;
    }

    const degreesInsideNextSign =
      Math.abs(changingPlanet.longitudeSpeed) * nextEvent.daysUntilPerfection;

    if (degreesInsideNextSign - NEXT_SIGN_PERFECTION_LIMIT > EPSILON) {
      return;
    }

    candidates.push({
      changingPlanet: changingPlanet.name,
      degreesInsideNextSign,
      description: `${changingPlanet.name} muda de signo e o aspecto so perfaz ${
        degreesInsideNextSign.toFixed(2)
      }° depois dessa mudanca.`,
    });
  });

  candidates.sort(
    (firstCandidate, secondCandidate) =>
      firstCandidate.degreesInsideNextSign - secondCandidate.degreesInsideNextSign
  );

  return candidates[0];
}

function buildDirectPerfection(firstPlanet: Planet, secondPlanet: Planet): PerfectingAspect | undefined {
  const currentEvent = computeCurrentSignAspectEvent(firstPlanet, secondPlanet);
  const signChangeLink = computeAspectAfterSignChange(firstPlanet, secondPlanet);

  if (!currentEvent && !signChangeLink) {
    return undefined;
  }

  if (!currentEvent) {
    return {
      aspectType: "conjunction",
      aspectLabel: "sem aspecto corporal atual",
      applyingPlanet: firstPlanet.name,
      receivingPlanet: secondPlanet.name,
      degreesUntilPerfection: signChangeLink?.degreesInsideNextSign ?? 0,
      description: "Nao ha aspecto corporal atual entre os significadores.",
      afterSignChange: signChangeLink,
    };
  }

  return {
    aspectType: currentEvent.aspectType,
    aspectLabel: currentEvent.aspectLabel,
    applyingPlanet: currentEvent.applyingPlanet,
    receivingPlanet: currentEvent.receivingPlanet,
    degreesUntilPerfection: currentEvent.degreesUntilPerfection,
    daysUntilPerfection: currentEvent.daysUntilPerfection,
    description: currentEvent.description,
    afterSignChange: signChangeLink,
  };
}

function getRecentSeparation(fastPlanet: Planet, otherPlanet: Planet): AspectEvent | undefined {
  const signDistance =
    (getSignIndex(otherPlanet.longitudeRaw) - getSignIndex(fastPlanet.longitudeRaw) + 12) % 12;
  const aspectType = getAspectTypeFromSignDistance(signDistance);

  if (!aspectType) {
    return undefined;
  }

  const degreeDelta = getDegreeInSign(otherPlanet.longitudeRaw) - getDegreeInSign(fastPlanet.longitudeRaw);
  const relativeSpeed = fastPlanet.longitudeSpeed - otherPlanet.longitudeSpeed;

  if (Math.abs(relativeSpeed) <= EPSILON) {
    return undefined;
  }

  const daysSincePerfection = -(degreeDelta / relativeSpeed);

  if (daysSincePerfection <= EPSILON || Math.abs(degreeDelta) > RECENT_SEPARATION_THRESHOLD) {
    return undefined;
  }

  return {
    aspectType,
    aspectLabel: ASPECT_LABELS[aspectType],
    applyingPlanet: fastPlanet.name,
    receivingPlanet: otherPlanet.name,
    degreesUntilPerfection: Math.abs(degreeDelta),
    daysUntilPerfection: daysSincePerfection,
    description: `${fastPlanet.name} separou recentemente de ${otherPlanet.name} por ${
      ASPECT_LABELS[aspectType]
    }.`,
  };
}

function findIndirectPerfections(
  chart: BirthChart,
  querentPlanet: Planet,
  quesitedPlanet: Planet
): IndirectPerfection[] {
  const witnesses: IndirectPerfection[] = [];

  chart.planets
    .filter(
      (planet) =>
        isTraditionalPlanet(planet.type) &&
        planet.type !== querentPlanet.type &&
        planet.type !== quesitedPlanet.type
    )
    .forEach((helperPlanet) => {
      const helperSpeed = Math.abs(helperPlanet.longitudeSpeed);
      const querentSpeed = Math.abs(querentPlanet.longitudeSpeed);
      const quesitedSpeed = Math.abs(quesitedPlanet.longitudeSpeed);
      const helperToQuerent = computeCurrentSignAspectEvent(helperPlanet, querentPlanet);
      const helperToQuesited = computeCurrentSignAspectEvent(helperPlanet, quesitedPlanet);
      const helperFromQuerent = getRecentSeparation(helperPlanet, querentPlanet);
      const helperFromQuesited = getRecentSeparation(helperPlanet, quesitedPlanet);

      if (helperSpeed > querentSpeed && helperSpeed > quesitedSpeed) {
        if (helperFromQuerent && helperToQuesited) {
          witnesses.push({
            type: "translation",
            planetName: helperPlanet.name,
            description: `${helperPlanet.name} traduz a luz de ${querentPlanet.name} para ${quesitedPlanet.name}.`,
          });
          return;
        }

        if (helperFromQuesited && helperToQuerent) {
          witnesses.push({
            type: "translation",
            planetName: helperPlanet.name,
            description: `${helperPlanet.name} traduz a luz de ${quesitedPlanet.name} para ${querentPlanet.name}.`,
          });
          return;
        }

        if (
          helperToQuerent &&
          helperToQuesited &&
          helperToQuerent.daysUntilPerfection < helperToQuesited.daysUntilPerfection
        ) {
          witnesses.push({
            type: "translation",
            planetName: helperPlanet.name,
            description: `${helperPlanet.name} aplica primeiro a ${querentPlanet.name} e depois a ${quesitedPlanet.name}, ligando os significadores.`,
          });
          return;
        }

        if (
          helperToQuesited &&
          helperToQuerent &&
          helperToQuesited.daysUntilPerfection < helperToQuerent.daysUntilPerfection
        ) {
          witnesses.push({
            type: "translation",
            planetName: helperPlanet.name,
            description: `${helperPlanet.name} aplica primeiro a ${quesitedPlanet.name} e depois a ${querentPlanet.name}, ligando os significadores.`,
          });
          return;
        }
      }

      if (helperSpeed < querentSpeed && helperSpeed < quesitedSpeed) {
        const querentToHelper = computeCurrentSignAspectEvent(querentPlanet, helperPlanet);
        const quesitedToHelper = computeCurrentSignAspectEvent(quesitedPlanet, helperPlanet);

        if (querentToHelper && quesitedToHelper) {
          witnesses.push({
            type: "collection",
            planetName: helperPlanet.name,
            description: `${helperPlanet.name} coleta a luz de ${querentPlanet.name} e ${quesitedPlanet.name}.`,
          });
        }
      }
    });

  return witnesses;
}

function findBlockingTestimonies(
  chart: BirthChart,
  directPerfection: PerfectingAspect | undefined,
  querentPlanet: Planet,
  quesitedPlanet: Planet
): BlockingTestimony[] {
  if (!directPerfection?.daysUntilPerfection) {
    return [];
  }

  const mainPerfectingDays = directPerfection.daysUntilPerfection;
  const applyingPlanet =
    directPerfection.applyingPlanet === querentPlanet.name
      ? querentPlanet
      : quesitedPlanet;
  const receivingPlanet =
    applyingPlanet === querentPlanet ? quesitedPlanet : querentPlanet;
  const witnesses: BlockingTestimony[] = [];

  chart.planets
    .filter(
      (planet) =>
        isTraditionalPlanet(planet.type) &&
        planet.type !== querentPlanet.type &&
        planet.type !== quesitedPlanet.type
    )
    .forEach((planet) => {
      const eventApplyingWithOther = computeCurrentSignAspectEvent(applyingPlanet, planet);
      if (
        eventApplyingWithOther &&
        eventApplyingWithOther.daysUntilPerfection < mainPerfectingDays
      ) {
        witnesses.push({
          type: "prohibition",
          planetName: planet.name,
          description: `${applyingPlanet.name} encontra ${planet.name} antes de perfazer com ${receivingPlanet.name}.`,
        });
        return;
      }

      const eventOtherHitsApplying = computeCurrentSignAspectEvent(planet, applyingPlanet);
      if (
        eventOtherHitsApplying &&
        eventOtherHitsApplying.daysUntilPerfection < mainPerfectingDays
      ) {
        witnesses.push({
          type: "prohibition",
          planetName: planet.name,
          description: `${planet.name} alcanca ${applyingPlanet.name} antes da perfeicao principal.`,
        });
        return;
      }

      const eventOtherHitsReceiving = computeCurrentSignAspectEvent(planet, receivingPlanet);
      if (
        eventOtherHitsReceiving &&
        eventOtherHitsReceiving.daysUntilPerfection < mainPerfectingDays
      ) {
        witnesses.push({
          type: "prohibition",
          planetName: planet.name,
          description: `${planet.name} alcanca ${receivingPlanet.name} antes da perfeicao entre os significadores.`,
        });
        return;
      }

      const receivingMovesElsewhere = computeCurrentSignAspectEvent(receivingPlanet, planet);
      if (
        receivingMovesElsewhere &&
        receivingMovesElsewhere.daysUntilPerfection < mainPerfectingDays
      ) {
        witnesses.push({
          type: "frustration",
          planetName: planet.name,
          description: `${receivingPlanet.name} perfaz com ${planet.name} antes de receber ${applyingPlanet.name}.`,
        });
      }
    });

  return witnesses;
}

function buildMoonState(chart: BirthChart): MoonState {
  const moon = getPlanet(chart, "moon")!;
  const sun = getPlanet(chart, "sun")!;
  const sunToMoon = (normalizeLongitude(moon.longitudeRaw - sun.longitudeRaw) + 360) % 360;
  const illumination = (1 - Math.cos((sunToMoon * Math.PI) / 180)) / 2;
  const lightState = sunToMoon <= 180 ? "increasing" : "decreasing";
  const hasLight = illumination >= 0.2;
  const nextEvents = chart.planets
    .filter((planet) => isTraditionalPlanet(planet.type) && planet.type !== "moon")
    .map((planet) => computeCurrentSignAspectEvent(moon, planet))
    .filter((event): event is AspectEvent => Boolean(event))
    .sort(
      (firstEvent, secondEvent) =>
        firstEvent.daysUntilPerfection - secondEvent.daysUntilPerfection
    );
  const nextEvent = nextEvents[0];
  const nextAspectDescription = nextEvent
    ? `${nextEvent.applyingPlanet} perfaz ${nextEvent.aspectLabel} com ${nextEvent.receivingPlanet} em ${nextEvent.degreesUntilPerfection.toFixed(
        2
      )}°.`
    : undefined;
  const isVoidOfCourse = !nextEvent || nextEvent.degreesUntilPerfection >= MOON_LONG_VOID_THRESHOLD;
  const isFeral = !nextEvent;
  const viaCombustaStart = 195;
  const viaCombustaEnd = 225;
  const moonLongitude = normalizeLongitude(moon.longitudeRaw);
  let viaCombusta: MoonState["viaCombusta"] = "outside";

  if (moonLongitude >= viaCombustaStart && moonLongitude <= viaCombustaEnd) {
    viaCombusta = "inside";
  } else if (moonLongitude < viaCombustaStart && viaCombustaStart - moonLongitude <= 3) {
    viaCombusta = "entering";
  } else if (moonLongitude > viaCombustaEnd && moonLongitude - viaCombustaEnd <= 3) {
    viaCombusta = "leaving";
  }

  const lightPercentage = Math.round(illumination * 100);
  const lightDescription =
    lightState === "increasing"
      ? `Lua crescente com ${lightPercentage}% de luz.`
      : `Lua minguante com ${lightPercentage}% de luz.`;

  return {
    hasLight,
    illumination,
    lightState,
    lightDescription,
    isVoidOfCourse,
    isFeral,
    nextAspectDescription,
    viaCombusta,
  };
}

function buildAscendantNotes(chart: BirthChart): string[] {
  const degree = getDegreeInSign(chart.housesData.ascendant);
  const notes: string[] = [];

  if (degree < EARLY_ASC_DEGREES) {
    notes.push("Ascendente em grau muito inicial.");
  } else if (degree > LATE_ASC_DEGREES) {
    notes.push("Ascendente em grau muito tardio.");
  } else {
    notes.push("Ascendente fora dos graus extremos.");
  }

  notes.push(
    "Seguindo Frawley, isso entra como contexto de estado da pergunta, nao como bloqueio automatico do julgamento."
  );

  return notes;
}

function createWitness(
  label: string,
  detail: string,
  tone: HoraryWitness["tone"]
): HoraryWitness {
  return { label, detail, tone };
}

function buildWitnessCollections(
  data: Omit<
    HoraryData,
    "supportiveWitnesses" | "contraryWitnesses" | "contextualWitnesses"
  >
): Pick<
  HoraryData,
  "supportiveWitnesses" | "contraryWitnesses" | "contextualWitnesses"
> {
  const supportiveWitnesses: HoraryWitness[] = [];
  const contraryWitnesses: HoraryWitness[] = [];
  const contextualWitnesses: HoraryWitness[] = [];

  if (data.directPerfection?.daysUntilPerfection) {
    const bucket =
      data.directPerfection.aspectType === "square" ||
      data.directPerfection.aspectType === "opposition"
        ? contextualWitnesses
        : supportiveWitnesses;

    bucket.push(
      createWitness("Perfeicao direta", data.directPerfection.description, "context")
    );
  }

  if (data.directPerfection?.afterSignChange) {
    contextualWitnesses.push(
      createWitness(
        "Mudanca de signo",
        data.directPerfection.afterSignChange.description,
        "context"
      )
    );
  }

  data.indirectPerfections.forEach((witness) => {
    supportiveWitnesses.push(
      createWitness("Perfeicao indireta", witness.description, "supportive")
    );
  });

  data.blockingTestimonies.forEach((witness) => {
    contraryWitnesses.push(
      createWitness(
        witness.type === "frustration" ? "Frustracao" : "Proibicao",
        witness.description,
        "contrary"
      )
    );
  });

  if (data.moonState.isVoidOfCourse) {
    contraryWitnesses.push(
      createWitness(
        "Lua vazia de curso",
        data.moonState.nextAspectDescription
          ? `A Lua so encontra seu proximo aspecto depois de uma longa vacuidade. ${data.moonState.nextAspectDescription}`
          : "A Lua nao perfaz nenhum aspecto antes de sair do signo.",
        "contrary"
      )
    );
  }

  if (data.moonState.viaCombusta !== "outside") {
    contextualWitnesses.push(
      createWitness(
        "Via Combusta",
        `Lua ${data.moonState.viaCombusta === "inside" ? "na" : data.moonState.viaCombusta === "entering" ? "prestes a entrar na" : "acabando de sair da"} Via Combusta.`,
        "context"
      )
    );
  }

  [data.significators.querent.condition, data.significators.quesited.condition, data.significators.moon].forEach(
    (condition) => {
      if (condition.essentialDebilities.length > 0) {
        contraryWitnesses.push(
          createWitness(
            `${condition.planetName} debilitado`,
            `${condition.planetName} esta em ${condition.essentialDebilities.join(", ")}.`,
            "contrary"
          )
        );
      }

      if (condition.sunState === "combust") {
        contraryWitnesses.push(
          createWitness(
            `${condition.planetName} combusto`,
            `${condition.planetName} esta combusto.`,
            "contrary"
          )
        );
      }

      if (condition.sunState === "cazimi") {
        supportiveWitnesses.push(
          createWitness(
            `${condition.planetName} cazimi`,
            `${condition.planetName} esta cazimi.`,
            "supportive"
          )
        );
      }

      if (condition.houseClassification === "Angular (forte)") {
        supportiveWitnesses.push(
          createWitness(
            `${condition.planetName} angular`,
            `${condition.planetName} esta em casa angular.`,
            "supportive"
          )
        );
      }

      if (condition.houseClassification === "Casa enfraquecida (6/8/12)") {
        contraryWitnesses.push(
          createWitness(
            `${condition.planetName} em casa fraca`,
            `${condition.planetName} caiu em casa 6, 8 ou 12.`,
            "contrary"
          )
        );
      }

      if (condition.fixedStarNotes.length > 0) {
        const tone = condition.fixedStarNotes.some((note) => note.includes("Algol"))
          ? "contrary"
          : "context";
        const bucket = tone === "contrary" ? contraryWitnesses : contextualWitnesses;
        bucket.push(
          createWitness(
            `${condition.planetName} e estrelas fixas`,
            `${condition.planetName} toca ${condition.fixedStarNotes.join(", ")}.`,
            tone
          )
        );
      }
    }
  );

  data.receptions.forEach((reception) => {
    if (reception.negativeCategories.length > 0) {
      contraryWitnesses.push(
        createWitness(
          "Recepcao negativa",
          `${reception.fromPlanet} em relacao a ${reception.toPlanet}: ${reception.summary}.`,
          "contrary"
        )
      );
      return;
    }

    if (
      reception.categories.includes("domicilio") ||
      reception.categories.includes("exaltacao") ||
      reception.categories.includes("triplicidade")
    ) {
      supportiveWitnesses.push(
        createWitness(
          "Recepcao favoravel",
          `${reception.fromPlanet} em relacao a ${reception.toPlanet}: ${reception.summary}.`,
          "supportive"
        )
      );
      return;
    }

    if (reception.categories.length > 0) {
      contextualWitnesses.push(
        createWitness(
          "Recepcao leve",
          `${reception.fromPlanet} em relacao a ${reception.toPlanet}: ${reception.summary}.`,
          "context"
        )
      );
    }
  });

  return {
    supportiveWitnesses,
    contraryWitnesses,
    contextualWitnesses,
  };
}

export function buildHoraryData(
  chart: BirthChart,
  question: string,
  topic?: string
): HoraryData {
  const chartCondition = getSect(
    getPlanet(chart, "sun")!.longitudeRaw,
    chart.housesData.ascendant,
    chart.housesData.house
  );
  const normalizedTopic = topic?.toLowerCase().trim() ?? "";
  const significators = buildHorarySignificators(chart, normalizedTopic, chartCondition);
  const receptions = buildReceptions(significators, chart);
  const moonState = buildMoonState(chart);
  const querentPlanet = getPlanetByName(chart, significators.querent.lordName)!;
  const quesitedPlanet = getPlanetByName(chart, significators.quesited.lordName)!;
  const directPerfection = buildDirectPerfection(querentPlanet, quesitedPlanet);
  const indirectPerfections = findIndirectPerfections(
    chart,
    querentPlanet,
    quesitedPlanet
  );
  const blockingTestimonies = findBlockingTestimonies(
    chart,
    directPerfection,
    querentPlanet,
    quesitedPlanet
  );

  const baseData: Omit<
    HoraryData,
    "supportiveWitnesses" | "contraryWitnesses" | "contextualWitnesses"
  > = {
    question,
    topic: normalizedTopic,
    topicLabel: significators.topicLabel,
    chartCondition,
    ascendantDegree: getDegreeInSign(chart.housesData.ascendant),
    ascendantNotes: buildAscendantNotes(chart),
    methodologyNotes: [
      "Seguindo Frawley, o relatorio privilegia pergunta, casas, recepcoes, perfeicao e condicoes reais dos significadores.",
      "As chamadas 'considerations before judgement' nao sao tratadas aqui como veto automatico.",
      "Nao ha resposta pronta de sim/nao: o foco e registrar os testemunhos tecnicos da carta.",
    ],
    significators,
    receptions,
    moonState,
    directPerfection,
    indirectPerfections,
    blockingTestimonies,
  };

  return {
    ...baseData,
    ...buildWitnessCollections(baseData),
  };
}

export function formatConditionSummary(condition: PlanetCondition): string {
  const pieces = [
    `${condition.planetName} em ${formatDegrees(condition.longitude)}`,
    `Casa ${condition.house}`,
  ];

  if (condition.essentialDignities.length > 0) {
    pieces.push(`dignidades: ${condition.essentialDignities.join(", ")}`);
  }

  if (condition.essentialDebilities.length > 0) {
    pieces.push(`debilidades: ${condition.essentialDebilities.join(", ")}`);
  }

  if (condition.accidentalNotes.length > 0) {
    pieces.push(`estado: ${condition.accidentalNotes.join(", ")}`);
  }

  return pieces.join(" | ");
}

export function getMutualReceptionSummary(receptions: ReceptionData[]): string | undefined {
  if (receptions.length < 2) {
    return undefined;
  }

  const [firstReception, secondReception] = receptions;

  if (
    firstReception.negativeCategories.length === 0 &&
    secondReception.negativeCategories.length === 0 &&
    firstReception.categories.length > 0 &&
    secondReception.categories.length > 0
  ) {
    return `${firstReception.fromPlanet} e ${secondReception.fromPlanet} estao em recepcao mutua.`;
  }

  return undefined;
}
