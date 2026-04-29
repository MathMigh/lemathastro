import { AspectType } from "./AstroChartInterfaces";
import { PlanetType } from "./BirthChartInterfaces";

export type WitnessTone = "supportive" | "contrary" | "context";

export interface HoraryWitness {
  label: string;
  detail: string;
  tone: WitnessTone;
}

export interface PlanetCondition {
  planetName: string;
  planetType: PlanetType;
  longitude: number;
  sign: string;
  degreeInSign: number;
  house: number;
  houseClassification: string;
  essentialDignities: string[];
  essentialDebilities: string[];
  accidentalNotes: string[];
  fixedStarNotes: string[];
  motion: {
    isRetrograde: boolean;
    isStationary: boolean;
    speedLabel: "swift" | "slow" | "average" | "stationary";
  };
  sunState: "free" | "under_beams" | "combust" | "cazimi";
}

export interface ReceptionData {
  fromPlanet: string;
  toPlanet: string;
  categories: string[];
  negativeCategories: string[];
  summary: string;
}

export interface HorarySignificator {
  lord: PlanetType;
  lordName: string;
  house: number;
  topicLabel?: string;
  condition: PlanetCondition;
}

export interface HorarySignificators {
  querent: HorarySignificator;
  quesited: HorarySignificator;
  moon: PlanetCondition;
  derivedHouse: number;
  topic: string;
  topicLabel: string;
}

export interface PerfectingAspect {
  aspectType: AspectType;
  aspectLabel: string;
  applyingPlanet: string;
  receivingPlanet: string;
  degreesUntilPerfection: number;
  daysUntilPerfection?: number;
  description: string;
  afterSignChange?: {
    changingPlanet: string;
    degreesInsideNextSign: number;
    description: string;
  };
}

export interface IndirectPerfection {
  type: "translation" | "collection";
  planetName: string;
  description: string;
}

export interface BlockingTestimony {
  type: "prohibition" | "frustration";
  planetName: string;
  description: string;
}

export interface MoonState {
  hasLight: boolean;
  illumination: number;
  lightState: "increasing" | "decreasing";
  lightDescription: string;
  isVoidOfCourse: boolean;
  isFeral: boolean;
  nextAspectDescription?: string;
  viaCombusta: "inside" | "entering" | "leaving" | "outside";
}

export interface HoraryData {
  question: string;
  topic: string;
  topicLabel: string;
  chartCondition: "Diurno" | "Noturno";
  ascendantDegree: number;
  ascendantNotes: string[];
  methodologyNotes: string[];
  significators: HorarySignificators;
  receptions: ReceptionData[];
  moonState: MoonState;
  directPerfection?: PerfectingAspect;
  indirectPerfections: IndirectPerfection[];
  blockingTestimonies: BlockingTestimony[];
  supportiveWitnesses: HoraryWitness[];
  contraryWitnesses: HoraryWitness[];
  contextualWitnesses: HoraryWitness[];
}
