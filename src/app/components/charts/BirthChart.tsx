'use client'

import { useBirthChart } from "@/contexts/BirthChartContext";
import { JSX, useEffect, useRef, useState } from "react";
import {
  convertDegMinToDecimal,
  getProfectionChart,
  monthsNames,
} from "../../utils/chartUtils";
import {
  BirthChartProfile,
  BirthDate,
  ReturnChartType,
} from "@/interfaces/BirthChartInterfaces";
import { useArabicParts } from "@/contexts/ArabicPartsContext";
import ChartAndData from ".././ChartAndData";
import ReturnChart from "./ReturnChart";
import { ChartMenuType, useChartMenu } from "@/contexts/ChartMenuContext";
import LunarDerivedChart from "./LunarDerivedChart";
import BirthChartForm from "./BirthChartForm";
import PresavedChartsDropdown from "./PresavedChartsDropdown";
import { useProfiles } from "@/contexts/ProfilesContext";
import { apiFetch } from "@/app/utils/api";
import SinastryChart from "./SinastryChart";
import Spinner from "../Spinner";
import Container from "../Container";
import SecondaryProgressionChart from "./SecondaryProgressionChart";
import { useScreenDimensions } from "@/contexts/ScreenDimensionsContext";
import ProfectionChart from "./ProfectionChart";
import CitySearch from "../CitySearch";
import HoraryChart from "./HoraryChart";
import ElectionalChart from "./ElectionalChart";

type MenuButtonChoice =
  | "home"
  | "birthChart"
  | "mundane"
  | "horary"
  | "electional"
  | "momentChart"
  | "solarReturn"
  | "lunarReturn"
  | "sinastry"
  | "secondaryProgressions"
  | "profection"
  | "momentMap";

const COMING_SOON_FEATURES = [
  "Trânsitos Planetários",
  "Direções Primárias",
  "Retornos Planetários",
  "Casas Derivadas",
  "Astrologia Horária",
  "Astrocartografia",
];

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) {
    const apiPrefix = /^API fetch error \d+:\s*/;
    return error.message.replace(apiPrefix, "").trim() || fallback;
  }

  return fallback;
}

function getProgressionTargetDate(
  birthDate: BirthDate,
  yearsToAdvance: number
): BirthDate {
  return {
    ...birthDate,
    year: birthDate.year + yearsToAdvance,
  };
}

export default function BirthChart() {
  const [loading, setLoading] = useState(false);
  const {
    profileName,
    birthChart,
    returnChart,
    horaryChart,
    electionalChart,
    lunarDerivedChart,
    progressionChart,
    profectionChart,
    updateBirthChart,
    currentCity,
    selectCity,
    sinastryChart,
  } = useBirthChart();
  const { profiles } = useProfiles();
  const { arabicParts, archArabicParts } = useArabicParts();
  const [solarYear, setSolarYear] = useState(0);
  const [lunarDay, setLunarDay] = useState(1);
  const [lunarMonth, setLunarMonth] = useState(1);
  const [lunarYear, setLunarYear] = useState(0);
  const [chartProfile, setChartProfile] = useState<
    BirthChartProfile | undefined
  >(profiles[0]);
  const [sinastryProfile, setSinastryProfile] = useState<
    BirthChartProfile | undefined
  >();
  const [progressionYear, setProgressionYear] = useState<number | undefined>(
    undefined
  );

  const [profectionYear, setProfectionYear] = useState<number | undefined>(
    undefined
  );
  const [horaryQuestion, setHoraryQuestion] = useState("");
  const [horaryDay, setHoraryDay] = useState<number | null>(null);
  const [horaryMonth, setHoraryMonth] = useState(1);
  const [horaryYear, setHoraryYear] = useState<number | null>(null);
  const [horaryHour, setHoraryHour] = useState<number | null>(null);
  const [horaryMinutes, setHoraryMinutes] = useState<number | null>(null);
  const [electionalEvent, setElectionalEvent] = useState("");
  const [electionalObjective, setElectionalObjective] = useState("");
  const [electionalAction, setElectionalAction] = useState("");
  const electionalTopicHouse = 10;
  const [electionalDay, setElectionalDay] = useState<number | null>(null);
  const [electionalMonth, setElectionalMonth] = useState(1);
  const [electionalYear, setElectionalYear] = useState<number | null>(null);
  const [electionalHour, setElectionalHour] = useState<number | null>(null);
  const [electionalMinutes, setElectionalMinutes] = useState<number | null>(null);

  const firstProfileSetAtBeggining = useRef(false);

  const { chartMenu, addChartMenu, updateChartMenuDirectly } = useChartMenu();
  const { calculateArabicParts, calculateBirthArchArabicParts } =
    useArabicParts();
  const { screenDimensions } = useScreenDimensions();

  const [menu, setMenu] = useState<MenuButtonChoice>("home");
  const [isClientReady, setIsClientReady] = useState(false);
  const [activeChart, setActiveChart] = useState(chartMenu);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const solarReturnForm = useRef<HTMLFormElement>(null);
  const lunarReturnForm = useRef<HTMLFormElement>(null);
  const progressionForm = useRef<HTMLFormElement>(null);
  const profectionForm = useRef<HTMLFormElement>(null);
  const horaryForm = useRef<HTMLFormElement>(null);
  const electionalForm = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setIsClientReady(true);
  }, []);

  useEffect(() => {
    if (chartMenu === activeChart) return;

    setIsTransitioning(true);
    setActiveChart(chartMenu);

    const timeout = setTimeout(() => {
      setIsTransitioning(false);
    }, 300);

    return () => clearTimeout(timeout);
  }, [chartMenu]);

  useEffect(() => {
    if (menu !== "home" && feedbackMessage) {
      setFeedbackMessage(null);
    }
  }, [menu, feedbackMessage]);

  useEffect(() => {
    if (menu !== "horary") {
      return;
    }

    if (
      horaryDay !== null &&
      horaryYear !== null &&
      horaryHour !== null &&
      horaryMinutes !== null
    ) {
      return;
    }

    const now = new Date();
    setHoraryDay(now.getDate());
    setHoraryMonth(now.getMonth() + 1);
    setHoraryYear(now.getFullYear());
    setHoraryHour(now.getHours());
    setHoraryMinutes(now.getMinutes());
  }, [menu, horaryDay, horaryYear, horaryHour, horaryMinutes]);

  useEffect(() => {
    if (menu !== "electional") {
      return;
    }

    if (
      electionalDay !== null &&
      electionalYear !== null &&
      electionalHour !== null &&
      electionalMinutes !== null
    ) {
      return;
    }

    const now = new Date();
    setElectionalDay(now.getDate());
    setElectionalMonth(now.getMonth() + 1);
    setElectionalYear(now.getFullYear());
    setElectionalHour(now.getHours());
    setElectionalMinutes(now.getMinutes());
  }, [
    menu,
    electionalDay,
    electionalYear,
    electionalHour,
    electionalMinutes,
  ]);

  useEffect(() => {
    if (
      birthChart === undefined &&
      returnChart === undefined &&
      horaryChart === undefined &&
      electionalChart === undefined &&
      lunarDerivedChart === undefined &&
      sinastryChart === undefined &&
      progressionChart === undefined &&
      profectionChart === undefined
    ) {
      setMenu("home");
    }

    if (lunarDerivedChart) {
      addChartMenu("lunarDerivedReturn");
      updateChartMenuDirectly("lunarDerivedReturn");
    }
  }, [
    birthChart,
    returnChart,
    horaryChart,
    electionalChart,
    lunarDerivedChart,
    sinastryChart,
    progressionChart,
    profectionChart,
  ]);

  useEffect(() => {
    if (birthChart) {
      calculateArabicParts(birthChart, "birth");
    }
  }, [birthChart]);

  useEffect(() => {
    if (progressionChart) {
      calculateBirthArchArabicParts(progressionChart.housesData.ascendant);
    } else {
      setProgressionYear(undefined);
    }
  }, [progressionChart]);

  useEffect(() => {
    if (returnChart) {
      calculateArabicParts(returnChart, "return");
      calculateBirthArchArabicParts(returnChart.housesData.ascendant, {
        isLunarDerivedChart: false,
      });
    }
  }, [returnChart, arabicParts]);

  useEffect(() => {
    if (lunarDerivedChart) {
      calculateBirthArchArabicParts(lunarDerivedChart.housesData.ascendant, {
        isLunarDerivedChart: true,
      });
    }
  }, [lunarDerivedChart]);

  useEffect(() => {
    if (sinastryChart) {
      calculateArabicParts(sinastryChart, "sinastry");
    }
  }, [sinastryChart]);

  useEffect(() => {
    if (profectionChart) {
      calculateBirthArchArabicParts(profectionChart.housesData.ascendant);
    }
  }, [profectionChart]);

  useEffect(() => {
    if (menu === "home") {
      firstProfileSetAtBeggining.current = false;
      setChartProfile(profiles[0]);
      setSinastryProfile(profiles[1] ?? profiles[0]);
    }
  }, [menu, chartProfile]);

  useEffect(() => {
    if (profiles.length > 0 && !firstProfileSetAtBeggining.current) {
      setChartProfile(profiles[0]);
      setSinastryProfile(profiles[1] ?? profiles[0]);
      firstProfileSetAtBeggining.current = true;
    }
  }, [profiles]);

  function openMenu(nextMenu: MenuButtonChoice) {
    setFeedbackMessage(null);
    setMenu(nextMenu);
  }

  function showComingSoonFeature(featureName: string) {
    setFeedbackMessage(
      `${featureName} já apareceu na entrada, mas a API desse módulo ainda não existe neste projeto.`
    );
  }

  async function getBirthChart(chartProfileToOverwrite?: BirthChartProfile) {
    setLoading(true);
    setFeedbackMessage(null);
    if (chartProfileToOverwrite) {
      setChartProfile(chartProfileToOverwrite);
    }

    if (chartProfileToOverwrite?.birthDate?.coordinates)
      selectCity(chartProfileToOverwrite?.birthDate?.coordinates);

    try {
      const data = await apiFetch("birth-chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDate:
            chartProfileToOverwrite?.birthDate ?? chartProfile?.birthDate,
        }),
      });

      updateBirthChart({
        profileName: chartProfileToOverwrite?.name ?? chartProfile?.name,
        chartData: {
          ...data,
          birthDate:
            chartProfileToOverwrite?.birthDate ?? chartProfile?.birthDate,
        },
        chartType: "birth",
      });
    } catch (error) {
      console.error("Erro ao consultar mapa astral:", error);
      setFeedbackMessage(
        getErrorMessage(error, "Não foi possível gerar o mapa agora.")
      );
    } finally {
      setLoading(false);
    }
  }

  const getPlanetReturn = async (returnType: ReturnChartType) => {
    setLoading(true);
    setFeedbackMessage(null);

    if (!chartProfile?.birthDate) {
      setFeedbackMessage("Escolha um mapa antes de calcular o retorno.");
      setLoading(false);
      return;
    }

    const targetDate: BirthDate = {
      ...chartProfile.birthDate!,
      day: returnType === "solar" ? chartProfile.birthDate!.day : lunarDay,
      month:
        returnType === "solar" ? chartProfile.birthDate!.month : lunarMonth,
      year: returnType === "solar" ? solarYear : lunarYear,
    };

    if (chartProfile?.birthDate?.coordinates)
      selectCity(chartProfile?.birthDate?.coordinates);

    try {
      const [birthData, returnData] = await Promise.all([
        apiFetch("birth-chart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            birthDate: chartProfile.birthDate,
          }),
        }),
        apiFetch("return/" + returnType, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            birthDate: chartProfile.birthDate,
            targetDate,
          }),
        }),
      ]);

      updateBirthChart({
        chartType: "birth",
        profileName: chartProfile.name,
        chartData: {
          ...birthData,
          birthDate: chartProfile.birthDate,
        },
      });

      updateBirthChart({
        chartType: "return",
        chartData: {
          planets: returnData.returnPlanets,
          housesData: returnData.returnHousesData,
          returnType,
          birthDate: chartProfile.birthDate,
          targetDate,
          returnTime: returnData.returnTime,
          fixedStars: returnData.fixedStars,
          fixedStarMatches: returnData.fixedStarMatches,
          timezone: returnData.timezone,
          traditionalReport: returnData.traditionalReport,
        },
      });

      const chartType: ChartMenuType =
        returnType === "solar" ? "solarReturn" : "lunarReturn";
      addChartMenu(chartType);
      updateChartMenuDirectly(chartType);
    } catch (error) {
      console.error("Erro ao consultar mapa de retorno:", error);
      setFeedbackMessage(
        getErrorMessage(error, "Não foi possível gerar o retorno agora.")
      );
    } finally {
      setLoading(false);
    }
  };

  const getMomentBirthChart = async () => {
    setFeedbackMessage(null);
    const now = new Date();
    const hourString = convertDegMinToDecimal(
      now.getHours(),
      now.getMinutes()
    ).toString();

    const birthDate: BirthDate = {
      day: now.getDate(),
      month: now.getMonth() + 1,
      year: now.getFullYear(),
      time: hourString,
      coordinates: currentCity ?? {
        latitude: 0,
        longitude: 0
      },
    };

    // console.log(birthDate);

    getBirthChart({
      name: "Mapa do Momento",
      birthDate,
    });
  };

  const getHoraryChart = async () => {
    const question = horaryQuestion.trim();

    if (!question) {
      setFeedbackMessage("Escreva a pergunta antes de gerar a carta horária.");
      return;
    }

    if (!currentCity) {
      setFeedbackMessage("Selecione a cidade da pergunta antes de continuar.");
      return;
    }

    if (
      horaryDay === null ||
      horaryYear === null ||
      horaryHour === null ||
      horaryMinutes === null
    ) {
      setFeedbackMessage("Informe a data e a hora da pergunta.");
      return;
    }

    setLoading(true);
    setFeedbackMessage(null);

    const horaryBirthDate: BirthDate = {
      day: horaryDay,
      month: horaryMonth,
      year: horaryYear,
      time: `${horaryHour.toString().padStart(2, "0")}:${horaryMinutes
        .toString()
        .padStart(2, "0")}`,
      coordinates: currentCity,
    };

    try {
      const data = await apiFetch("horary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDate: horaryBirthDate,
          question,
        }),
      });

      updateBirthChart({
        chartType: "horary",
        chartData: {
          ...data,
          birthDate: horaryBirthDate,
          question,
        },
      });

      addChartMenu("horary");
      updateChartMenuDirectly("horary");
    } catch (error) {
      console.error("Erro ao consultar carta horária:", error);
      setFeedbackMessage(
        getErrorMessage(error, "Não foi possível gerar a carta horária agora.")
      );
    } finally {
      setLoading(false);
    }
  };

  const getElectionalChart = async () => {
    const event = electionalEvent.trim();
    const objective = electionalObjective.trim();
    const action = electionalAction.trim();

    if (!event || !objective || !action) {
      setFeedbackMessage("Informe evento, objetivo declarado e ação a ser iniciada.");
      return;
    }

    if (!currentCity) {
      setFeedbackMessage("Selecione a cidade da eleição antes de continuar.");
      return;
    }

    if (
      electionalDay === null ||
      electionalYear === null ||
      electionalHour === null ||
      electionalMinutes === null
    ) {
      setFeedbackMessage("Informe a data e a hora da eleição.");
      return;
    }

    setLoading(true);
    setFeedbackMessage(null);

    const electionalBirthDate: BirthDate = {
      day: electionalDay,
      month: electionalMonth,
      year: electionalYear,
      time: `${electionalHour.toString().padStart(2, "0")}:${electionalMinutes
        .toString()
        .padStart(2, "0")}`,
      coordinates: currentCity,
    };

    const secondaryHouses: number[] = [];

    try {
      const data = await apiFetch("electional", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDate: electionalBirthDate,
          event,
          objective,
          action,
          topicHouse: electionalTopicHouse,
          secondaryHouses,
          natalReference: chartProfile?.birthDate
            ? {
                name: chartProfile.name,
                birthDate: chartProfile.birthDate,
              }
            : undefined,
        }),
      });

      updateBirthChart({
        chartType: "electional",
        chartData: {
          ...data,
          birthDate: electionalBirthDate,
          electionalEvent: event,
          electionalObjective: objective,
          electionalAction: action,
          electionalTopicHouse: data.electionalTopicHouse,
          electionalSecondaryHouses: data.electionalSecondaryHouses,
          electionalNatalProfileName: data.electionalNatalProfileName,
        },
      });

      addChartMenu("electional");
      updateChartMenuDirectly("electional");
    } catch (error) {
      console.error("Erro ao consultar eleição:", error);
      setFeedbackMessage(
        getErrorMessage(error, "Não foi possível gerar a eleição agora.")
      );
    } finally {
      setLoading(false);
    }
  };

  const makeSinastryCharts = async () => {
    setLoading(true);
    setFeedbackMessage(null);

    if (!chartProfile || !sinastryProfile) {
      setLoading(false);
      return;
    }

    if (chartProfile?.birthDate?.coordinates)
      selectCity(chartProfile?.birthDate?.coordinates);

    try {
      const data = await apiFetch("birth-chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDate: chartProfile?.birthDate,
        }),
      });

      const sinastryData = await apiFetch("birth-chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDate: sinastryProfile?.birthDate,
        }),
      });

      updateBirthChart({
        profileName: chartProfile?.name,
        chartData: {
          ...data,
          birthDate: chartProfile?.birthDate,
        },
        chartType: "birth",
      });

      updateBirthChart({
        profileName: sinastryProfile?.name,
        chartData: {
          ...sinastryData,
          birthDate: sinastryProfile?.birthDate,
        },
        chartType: "sinastry",
      });

      const chartType: ChartMenuType = "sinastry";
      addChartMenu(chartType);
      updateChartMenuDirectly(chartType);
      setLoading(false);
    } catch (error) {
      console.error("Erro ao consultar mapa astral:", error);
      setFeedbackMessage(
        getErrorMessage(error, "Não foi possível gerar a sinastria agora.")
      );
    } finally {
      setLoading(false);
    }
  };

  function getTitleMenuTitle(): string {
    if (menu === "home") return "Selecione o tipo de mapa que deseja";
    else if (menu === "birthChart")
      return "Escolha ou crie um novo mapa astral";
    else if (menu === "mundane")
      return "Astrologia Mundana";
    else if (menu === "horary")
      return "Erga uma carta para a pergunta do momento";
    else if (menu === "electional")
      return "Erga uma eleição tradicional";
    else if (menu === "solarReturn" || menu === "lunarReturn")
      return "Escolha um mapa e digite o ano da revolução";
    else if (menu === "sinastry")
      return "Escolha os mapas a serem combinados em sinastria";
    else if (menu === "secondaryProgressions") return "Progressões Secundárias";
    else if (menu === "profection") return "Profecção Anual";
    else if (menu === "momentMap") return "Mapa do Momento";

    return "Sem título";
  }

  async function makeSecondaryProgression() {
    let birthDate = chartProfile?.birthDate;
    if (!birthDate || progressionYear === undefined) {
      setFeedbackMessage("Informe um mapa e o número de anos da progressão.");
      return;
    }

    setFeedbackMessage(null);
    const targetDate = getProgressionTargetDate(birthDate, progressionYear);

    const jsDate = new Date(birthDate.year, birthDate.month - 1, birthDate.day);
    jsDate.setDate(jsDate.getDate() + progressionYear);

    birthDate = {
      ...birthDate,
      day: jsDate.getDate(),
      month: jsDate.getMonth() + 1,
      year: jsDate.getFullYear(),
    };

    await getBirthChart();
    setLoading(true);

    try {
      const data = await apiFetch("birth-chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDate,
        }),
      });

      updateBirthChart({
        profileName: chartProfile?.name,
        chartData: {
          ...data,
          birthDate,
          targetDate,
          traditionalReport: undefined,
        },
        chartType: "progression",
      });

      const chartType: ChartMenuType = "progression";
      addChartMenu(chartType);
      updateChartMenuDirectly(chartType);
    } catch (error) {
      console.error("Erro ao consultar mapa astral:", error);
      setFeedbackMessage(
        getErrorMessage(error, "Não foi possível gerar a progressão agora.")
      );
    } finally {
      setLoading(false);
    }
  }

  async function makeProfection() {
    setLoading(true);
    setFeedbackMessage(null);

    if (!chartProfile?.birthDate || profectionYear === undefined) {
      setFeedbackMessage("Informe um mapa e o numero de anos da profeccao.");
      setLoading(false);
      return;
    }

    try {
      const data = await apiFetch("birth-chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDate: chartProfile.birthDate,
        }),
      });
      const natalChart = {
        ...data,
        birthDate: chartProfile.birthDate,
      };
      const profectedChart = getProfectionChart(natalChart, profectionYear);

      updateBirthChart({
        chartData: natalChart,
        profileName: chartProfile?.name,
        chartType: "birth",
      });

      updateBirthChart({
        chartData: profectedChart,
        profileName: chartProfile?.name,
        chartType: "profection",
      });

      const chartType: ChartMenuType = "profection";
      addChartMenu(chartType);
      updateChartMenuDirectly(chartType);
      setProfectionYear(undefined);
    } catch (error) {
      console.error("Erro ao calcular profeccao:", error);
      setFeedbackMessage(
        getErrorMessage(error, "Nao foi possivel gerar a profeccao agora.")
      );
    } finally {
      setLoading(false);
    }
  }

  function _getDebugData(): JSX.Element {
    return (
      <div className="h-fit text-center">
        <span className="font-bold text-xl">:: Debugging ::</span>

        <div className="flex flex-col text-start items-start mt-2 gap-1">
          <span>
            screenDimensions:{" "}
            <span className="font-bold text-blue-800">
              [w: {screenDimensions.width}px x h: {screenDimensions.height}px]
            </span>
          </span>
          <span>
            birthChart === undefined:{" "}
            <span className="font-bold text-blue-800">
              {(birthChart === undefined).toString()}
            </span>
          </span>
          <span>
            menu: <strong>{menu}</strong>
          </span>
          <span>
            chartMenu: <span className="font-bold">{chartMenu}</span>
          </span>
          <span>
            sinastryChart === undefined:{" "}
            <span className="font-bold text-blue-800">
              {(sinastryChart === undefined).toString()}
            </span>
          </span>
          <span>
            arabicParts === undefined:{" "}
            <span className="font-bold text-blue-800">
              {(arabicParts === undefined).toString()}
            </span>
          </span>
          <span>
            archArabicParts === undefined:{" "}
            <span className="font-bold text-blue-800">
              {(archArabicParts === undefined).toString()}
            </span>
          </span>
          <span>
            lunarDerivedChart === undefined:{" "}
            <span className="font-bold text-blue-800">
              {(lunarDerivedChart === undefined).toString()}
            </span>
          </span>
        </div>
      </div>
    );
  }

  function canRenderChart(): boolean {
    if ((menu === "birthChart" || menu === "home") && birthChart) return true;
    if ((menu === "birthChart" || menu === "momentMap") && birthChart) return true;
    if (menu === "horary" && horaryChart) return true;
    if (menu === "electional" && electionalChart) return true;
    if ((menu === "solarReturn" || menu === "lunarReturn") && returnChart) return true;
    if (menu === "sinastry" && sinastryChart) return true;
    if (menu === "secondaryProgressions" && progressionChart && birthChart) return true;
    if (menu === "profection" && profectionChart && birthChart) return true;

    return false;
  }

  const getInitialMenuContent = (): JSX.Element =>
    <Container className="mx-auto mt-10 w-[94%] sm:w-[32rem]">
      <div className="w-full px-4 pt-2 text-center sm:px-2">
        <h2 className="section-title text-[1.8rem] font-semibold text-amber-50 sm:text-[2.1rem]">
        {getTitleMenuTitle()}
        </h2>
      </div>

      <div className="mt-8 w-full p-4 sm:p-0 flex flex-col gap-3">
        {menu === "home" && (
          <div className="w-full flex flex-col gap-3">
            <button
              className="default-btn"
              onClick={() => openMenu("birthChart")}
            >
              Mapa Natal
            </button>

            <button
              className="default-btn"
              onClick={() => openMenu("solarReturn")}
            >
              Revolução Solar
            </button>

            <button
              className="default-btn"
              onClick={() => openMenu("lunarReturn")}
            >
              Revolução Lunar
            </button>

            <button
              className="default-btn"
              onClick={() => openMenu("sinastry")}
            >
              Sinastria
            </button>

            <button
              className="default-btn"
              onClick={() => openMenu("secondaryProgressions")}
            >
              Progressão Secundária
            </button>

            <button
              className="default-btn"
              onClick={() => openMenu("profection")}
            >
              Profecção
            </button>

            <button
              className="default-btn"
              onClick={() => openMenu("horary")}
            >
              Astrologia Horária
            </button>

            <button
              className="default-btn"
              onClick={() => openMenu("mundane")}
            >
              Astrologia Mundana
            </button>

            <button
              className="default-btn"
              onClick={() => openMenu("electional")}
            >
              Astrologia Eletiva
            </button>

            <button
              onClick={() => openMenu("momentMap")}
              className="default-btn"
            >
              Mapa do Momento
            </button>

            <div className="mt-2 flex flex-col gap-2">
              {COMING_SOON_FEATURES.filter(
                (feature) => !feature.toLowerCase().includes("hor")
              ).map((feature) => (
                <button
                  key={feature}
                  type="button"
                  className="default-btn !border-amber-200/16 !bg-white/[0.03] !text-amber-100 !shadow-none hover:!translate-y-0 hover:!brightness-100 hover:!shadow-none"
                  onClick={() => showComingSoonFeature(feature)}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span>{feature}</span>
                    <span className="rounded-full border border-amber-200/14 px-3 py-1 text-[0.58rem] uppercase tracking-[0.18em] text-amber-200/80">
                      Em breve
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {menu === "mundane" && (
          <div className="w-full flex flex-col gap-3">
            <p className="rounded-[1.15rem] border border-amber-200/12 bg-white/[0.03] px-4 py-3 text-sm leading-6 text-amber-100/82">
              Este modulo entrou na trilha ocidental para ciclos coletivos, fundacoes,
              cartas de estados, ingressos, conjuncoes maiores e eclipses mundanos.
            </p>

            <p className="rounded-[1.15rem] border border-amber-200/12 bg-white/[0.03] px-4 py-3 text-sm leading-6 text-amber-100/82">
              A base visual ja esta no ar sem mexer no resto do app. O passo seguinte e ligar
              formulario proprio, recorte geografico e relatorio tecnico dedicado.
            </p>
          </div>
        )}

        {menu === "birthChart" && (
          <BirthChartForm
            currentBirthDate={chartProfile?.birthDate}
            onSubmit={(profile) => getBirthChart(profile)}
          />
        )}

        {menu === "horary" && (
          <form
            ref={horaryForm}
            className="w-full flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (horaryForm.current && horaryForm.current.checkValidity()) {
                getHoraryChart();
              } else {
                horaryForm.current?.reportValidity();
              }
            }}
          >
            <textarea
              required
              rows={4}
              className="w-full rounded-[1.15rem] border border-amber-200/14 bg-white/[0.03] px-4 py-3 text-sm leading-6 text-amber-50 outline-none transition-colors placeholder:text-amber-100/45 focus:border-amber-200/35"
              placeholder="Escreva a pergunta com clareza. Ex.: Ele vai me procurar este mês?"
              value={horaryQuestion}
              onChange={(e) => setHoraryQuestion(e.target.value)}
            />

            <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
              <div className="flex w-full flex-row justify-between gap-1">
                <input
                  required
                  className="w-1/3"
                  placeholder="Dia"
                  type="number"
                  value={horaryDay ?? ""}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value);
                    if (Number.isNaN(parsed)) {
                      setHoraryDay(null);
                      return;
                    }

                    let val = parsed;
                    if (val < 1) val = 1;
                    if (val > 31) val = 31;
                    setHoraryDay(val);
                  }}
                />
                <select
                  required
                  className="w-1/2"
                  value={horaryMonth}
                  onChange={(e) => setHoraryMonth(Number.parseInt(e.target.value))}
                >
                  {monthsNames.map((month, index) => (
                    <option key={index} value={index + 1}>
                      {month}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="number"
                  className="w-20"
                  value={horaryYear ?? ""}
                  placeholder="Ano"
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value);
                    if (Number.isNaN(parsed)) {
                      setHoraryYear(null);
                      return;
                    }

                    let val = parsed;
                    if (val < 0) val = 0;
                    if (val > 2999) val = 2999;
                    setHoraryYear(val);
                  }}
                />
              </div>

              <div className="w-full flex flex-row items-center gap-1">
                <input
                  required
                  type="number"
                  className="w-16"
                  placeholder="16"
                  value={horaryHour ?? ""}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value);
                    if (Number.isNaN(parsed)) {
                      setHoraryHour(null);
                      return;
                    }

                    let val = parsed;
                    if (val < 0) val = 0;
                    if (val > 23) val = 23;
                    setHoraryHour(val);
                  }}
                />
                :
                <input
                  required
                  type="number"
                  className="w-16"
                  placeholder="30"
                  value={horaryMinutes ?? ""}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value);
                    if (Number.isNaN(parsed)) {
                      setHoraryMinutes(null);
                      return;
                    }

                    let val = parsed;
                    if (val < 0) val = 0;
                    if (val > 59) val = 59;
                    setHoraryMinutes(val);
                  }}
                />
              </div>
            </div>

            <CitySearch
              initialCoordinates={currentCity}
              onSelect={selectCity}
            />

            <p className="rounded-[1.15rem] border border-amber-200/12 bg-white/[0.03] px-4 py-3 text-sm leading-6 text-amber-100/82">
              A carta será erguida para a data e a hora informadas por você. O preenchimento inicial usa apenas o horário atual como conveniência.
            </p>

            <button
              type="submit"
              className="default-btn"
              onClick={(e) => {
                e.preventDefault();
                if (horaryForm.current && horaryForm.current.checkValidity()) {
                  getHoraryChart();
                } else {
                  horaryForm.current?.reportValidity();
                }
              }}
            >
              Gerar Carta Horária
            </button>
          </form>
        )}

        {menu === "electional" && (
          <form
            ref={electionalForm}
            className="w-full flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (
                electionalForm.current &&
                electionalForm.current.checkValidity()
              ) {
                getElectionalChart();
              } else {
                electionalForm.current?.reportValidity();
              }
            }}
          >
            {profiles.length > 0 && (
              <>
                <span className="section-copy text-sm">
                  Mapa natal de refer{"\u00ea"}ncia:
                </span>
                <PresavedChartsDropdown
                  selectedProfileId={chartProfile?.id}
                  onChange={(profile) => setChartProfile(profile)}
                />
              </>
            )}

            <input
              required
              className="w-full"
              placeholder="Evento"
              value={electionalEvent}
              onChange={(e) => setElectionalEvent(e.target.value)}
            />

            <textarea
              required
              rows={3}
              className="w-full rounded-[1.15rem] border border-amber-200/14 bg-white/[0.03] px-4 py-3 text-sm leading-6 text-amber-50 outline-none transition-colors placeholder:text-amber-100/45 focus:border-amber-200/35"
              placeholder="Objetivo declarado"
              value={electionalObjective}
              onChange={(e) => setElectionalObjective(e.target.value)}
            />

            <input
              required
              className="w-full"
              placeholder="Ação a ser iniciada"
              value={electionalAction}
              onChange={(e) => setElectionalAction(e.target.value)}
            />

            <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
              <div className="flex w-full flex-row justify-between gap-1">
                <input
                  required
                  className="w-1/3"
                  placeholder="Dia"
                  type="number"
                  value={electionalDay ?? ""}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value);
                    if (Number.isNaN(parsed)) {
                      setElectionalDay(null);
                      return;
                    }
                    setElectionalDay(Math.min(31, Math.max(1, parsed)));
                  }}
                />
                <select
                  required
                  className="w-1/2"
                  value={electionalMonth}
                  onChange={(e) =>
                    setElectionalMonth(Number.parseInt(e.target.value))
                  }
                >
                  {monthsNames.map((month, index) => (
                    <option key={index} value={index + 1}>
                      {month}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="number"
                  className="w-20"
                  value={electionalYear ?? ""}
                  placeholder="Ano"
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value);
                    if (Number.isNaN(parsed)) {
                      setElectionalYear(null);
                      return;
                    }
                    setElectionalYear(Math.min(2999, Math.max(0, parsed)));
                  }}
                />
              </div>

              <div className="w-full flex flex-row items-center gap-1">
                <input
                  required
                  type="number"
                  className="w-16"
                  placeholder="16"
                  value={electionalHour ?? ""}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value);
                    if (Number.isNaN(parsed)) {
                      setElectionalHour(null);
                      return;
                    }
                    setElectionalHour(Math.min(23, Math.max(0, parsed)));
                  }}
                />
                :
                <input
                  required
                  type="number"
                  className="w-16"
                  placeholder="30"
                  value={electionalMinutes ?? ""}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value);
                    if (Number.isNaN(parsed)) {
                      setElectionalMinutes(null);
                      return;
                    }
                    setElectionalMinutes(Math.min(59, Math.max(0, parsed)));
                  }}
                />
              </div>
            </div>

            <CitySearch
              initialCoordinates={currentCity}
              onSelect={selectCity}
            />

            <p className="rounded-[1.15rem] border border-amber-200/12 bg-white/[0.03] px-4 py-3 text-sm leading-6 text-amber-100/82">
              O relatório é técnico e não emite julgamento automático.
            </p>

            <button
              type="submit"
              className="default-btn"
            >
              Gerar Eleição
            </button>
          </form>
        )}

        {menu === "solarReturn" && (
          <>
            <PresavedChartsDropdown
              selectedProfileId={chartProfile?.id}
              onChange={(profile) => setChartProfile(profile)}
            />
            <form
              ref={solarReturnForm}
              className="w-full flex flex-col items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  solarReturnForm.current &&
                  solarReturnForm.current.checkValidity()
                ) {
                  getPlanetReturn("solar");
                } else {
                  solarReturnForm.current?.reportValidity();
                }
              }}
            >
              <input
                required
                className="w-full"
                placeholder="Ano Rev. Solar"
                type="number"
                onChange={(e) => {
                  if (e.target.value.length > 0) {
                    let number = Number.parseInt(e.target.value);
                    if (number < 0) number = 0;
                    if (number > 3000) number = 2999;
                    setSolarYear(number);
                    e.target.value = number.toString();
                  }
                }}
              />

              <button
                type="submit"
                onClick={(e) => {
                  e.preventDefault();
                  if (
                    solarReturnForm.current &&
                    solarReturnForm.current.checkValidity()
                  ) {
                    getPlanetReturn("solar");
                  } else {
                    solarReturnForm.current?.reportValidity();
                  }
                }}
                className="default-btn"
              >
                Revolução Solar
              </button>
            </form>
          </>
        )}

        {menu === "lunarReturn" && (
          <>
            <PresavedChartsDropdown
              selectedProfileId={chartProfile?.id}
              onChange={(newProfile) => setChartProfile(newProfile)}
            />
            <form
              ref={lunarReturnForm}
              className="w-full flex flex-col justify-between gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  lunarReturnForm.current &&
                  lunarReturnForm.current.checkValidity()
                ) {
                  getPlanetReturn("lunar");
                } else {
                  lunarReturnForm.current?.reportValidity();
                }
              }}
            >
              <div className="w-full flex flex-row justify-between gap-1">
                <input
                  required
                  className="w-1/3"
                  placeholder="Dia"
                  type="number"
                  onChange={(e) => {
                    if (e.target.value.length > 0) {
                      let val = Number.parseInt(e.target.value);
                      if (val < 1) val = 1;
                      if (val > 31) val = 31;
                      setLunarDay(val);
                      e.target.value = val.toString();
                    }
                  }}
                />

                <select
                  required
                  className="w-1/2"
                  value={lunarMonth}
                  onChange={(e) =>
                    setLunarMonth(Number.parseInt(e.target.value))
                  }
                >
                  {monthsNames.map((month, index) => (
                    <option key={index} value={index + 1}>
                      {month}
                    </option>
                  ))}
                </select>

                <input
                  required
                  type="number"
                  className="w-20"
                  placeholder="Ano"
                  onChange={(e) => {
                    if (e.target.value.length > 0) {
                      let val = Number.parseInt(e.target.value);
                      if (val < 0) val = 0;
                      setLunarYear(val);
                      e.target.value = val.toString();
                    }
                  }}
                />
              </div>

              <button
                type="submit"
                onClick={(e) => {
                  e.preventDefault();
                  if (
                    lunarReturnForm.current &&
                    lunarReturnForm.current.checkValidity()
                  ) {
                    getPlanetReturn("lunar");
                  } else {
                    lunarReturnForm.current?.reportValidity();
                  }
                }}
                className="default-btn"
              >
                Revolução Lunar
              </button>
            </form>
          </>
        )}

        {menu === "sinastry" && (
          <>
            <span className="section-copy text-sm">Primeiro mapa:</span>
            <PresavedChartsDropdown
              selectedProfileId={chartProfile?.id}
              onChange={(profile) => setChartProfile(profile)}
            />

            <span className="section-copy text-sm">Segundo mapa:</span>
            <PresavedChartsDropdown
              selectedProfileId={sinastryProfile?.id}
              onChange={(profile) => setSinastryProfile(profile)}
            />

            <button
              onClick={() => makeSinastryCharts()}
              className="default-btn"
            >
              Gerar sinastria
            </button>
          </>
        )}

        {menu === "secondaryProgressions" && (
          <form
            ref={progressionForm}
            className="w-full flex flex-col justify-between gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              makeSecondaryProgression();
            }}
          >
            <span className="section-copy text-sm">Selecione o mapa:</span>
            <PresavedChartsDropdown
              selectedProfileId={chartProfile?.id}
              onChange={(profile) => setChartProfile(profile)}
            />

            <div className="flex flex-row items-center gap-2">
              <label className="text-nowrap">Número de anos:</label>
              <input
                required
                type="number"
                placeholder="ex: 30"
                className="w-full"
                value={progressionYear ?? ""}
                onChange={(e) => {
                  const parsed = Number.parseInt(e.target.value);
                  if (Number.isNaN(parsed)) {
                    setProgressionYear(undefined);
                    return;
                  }

                  let val = parsed;
                  if (val < 0) val = 0;
                  setProgressionYear(val);
                }}
              />
            </div>

            <button
              type="submit"
              className="default-btn"
            >
              Gerar Progressão
            </button>
          </form>
        )}

        {menu === "profection" && (
          <form
            ref={profectionForm}
            className="w-full flex flex-col justify-between gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              makeProfection();
            }}
          >
            <span className="section-copy text-sm">Selecione o mapa:</span>
            <PresavedChartsDropdown
              selectedProfileId={chartProfile?.id}
              onChange={(profile) => setChartProfile(profile)}
            />

            <div className="flex flex-row items-center gap-2">
              <label className="text-nowrap">Número de anos:</label>
              <input
                required
                type="number"
                placeholder="ex: 30"
                className="w-full"
                value={profectionYear ?? ""}
                onChange={(e) => {
                  const parsed = Number.parseInt(e.target.value);
                  if (Number.isNaN(parsed)) {
                    setProfectionYear(undefined);
                    return;
                  }

                  let val = parsed;
                  if (val < 0) val = 0;
                  setProfectionYear(val);
                }}
              />
            </div>

            <button
              type="submit"
              className="default-btn"
            >
              Gerar Profecção
            </button>
          </form>
        )}

        {menu === "momentMap" && (
          <>
            <CitySearch
              onSelect={selectCity}
            />
            <button
              className="default-btn"
              onClick={() => getMomentBirthChart()}
            >
              Gerar Mapa
            </button>
          </>
        )}

        {feedbackMessage && (
          <p className="rounded-[1.15rem] border border-amber-200/14 bg-white/[0.03] px-4 py-3 text-sm leading-6 text-amber-100/88">
            {feedbackMessage}
          </p>
        )}

        {/* Back btn */}
        {menu !== "home" && (
          <button
            className="default-btn"
            onClick={() => openMenu("home")}
          >
            Voltar
          </button>
        )}

        <span
          className={`w-full text-start flex flex-row items-center justify-center gap-3 mt-2 ${loading ? "opacity-100" : "opacity-0"
            }`}
        >
          <Spinner />
          <span>Carregando...</span>
        </span>
      </div>
    </Container>

  const getChartContent = (): JSX.Element | null => {
    switch (activeChart) {
      case "birth":
        return birthChart ? <div className="w-full flex flex-col items-center">
          <div className="w-full text-left flex flex-col items-center mb-4">
            <ChartAndData
              arabicParts={arabicParts}
              title={`Mapa Natal - ${profileName}`}
              innerChart={birthChart}
              chartDateProps={{
                chartType: "birth",
                birthChart,
              }}
            />
          </div>
        </div> : null;

      case "horary":
        return horaryChart ? <HoraryChart /> : null;

      case "electional":
        return electionalChart ? <ElectionalChart /> : null;

      case "solarReturn":
      case "lunarReturn":
        return returnChart ? <ReturnChart /> : null;

      case "lunarDerivedReturn":
        return lunarDerivedChart && archArabicParts && arabicParts ? (
          <LunarDerivedChart />
        ) : null;

      case "sinastry":
        return sinastryChart ? (
          <SinastryChart
            sinastryChart={sinastryChart}
            sinastryProfileName={sinastryProfile?.name}
          />
        ) : null;

      case "progression":
        return <SecondaryProgressionChart />;

      case "profection":
        return <ProfectionChart />;

      default: return null;
    }
  }

  if (!isClientReady) {
    return <Container className="w-[90%] md:w-1/4 h-[416px] md:h-[428px] flex flex-col items-center justify-center space-y-3 ">
      <Spinner size="16" />
      <span className="pl-5">Carregando...</span>
    </Container>
  }

  return (
    <div className="mt-8 flex min-h-[50vh] w-full flex-col items-center justify-center gap-2">
      {!canRenderChart() ? getInitialMenuContent() :
        <>
          {isTransitioning && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className={`absolute w-full h-full top-0 md:top-auto md:h-[108%] px-3 md:px-0 bg-white/10 backdrop-blur-sm flex flex-col items-center justify-center z-10 
                  md:rounded-2xl transition-all duration-200 ease-in-out opacity-0 animate-[fadeIn_0.2s_forwards]`}
              >
                <Spinner size="16" />
                <h2 className="font-bold text-lg pl-10 mt-3">Carregando...</h2>
              </div>
            </div>
          )}

          <div
            className={`${isTransitioning ? "opacity-0" : "opacity-100"
              } w-full flex items-center justify-center`}
          >
            {getChartContent()}
          </div>
        </>}

      {/* {_getDebugData()} */}

    </div>
  );
}




