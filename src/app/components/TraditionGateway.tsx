import Link from "next/link";
import {
  FiArrowRight,
  FiCompass,
  FiMoon,
  FiStar,
  FiSun,
  FiTrendingUp,
} from "react-icons/fi";

const westernServices = [
  "Mapa natal",
  "Revolucao solar e lunar",
  "Sinastria",
  "Astrologia horaria",
  "Astrologia eletiva",
  "Astrologia mundana",
  "Transitos planetarios",
];

const chineseServices = [
  "BaZi natal",
  "Sinastria BaZi",
  "Ta Yun e periodos",
  "Zi Wei por palacios",
  "Tong Shu diario",
  "Relatorios .txt",
];

const vedicServices = [
  "Janma Jyotish",
  "Prashna Jyotish",
  "Muhurta",
  "Varshaphala",
  "Dasha Shastra",
  "Gochara",
  "Vivaha Jyotish",
];

function ServiceList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-2 text-sm text-amber-50/76 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item} className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-200/80" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function TraditionGateway() {
  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-6 text-amber-50 md:px-8">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[-8rem] h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="absolute left-[8%] top-[28%] h-32 w-32 rounded-full border border-amber-200/10" />
        <div className="absolute right-[10%] top-[16%] h-44 w-44 rounded-full border border-blue-200/10" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-7xl flex-col">
        <header className="flex flex-col items-center gap-3 py-8 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-full border border-amber-200/45 bg-amber-100/8 text-2xl text-amber-100 shadow-[0_0_45px_rgba(245,214,149,0.18)]">
            <FiCompass />
          </div>
          <div>
            <p className="text-[0.72rem] font-bold uppercase tracking-[0.42em] text-amber-200/80">
              L{"\u00ea"}MathAstro
            </p>
            <h1 className="section-title mt-2 text-4xl font-semibold tracking-[0.08em] text-amber-100 sm:text-6xl">
              Escolha sua Astrologia
            </h1>
            <p className="section-copy mx-auto mt-4 max-w-3xl text-base text-amber-50/74">
              Ocidental, Chinesa e Vedica agora vivem em trilhas separadas, cada uma com
              servicos, relatorios e linguagem propria.
            </p>
          </div>
        </header>

        <section className="grid flex-1 items-stretch gap-4 xl:grid-cols-3">
          <Link
            href="/ocidental"
            className="group panel-surface flex min-h-[25rem] flex-col justify-between rounded-2xl p-6 transition duration-200 hover:-translate-y-1 hover:border-amber-200/50 md:p-8"
          >
            <div>
              <div className="mb-8 flex items-center justify-between gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-full border border-amber-200/35 bg-amber-100/8 text-2xl text-amber-100">
                  <FiSun />
                </div>
                <span className="rounded-full border border-amber-200/25 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.24em] text-amber-100/80">
                  Ocidental
                </span>
              </div>

              <h2 className="section-title text-4xl font-semibold text-amber-50 sm:text-5xl">
                Astrologia Ocidental
              </h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-amber-50/72">
                Entre no ambiente tradicional do L{"\u00ea"}MathAstro com mapas,
                previsoes, relacoes e tecnicas ocidentais.
              </p>
            </div>

            <div>
              <div className="my-7 h-px bg-gradient-to-r from-amber-200/45 to-transparent" />
              <ServiceList items={westernServices} />
              <div className="mt-8 flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.2em] text-amber-100">
                Entrar na Ocidental
                <FiArrowRight className="transition group-hover:translate-x-1" />
              </div>
            </div>
          </Link>

          <Link
            href="/chinesa"
            className="group flex min-h-[25rem] flex-col justify-between rounded-2xl border border-red-500/28 bg-[linear-gradient(180deg,rgba(62,10,13,0.94),rgba(20,10,18,0.94))] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.08)] transition duration-200 hover:-translate-y-1 hover:border-red-300/55 md:p-8"
          >
            <div>
              <div className="mb-8 flex items-center justify-between gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-full border border-red-200/35 bg-red-100/10 text-2xl text-red-100">
                  <FiMoon />
                </div>
                <span className="rounded-full border border-red-200/25 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.24em] text-red-100/85">
                  Chinesa
                </span>
              </div>

              <h2 className="section-title text-4xl font-semibold text-red-50 sm:text-5xl">
                Astrologia Chinesa
              </h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-red-50/76">
                BaZi, Zi Wei Dou Shu, Tong Shu e ciclos Ta Yun em uma suite com cidade,
                periodo e relatorio integrados.
              </p>
            </div>

            <div>
              <div className="my-7 h-px bg-gradient-to-r from-red-200/45 to-transparent" />
              <ServiceList items={chineseServices} />
              <div className="mt-8 flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.2em] text-red-100">
                Entrar na Chinesa
                <FiArrowRight className="transition group-hover:translate-x-1" />
              </div>
            </div>
          </Link>

          <Link
            href="/vedica"
            className="group flex min-h-[25rem] flex-col justify-between rounded-2xl border border-indigo-400/28 bg-[linear-gradient(180deg,rgba(17,22,54,0.96),rgba(10,13,30,0.96))] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.08)] transition duration-200 hover:-translate-y-1 hover:border-indigo-200/55 md:p-8"
          >
            <div>
              <div className="mb-8 flex items-center justify-between gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-full border border-indigo-200/35 bg-indigo-100/10 text-2xl text-indigo-100">
                  <FiStar />
                </div>
                <span className="rounded-full border border-indigo-200/25 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.24em] text-indigo-100/85">
                  Vedica
                </span>
              </div>

              <h2 className="section-title text-4xl font-semibold text-indigo-50 sm:text-5xl">
                Astrologia Vedica
              </h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-indigo-50/76">
                Uma trilha vedica reorganizada nas sete areas classicas do Jyotish,
                com configuracao tecnica, abas internas e relatorios estruturados.
              </p>
            </div>

            <div>
              <div className="my-7 h-px bg-gradient-to-r from-indigo-200/45 to-transparent" />
              <ServiceList items={vedicServices} />
              <div className="mt-8 flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.2em] text-indigo-100">
                Entrar na Vedica
                <FiArrowRight className="transition group-hover:translate-x-1" />
              </div>
            </div>
          </Link>
        </section>

        <footer className="mt-6 flex flex-wrap items-center justify-center gap-2 pb-6 text-xs font-bold uppercase tracking-[0.16em] text-amber-100/70">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/15 px-3 py-1">
            <FiTrendingUp />
            Todas as trilhas geram relatorios
          </span>
        </footer>
      </div>
    </main>
  );
}
