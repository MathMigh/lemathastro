import { spawn } from "node:child_process";
import { once } from "node:events";
import process from "node:process";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const port = Number(process.env.JYOTISH_VERIFY_PORT ?? "3217");
const host = "127.0.0.1";
const cwd = process.cwd();
const nextBin = path.join(cwd, "node_modules", "next", "dist", "bin", "next");

const payload = {
  primary: {
    year: 2001,
    month: 4,
    day: 21,
    time: "06:45",
    gender: "male",
    coordinates: {
      name: "Barra Mansa, Rio de Janeiro, Brasil",
      latitude: -22.5441,
      longitude: -44.1719,
    },
  },
  transit: {
    year: 2026,
    month: 4,
    day: 25,
    time: "12:00",
    gender: "male",
    coordinates: {
      name: "Barra Mansa, Rio de Janeiro, Brasil",
      latitude: -22.5441,
      longitude: -44.1719,
    },
  },
  ayanamsa: "lahiri",
  config: {
    showAdvanced: true,
    mrityuBhagaRules: "sarvartha-chintamani",
  },
  question: "Meu relacionamento atual vai avancar para compromisso?",
  eventType: "casamento e compromisso",
  selectedYear: 2026,
};

const alternatePayload = {
  ...payload,
  config: {
    ...payload.config,
    mrityuBhagaRules: "phala-deepika",
  },
};

const questionlessPayload = (() => {
  const clone = { ...payload };
  delete clone.question;
  return clone;
})();

const eventlessMuhurtaPayload = (() => {
  const clone = { ...payload };
  delete clone.eventType;
  return clone;
})();

const compatibilityPayload = {
  ...payload,
  partner: {
    year: 2002,
    month: 9,
    day: 14,
    time: "18:20",
    gender: "female",
    coordinates: {
      name: "Rio de Janeiro, Rio de Janeiro, Brasil",
      latitude: -22.9068,
      longitude: -43.1729,
    },
  },
};

const kalachakraPayload = {
  ...payload,
  config: {
    ...payload.config,
    secondaryDasha: "kalachakra",
    kalachakraCycleMode: "progressive-group",
  },
};

const kalachakraCyclicPayload = {
  ...payload,
  config: {
    ...payload.config,
    secondaryDasha: "kalachakra",
    kalachakraCycleMode: "cyclic-pada",
  },
};

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function postSuite(url, body) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function waitForServer(url) {
  const startedAt = Date.now();
  let lastError;

  while (Date.now() - startedAt < 90000) {
    try {
      const response = await postSuite(url, payload);

      if (response.ok) {
        return response;
      }

      lastError = new Error(`API respondeu ${response.status}`);
    } catch (error) {
      lastError = error;
    }

    await delay(1500);
  }

  throw lastError ?? new Error("Servidor local do Jyotish nao respondeu em 90s.");
}

const child = spawn(process.execPath, [nextBin, "dev", "-p", String(port), "-H", host], {
  cwd,
  env: {
    ...process.env,
    NODE_ENV: "development",
  },
  stdio: ["ignore", "pipe", "pipe"],
});

let output = "";
child.stdout.on("data", (chunk) => {
  output += chunk.toString();
});
child.stderr.on("data", (chunk) => {
  output += chunk.toString();
});

try {
  const response = await waitForServer(`http://${host}:${port}/api/vedic`);
  const suite = await response.json();
  const janma = suite?.modules?.janma;

  assert(janma, "Modulo Janma ausente na suite.");
  assert(suite?.config?.mrityuBhagaRules === "sarvartha-chintamani", "Config de Mrityu Bhaga nao retornou corretamente.");
  assert(Array.isArray(janma.sections) && janma.sections.length > 0, "Janma sem secoes renderizadas.");

  const sectionTitles = janma.sections.map((section) => section.title);
  assert(sectionTitles.includes("Lagnas Especiais e Padas"), "Secao de lagnas especiais nao encontrada.");
  assert(sectionTitles.includes("Pushkara, Gandanta, Sandhis e Mrityu"), "Secao de pontos sensiveis nao encontrada.");
  assert(sectionTitles.includes("Casa, Senhor, Karaka, Varga e Dasha"), "Painel tematico nao encontrado.");
  assert(sectionTitles.includes("Nakshatras e Padas"), "Secao de Nakshatras nao encontrada.");
  assert(sectionTitles.includes("Krishnamurti Paddhati (KP)"), "Secao KP nao encontrada.");
  assert(sectionTitles.includes("Significadores KP"), "Secao Significadores KP nao encontrada.");
  assert(sectionTitles.includes("Promessa Cuspal KP"), "Secao Promessa Cuspal KP nao encontrada.");

  const specialSection = janma.sections.find((section) => section.title === "Lagnas Especiais e Padas");
  const sensitiveSection = janma.sections.find((section) => section.title === "Pushkara, Gandanta, Sandhis e Mrityu");
  const nakshatraSection = janma.sections.find((section) => section.title === "Nakshatras e Padas");
  const astronomySection = janma.sections.find((section) => section.title === "Configuracoes Tecnicas");
  const yogaSection = janma.sections.find((section) => section.title === "Yogas Detectados");
  const yogaCatalogSection = janma.sections.find((section) => section.title === "Catalogo de Yogas");
  const yogaValidationSection = janma.sections.find((section) => section.title === "Validacao dos Yogas");
  const kpSection = janma.sections.find((section) => section.title === "Krishnamurti Paddhati (KP)");
  const kpSignificatorsSection = janma.sections.find((section) => section.title === "Significadores KP");
  const kpPromiseSection = janma.sections.find((section) => section.title === "Promessa Cuspal KP");
  const dasha = suite?.modules?.dasha;
  const muhurta = suite?.modules?.muhurta;
  const varshaphala = suite?.modules?.varshaphala;
  const prashna = suite?.modules?.prashna;

  const specialNames = (specialSection?.items ?? []).map((item) => item.name);
  assert(specialNames.includes("Sri Lagna"), "Sri Lagna nao apareceu nos itens do modulo.");
  assert(specialNames.includes("Pranapada Lagna"), "Pranapada Lagna nao apareceu nos itens do modulo.");
  assert(specialNames.includes("Indu Lagna"), "Indu Lagna nao apareceu nos itens do modulo.");
  assert(specialNames.includes("Upapada Lagna / A12"), "Upapada Lagna nao apareceu destacado.");

  const astronomyNames = (astronomySection?.items ?? []).map((item) => item.name);
  assert(astronomyNames.includes("SID"), "SID nao apareceu na camada astronomica auditavel.");
  assert(astronomyNames.includes("Planetas externos"), "Nota metodologica sobre planetas externos nao apareceu.");
  assert(janma.report.includes("SID (hora sideral local):"), "SID nao apareceu no relatorio textual do Janma.");

  const sensitiveNames = (sensitiveSection?.items ?? []).map((item) => item.name);
  assert(sensitiveNames.includes("Escola do Mrityu Bhaga"), "Escola do Mrityu Bhaga nao apareceu no bloco sensivel.");
  assert(sensitiveNames.includes("Pontos em Mrityu Bhaga"), "Contador de Mrityu Bhaga nao apareceu.");

  const nakshatraProfileTable = (nakshatraSection?.tables ?? []).find((table) => table.title === "Perfil de Nakshatra do D1");
  assert(nakshatraProfileTable, "Tabela Perfil de Nakshatra do D1 nao encontrada.");
  assert(nakshatraProfileTable.columns.includes("Shakti"), "Coluna Shakti ausente no perfil de Nakshatra.");
  assert(nakshatraProfileTable.columns.includes("Natureza"), "Coluna Natureza ausente no perfil de Nakshatra.");
  const yogaMatrixTable = (yogaSection?.tables ?? []).find((table) => table.title === "Matriz tecnica dos yogas");
  assert(yogaMatrixTable, "Tabela Matriz tecnica dos yogas nao encontrada.");
  assert(yogaMatrixTable.columns.includes("Regra"), "Coluna Regra ausente na matriz tecnica dos yogas.");
  assert(yogaMatrixTable.columns.includes("Bhanga / excecao"), "Coluna Bhanga / excecao ausente na matriz tecnica dos yogas.");
  const yogaCatalogTable = (yogaCatalogSection?.tables ?? []).find(
    (table) => table.title === "Familias, cobertura e ocorrencia"
  );
  assert(yogaCatalogTable, "Tabela de catalogo de yogas nao encontrada.");
  const daridraFamilyRow = yogaCatalogTable.rows.find((row) => row[0] === "Daridra Yogas");
  const arishtaFamilyRow = yogaCatalogTable.rows.find((row) => row[0] === "Arishta Yogas");
  const nabhasaFamilyRow = yogaCatalogTable.rows.find((row) => row[0] === "Nabhasa Yogas");
  const sanyasaFamilyRow = yogaCatalogTable.rows.find((row) => row[0] === "Sanyasa Yogas");
  const pravrajyaFamilyRow = yogaCatalogTable.rows.find((row) => row[0] === "Pravrajya Yogas");
  const nodalFamilyRow = yogaCatalogTable.rows.find((row) => row[0] === "Yogas de Rahu/Ketu");
  assert(daridraFamilyRow?.[2] === "Cobertura parcial", "Daridra Yogas voltaram a ficar sem cobertura parcial.");
  assert(arishtaFamilyRow?.[2] === "Cobertura parcial", "Arishta Yogas voltaram a ficar sem cobertura parcial.");
  assert(nabhasaFamilyRow?.[2] === "Cobertura parcial", "Nabhasa Yogas voltaram a ficar sem cobertura parcial.");
  assert(nabhasaFamilyRow?.[3] !== "--", "Nabhasa Yogas deixaram de aparecer no recorte natal de regressao.");
  assert(sanyasaFamilyRow?.[2] === "Cobertura parcial", "Sanyasa Yogas voltaram a ficar sem cobertura parcial.");
  assert(pravrajyaFamilyRow?.[2] === "Cobertura parcial", "Pravrajya Yogas voltaram a ficar sem cobertura parcial.");
  assert(nodalFamilyRow?.[2] === "Cobertura parcial", "Yogas de Rahu/Ketu voltaram a ficar sem cobertura parcial.");
  const yogaValidationTable = (yogaValidationSection?.tables ?? []).find(
    (table) => table.title === "Matriz tecnica de validacao"
  );
  assert(yogaValidationTable, "Tabela Matriz tecnica de validacao dos yogas nao encontrada.");
  assert(yogaValidationTable.columns.includes("Familia"), "Coluna Familia ausente na validacao dos yogas.");
  const yogaActorsTable = (yogaValidationSection?.tables ?? []).find(
    (table) => table.title === "Grahas e atores dos yogas"
  );
  assert(yogaActorsTable, "Tabela Grahas e atores dos yogas nao encontrada.");

  const sensitiveTable = (sensitiveSection?.tables ?? []).find((table) => table.title === "Pontos sensiveis do mapa");
  assert(sensitiveTable?.columns.includes("Mrityu Bhaga"), "Coluna de Mrityu Bhaga nao encontrada na tabela sensivel.");
  const kpItemNames = (kpSection?.items ?? []).map((item) => item.name);
  assert(kpItemNames.includes("Ayanamsha KP"), "Item Ayanamsha KP nao apareceu.");
  assert(kpItemNames.includes("Sistema de casas KP"), "Item Sistema de casas KP nao apareceu.");
  const kpCuspsTable = (kpSection?.tables ?? []).find((table) => table.title === "Cuspides KP");
  assert(kpCuspsTable, "Tabela Cuspides KP nao encontrada.");
  assert(kpCuspsTable.columns.includes("Star lord"), "Coluna Star lord ausente nas cuspides KP.");
  assert(kpCuspsTable.columns.includes("Sub-lord"), "Coluna Sub-lord ausente nas cuspides KP.");
  assert(kpCuspsTable.columns.includes("Sub-sub-lord"), "Coluna Sub-sub-lord ausente nas cuspides KP.");
  const kpRulingPlanetsTable = (kpSection?.tables ?? []).find((table) => table.title === "Ruling Planets KP");
  assert(kpRulingPlanetsTable, "Tabela Ruling Planets KP nao encontrada.");
  assert(kpRulingPlanetsTable.rows.length >= 5, "Ruling Planets KP retornaram menos de 5 fatores.");
  const kpSignificatorsTable = (kpSignificatorsSection?.tables ?? []).find(
    (table) => table.title === "Significadores operacionais por planeta"
  );
  assert(kpSignificatorsTable, "Tabela de significadores KP nao encontrada.");
  assert(kpSignificatorsTable.columns.includes("Casas totais"), "Coluna Casas totais ausente na tabela KP.");
  const kpPromiseTable = (kpPromiseSection?.tables ?? []).find(
    (table) => table.title === "Promessa por cúspide"
  );
  assert(kpPromiseTable, "Tabela Promessa por cuspide nao encontrada.");
  assert(kpPromiseTable.columns.includes("Gate"), "Coluna Gate ausente na promessa cuspal KP.");
  const kpThemeTable = (kpPromiseSection?.tables ?? []).find(
    (table) => table.title === "Temas KP prioritarios"
  );
  assert(kpThemeTable, "Tabela de temas KP prioritarios nao encontrada.");
  assert(kpThemeTable.rows.length >= 4, "Tabela de temas KP voltou curta demais.");
  assert(dasha?.sections?.some((section) => section.title === "Dashas e Periodos"), "Secao base de Dasha nao encontrada.");
  assert(
    dasha?.sections?.some((section) => section.title === "Comparativo Tecnico de Familias de Dasha"),
    "Comparativo tecnico de Dasha nao encontrado."
  );
  assert(muhurta?.sections?.some((section) => section.title === "Camada Noturna Complementar"), "Secao noturna do Muhurta nao encontrada.");
  assert(muhurta?.sections?.some((section) => section.title === "Panchanga Shuddhi do Evento"), "Secao de Panchanga Shuddhi do Muhurta nao encontrada.");
  assert(varshaphala?.sections?.some((section) => section.title === "Tajika Operacional"), "Secao Tajika Operacional nao encontrada.");
  assert(prashna?.sections?.some((section) => section.title === "Prashna Jyotish"), "Secao base de Prashna nao encontrada.");
  assert(prashna?.sections?.some((section) => section.title === "Combinacoes de Prashna"), "Secao de combinacoes de Prashna nao encontrada.");
  assert(prashna?.sections?.some((section) => section.title === "Malha do Quesito"), "Secao Malha do Quesito nao encontrada.");
  assert(prashna?.sections?.some((section) => section.title === "Argala do Quesito"), "Secao Argala do Quesito nao encontrada.");
  assert(prashna?.sections?.some((section) => section.title === "Regras Escolares de Prashna"), "Secao escolar de Prashna nao encontrada.");

  const muhurtaCoreSection = muhurta?.sections?.find((section) => section.title === "Muhurta");
  const muhurtaFitSection = muhurta?.sections?.find((section) => section.title === "Panchanga Shuddhi do Evento");
  const muhurtaCoreItemNames = (muhurtaCoreSection?.items ?? []).map((item) => item.name);
  assert(muhurtaCoreItemNames.includes("Vara"), "Item Vara nao apareceu no Muhurta.");
  assert(muhurtaCoreItemNames.includes("Yoga"), "Item Yoga nao apareceu no Muhurta.");
  assert(muhurtaCoreItemNames.includes("Karana"), "Item Karana nao apareceu no Muhurta.");

  const muhurtaFitItemNames = (muhurtaFitSection?.items ?? []).map((item) => item.name);
  assert(muhurtaFitItemNames.includes("Adequacao do yoga"), "Adequacao do yoga nao apareceu no Muhurta.");

  const muhurtaFiveLimbsTable = (muhurtaFitSection?.tables ?? []).find(
    (table) => table.title === "Cinco membros do Panchanga do evento"
  );
  assert(muhurtaFiveLimbsTable, "Tabela dos cinco membros do Panchanga do evento nao encontrada.");
  assert(muhurtaFiveLimbsTable.columns.includes("Anga"), "Coluna Anga ausente na tabela dos cinco membros.");

  const muhurtaItems = muhurta?.sections?.flatMap((section) => section.items ?? []) ?? [];
  const horaItem = muhurtaItems.find((item) => item.name === "Hora planetaria");
  const durmuhurtaItem = muhurtaItems.find((item) => item.name === "Durmuhurta");
  const nextWindowItem = muhurtaItems.find((item) => item.name === "Proxima faixa limpa");
  assert(horaItem?.status === "implemented", "Hora planetaria voltou a sair sem status implementado no Muhurta.");
  assert(durmuhurtaItem?.status === "implemented", "Durmuhurta voltou a sair sem status implementado no Muhurta.");
  assert(nextWindowItem?.status === "implemented", "Proxima faixa limpa voltou a sair sem status implementado no Muhurta.");
  assert(!muhurtaItems.some((item) => item.status === "mixed"), "Muhurta voltou a emitir item mixed no payload principal.");

  const prashnaCombinationSection = prashna?.sections?.find((section) => section.title === "Combinacoes de Prashna");
  const prashnaContactSection = prashna?.sections?.find((section) => section.title === "Malha do Quesito");
  const prashnaArgalaSection = prashna?.sections?.find((section) => section.title === "Argala do Quesito");
  const prashnaCombinationItems = (prashnaCombinationSection?.items ?? []).map((item) => item.name);
  assert(prashnaCombinationItems.includes("Ambiguidade da triagem"), "Item Ambiguidade da triagem nao apareceu no Prashna.");
  assert(prashnaCombinationItems.includes("Cadencia do regente do quesito"), "Item de cadencia do regente nao apareceu no Prashna.");
  assert(prashnaCombinationItems.includes("Regente do Pada da pergunta"), "Item do regente do pada nao apareceu no Prashna.");

  const prashnaThemeTraceTable = (prashnaCombinationSection?.tables ?? []).find(
    (table) => table.title === "Triagem textual do tema"
  );
  assert(prashnaThemeTraceTable, "Tabela de triagem textual do tema nao encontrada.");
  assert(prashnaThemeTraceTable.columns.includes("Palavras-chave"), "Coluna Palavras-chave ausente na triagem textual.");

  const prashnaAnchorsTable = (prashnaContactSection?.tables ?? []).find(
    (table) => table.title === "Ancoras estruturais do quesito"
  );
  assert(prashnaAnchorsTable, "Tabela de ancoras estruturais do quesito nao encontrada.");
  assert(prashnaAnchorsTable.columns.includes("Movimento"), "Coluna Movimento ausente na malha do quesito.");

  const prashnaArgalaItems = (prashnaArgalaSection?.items ?? []).map((item) => item.name);
  assert(prashnaArgalaItems.includes("Pressao argalica do quesito"), "Item de pressao argalica nao apareceu no Prashna.");

  const alternateResponse = await postSuite(`http://${host}:${port}/api/vedic`, alternatePayload);
  assert(alternateResponse.ok, "Suite alternativa do Mrityu Bhaga falhou.");
  const alternateSuite = await alternateResponse.json();
  const alternateJanma = alternateSuite?.modules?.janma;
  const alternateSensitiveSection = alternateJanma?.sections?.find(
    (section) => section.title === "Pushkara, Gandanta, Sandhis e Mrityu"
  );
  const schoolItem = (alternateSensitiveSection?.items ?? []).find(
    (item) => item.name === "Escola do Mrityu Bhaga"
  );
  assert(alternateSuite?.config?.mrityuBhagaRules === "phala-deepika", "Config alternativa de Mrityu Bhaga nao retornou corretamente.");
  assert(schoolItem?.value === "phala-deepika", "Secao sensivel nao refletiu o modo Phala Deepika.");

  const compatibilityResponse = await postSuite(`http://${host}:${port}/api/vedic`, compatibilityPayload);
  assert(compatibilityResponse.ok, "Suite de Vivaha falhou.");
  const compatibilitySuite = await compatibilityResponse.json();
  const vivaha = compatibilitySuite?.modules?.vivaha;
  assert(vivaha?.sections?.some((section) => section.title === "Vivaha Jyotish"), "Secao base de Vivaha nao encontrada.");
  assert(vivaha?.sections?.some((section) => section.title === "Estrutura Relacional"), "Secao estrutural do Vivaha nao encontrada.");
  assert(vivaha?.sections?.some((section) => section.title === "Kuja Dosha"), "Secao de Kuja Dosha nao encontrada.");
  assert(vivaha?.sections?.some((section) => section.title === "Vivaha Avancado"), "Secao avancada do Vivaha nao encontrada.");

  const kalachakraResponse = await postSuite(`http://${host}:${port}/api/vedic`, kalachakraPayload);
  assert(kalachakraResponse.ok, "Suite de Kalachakra falhou.");
  const kalachakraSuite = await kalachakraResponse.json();
  const kalachakraDasha = kalachakraSuite?.modules?.dasha;
  const kalachakraFocusSection = kalachakraDasha?.sections?.find(
    (section) => section.title === "Foco da Dasha Secundaria: Kalachakra"
  );
  assert(kalachakraFocusSection, "Secao de foco do Kalachakra nao encontrada.");
  const kalachakraFocusItems = (kalachakraFocusSection?.items ?? []).map((item) => item.name);
  assert(kalachakraFocusItems.includes("Chakra natal classico"), "Item Chakra natal classico nao apareceu no foco do Kalachakra.");
  assert(kalachakraFocusItems.includes("Modo escolar do ciclo"), "Item Modo escolar do ciclo nao apareceu no foco do Kalachakra.");
  assert(kalachakraFocusItems.includes("Amsa, Deha e Jeeva"), "Item Amsa, Deha e Jeeva nao apareceu no foco do Kalachakra.");
  assert(kalachakraFocusItems.includes("Proximo salto escolar"), "Item Proximo salto escolar nao apareceu no foco do Kalachakra.");
  assert(kalachakraFocusItems.includes("Dasha classica no ciclo natal"), "Item Dasha classica no ciclo natal nao apareceu no foco do Kalachakra.");
  const kalachakraMatrixTable = (kalachakraFocusSection?.tables ?? []).find(
    (table) => table.title === "Kalachakra classico - matriz do chakra natal"
  );
  assert(kalachakraMatrixTable, "Tabela classica do chakra natal nao encontrada.");
  assert(kalachakraMatrixTable.columns.includes("Amsa"), "Coluna Amsa ausente na matriz classica do Kalachakra.");
  const kalachakraCycleTable = (kalachakraFocusSection?.tables ?? []).find(
    (table) => table.title === "Kalachakra classico - ciclo do pada natal"
  );
  assert(kalachakraCycleTable, "Tabela do ciclo natal do pada nao encontrada.");
  assert(kalachakraCycleTable.columns.includes("Nakshatra"), "Coluna Nakshatra ausente no ciclo natal do Kalachakra.");
  assert(kalachakraCycleTable.columns.includes("Ativa"), "Coluna Ativa ausente no ciclo natal do Kalachakra.");
  const kalachakraScoreTable = (kalachakraFocusSection?.tables ?? []).find(
    (table) => table.title === "Scorecard Kalachakra classico"
  );
  assert(kalachakraScoreTable, "Scorecard classico do Kalachakra nao encontrado.");
  assert(
    kalachakraDasha?.validations?.some((validation) => validation.method === "classical-kalachakra-pada-cycle-v2"),
    "Validacao classica do Kalachakra nao apareceu."
  );
  const kalachakraModeItem = (kalachakraFocusSection?.items ?? []).find((item) => item.name === "Modo escolar do ciclo");
  const kalachakraJumpItem = (kalachakraFocusSection?.items ?? []).find((item) => item.name === "Proximo salto escolar");
  assert(kalachakraModeItem?.value === "Progressivo por grupo", "Modo escolar padrao do Kalachakra nao refletiu o payload.");
  assert(typeof kalachakraJumpItem?.value === "string" && String(kalachakraJumpItem.value).includes("pada"), "Proximo salto escolar nao voltou legivel.");

  const kalachakraCyclicResponse = await postSuite(`http://${host}:${port}/api/vedic`, kalachakraCyclicPayload);
  assert(kalachakraCyclicResponse.ok, "Suite ciclica do Kalachakra falhou.");
  const kalachakraCyclicSuite = await kalachakraCyclicResponse.json();
  const kalachakraCyclicSection = kalachakraCyclicSuite?.modules?.dasha?.sections?.find(
    (section) => section.title === "Foco da Dasha Secundaria: Kalachakra"
  );
  const kalachakraCyclicModeItem = (kalachakraCyclicSection?.items ?? []).find(
    (item) => item.name === "Modo escolar do ciclo"
  );
  const kalachakraCyclicJumpItem = (kalachakraCyclicSection?.items ?? []).find(
    (item) => item.name === "Proximo salto escolar"
  );
  assert(kalachakraCyclicModeItem?.value === "Ciclico no mesmo pada", "Modo ciclico do Kalachakra nao refletiu o payload.");
  assert(
    kalachakraJumpItem?.value !== kalachakraCyclicJumpItem?.value,
    "Modos escolares do Kalachakra nao alteraram o proximo salto esperado."
  );

  const questionlessResponse = await postSuite(`http://${host}:${port}/api/vedic`, questionlessPayload);
  assert(questionlessResponse.ok, "Suite de Prashna sem pergunta falhou.");
  const questionlessSuite = await questionlessResponse.json();
  const questionlessPrashna = questionlessSuite?.modules?.prashna;
  const questionlessItems = questionlessPrashna?.sections?.flatMap((section) => section.items ?? []) ?? [];
  const questionItem = questionlessItems.find((item) => item.name === "Pergunta");
  const themeItem = questionlessItems.find((item) => item.name === "Tema reconhecido");
  assert(questionItem?.status === "implemented", "Prashna sem pergunta voltou a marcar o item Pergunta como nao implementado.");
  assert(themeItem?.status === "implemented", "Prashna sem pergunta voltou a marcar o tema como nao implementado.");
  assert(
    questionlessPrashna?.validations?.some((validation) => validation.method === "prashna-textual-anchor"),
    "Prashna sem pergunta nao retornou o alerta textual esperado."
  );

  const eventlessMuhurtaResponse = await postSuite(`http://${host}:${port}/api/vedic`, eventlessMuhurtaPayload);
  assert(eventlessMuhurtaResponse.ok, "Suite de Muhurta sem eventType falhou.");
  const eventlessMuhurtaSuite = await eventlessMuhurtaResponse.json();
  const eventlessMuhurta = eventlessMuhurtaSuite?.modules?.muhurta;
  const eventlessFitSection = eventlessMuhurta?.sections?.find(
    (section) => section.title === "Panchanga Shuddhi do Evento"
  );
  const eventlessProfileItem = (eventlessFitSection?.items ?? []).find(
    (item) => item.name === "Perfil do evento"
  );
  assert(eventlessProfileItem?.status === "implemented", "Muhurta sem eventType voltou a marcar o perfil do evento como nao implementado.");

  console.log("Jyotish regression verification passed.");
} finally {
  child.kill("SIGTERM");
  await Promise.race([once(child, "exit"), delay(5000)]);
  if (!child.killed) {
    child.kill("SIGKILL");
  }
  if (process.env.DEBUG_JYOTISH_VERIFY === "1" && output.trim()) {
    console.log(output);
  }
}
