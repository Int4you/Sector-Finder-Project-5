import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import {
  ArrowRight,
  Database,
  Gauge,
  GitBranch,
  Grid3X3,
  LineChart,
  LockKeyhole,
  Radar,
  Search,
  ShieldCheck,
  Target
} from "lucide-react";

const heroTiles = [
  { label: "AI Tokens", value: "+18.7%", tone: "positive" },
  { label: "Semiconductors", value: "+16.2%", tone: "positive" },
  { label: "Healthcare", value: "+6.4%", tone: "neutral" },
  { label: "Energy", value: "-7.3%", tone: "negative" },
  { label: "Clean Energy", value: "-12.8%", tone: "negative" },
  { label: "Peptides", value: "+14.6%", tone: "positive" },
  { label: "Cybersecurity", value: "+9.7%", tone: "neutral" },
  { label: "Cannabis", value: "-6.7%", tone: "negative" }
];

const featureBlocks = [
  {
    icon: <Target className="h-5 w-5" aria-hidden="true" />,
    title: "Today's Market Read",
    text: "Ein kompakter Markt-Read zeigt sofort, wo Kapitaldruck sichtbar ist, wo Abfluss entsteht und welche Rotation als naechstes interessant wird."
  },
  {
    icon: <Grid3X3 className="h-5 w-5" aria-hidden="true" />,
    title: "Sector Heat Rankings",
    text: "Die Heatmap trennt heiss gelaufene Sektoren, abkuehlende Bereiche und schwache Themen in einer schnellen Matrix."
  },
  {
    icon: <GitBranch className="h-5 w-5" aria-hidden="true" />,
    title: "Rotation Framework",
    text: "3-6M-Rotationsthesen, bestaetigte Trends und Overextended Leader werden getrennt, damit starke Gewinner nicht blind als Einstieg wirken."
  },
  {
    icon: <Search className="h-5 w-5" aria-hidden="true" />,
    title: "Asset Drilldown",
    text: "Jeder Basket fuehrt eine Ebene tiefer: Einzelwerte, Performance, Flow Proxy, Risiko, Smart Candidate und TradingView-Chart."
  }
];

const workflowSteps = [
  {
    eyebrow: "01",
    title: "Geldstroeme scannen",
    text: "Das Tool liest kostenlose Kurs- und Volumendaten als Flow Proxy und verdichtet sie pro Sektor, Theme, ETF- und Crypto-Basket."
  },
  {
    eyebrow: "02",
    title: "Rotation bewerten",
    text: "Momentum, relative Staerke, Volumen-Trend und Outflow Risk werden kombiniert, um stabile 3-6M-Kandidaten von ueberdehnten Leadern zu trennen."
  },
  {
    eyebrow: "03",
    title: "Einzelwerte pruefen",
    text: "Im Drilldown siehst du, welche Aktien den Basket wirklich tragen und welche Namen gerade als Watchlist-Kandidat sauberer aussehen."
  }
];

const stats = [
  { label: "Baskets", value: "65" },
  { label: "Sektor-Cluster", value: "12" },
  { label: "Max. Werte je Basket", value: "40" },
  { label: "Refresh-Modus", value: "Manual" }
];

export default function LandingPage() {
  return (
    <main className="min-h-[100dvh] overflow-x-hidden bg-[#f6f7f9] text-[var(--ink)]">
      <section className="relative min-h-[100dvh] overflow-hidden bg-[#20252b] text-white">
        <HeroMarketScene />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(32,37,43,0.92)_0%,rgba(32,37,43,0.72)_44%,rgba(32,37,43,0.28)_100%)]" />

        <header className="relative z-10 mx-auto flex w-full max-w-[1500px] items-center justify-between gap-3 px-4 py-4 sm:gap-4 sm:px-6 lg:px-8">
          <Link className="inline-flex min-h-11 min-w-0 items-center gap-3 text-sm font-semibold" href="/">
            <span className="inline-flex h-9 w-9 items-center justify-center border border-white/16 bg-white/8 text-[#9ed6c6]">
              <Radar className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="truncate">Sector Finder</span>
          </Link>
          <nav className="hidden items-center gap-2 text-sm text-white/68 md:flex">
            <a className="px-3 py-2 transition hover:text-white" href="#product">
              Produkt
            </a>
            <a className="px-3 py-2 transition hover:text-white" href="#workflow">
              Workflow
            </a>
            <a className="px-3 py-2 transition hover:text-white" href="#trust">
              Daten
            </a>
          </nav>
          <Link
            className="inline-flex min-h-11 w-11 shrink-0 items-center justify-center gap-2 border border-white bg-white px-0 py-2 text-sm font-semibold text-[#20252b] transition duration-200 hover:-translate-y-0.5 active:translate-y-[1px] sm:w-auto sm:px-4"
            href="/tool"
            aria-label="Login und Tool oeffnen"
          >
            <span className="hidden sm:inline">Login</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>

        <div className="relative z-10 mx-auto grid min-h-[calc(100dvh-76px)] w-full max-w-[1500px] content-center px-4 pb-16 pt-8 sm:px-6 lg:px-8">
          <div className="landing-copy min-w-0">
            <p className="inline-flex max-w-full items-center gap-2 overflow-hidden border border-white/14 bg-white/8 px-2 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/68 sm:px-3 sm:text-xs sm:tracking-[0.18em]">
              <Gauge className="h-4 w-4 text-[#9ed6c6]" aria-hidden="true" />
              Flow Proxy Research Terminal
            </p>
            <h1 className="mt-6 max-w-4xl text-4xl font-semibold leading-[0.98] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Sector Finder
            </h1>
            <p className="landing-hero-measure mt-6 text-base leading-7 text-white/72 sm:text-lg sm:leading-8">
              Erkenne in wenigen Sekunden, wo Kapitaldruck entsteht, welche Sektoren bereits heiss gelaufen sind und welche 3-6M-Rotationsthese plausibel werden koennte.
            </p>
            <div className="landing-hero-wide mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className="inline-flex min-h-12 items-center justify-center gap-2 border border-[#9ed6c6] bg-[#9ed6c6] px-5 py-3 text-sm font-semibold text-[#18211f] transition duration-200 hover:-translate-y-0.5 active:translate-y-[1px]"
                href="/tool"
              >
                Login und Tool oeffnen
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                className="inline-flex min-h-12 items-center justify-center gap-2 border border-white/18 bg-white/8 px-5 py-3 text-sm font-semibold text-white transition duration-200 hover:border-white/42 hover:bg-white/12 active:translate-y-[1px]"
                href="#product"
              >
                Produkt ansehen
                <LineChart className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
            <div className="landing-hero-wide mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {stats.map((stat) => (
                <div className="min-w-0 overflow-hidden border border-white/12 bg-white/8 px-3 py-3" key={stat.label}>
                  <p className="number-font truncate text-lg font-semibold text-white sm:text-xl">{stat.value}</p>
                  <p className="mt-1 break-words text-[10px] font-semibold uppercase tracking-[0.11em] text-white/50 sm:text-xs sm:tracking-[0.13em]">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-white/72 px-4 py-12 sm:px-6 lg:px-8" id="product">
        <div className="mx-auto max-w-[1500px]">
          <div className="grid gap-5 lg:grid-cols-[0.72fr_1.28fr] lg:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Produkt</p>
              <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
                Ein Research-Dashboard fuer Sektorrotation statt Bauchgefuehl.
              </h2>
            </div>
            <p className="max-w-3xl text-sm leading-7 text-[var(--ink-muted)]">
              Sector Finder verbindet Heat Rankings, Rotation Scores, Outflow Risk, Index-Dips und Einzelwert-Drilldowns in einem klaren Workflow. Der Fokus liegt auf Transparenz: Jede Suggestion zeigt Belege, Risiko und die wichtigsten Werte im Basket.
            </p>
          </div>

          <div className="mt-8 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {featureBlocks.map((feature) => (
              <div className="border-y border-[var(--line)] bg-white p-4" key={feature.title}>
                <span className="inline-flex h-10 w-10 items-center justify-center border border-[var(--positive)]/20 bg-[var(--positive-soft)] text-[var(--positive)]">
                  {feature.icon}
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">{feature.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">{feature.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-14 sm:px-6 lg:px-8" id="workflow">
        <div className="mx-auto grid max-w-[1500px] gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="self-start border-y border-[var(--line)] bg-[#20252b] p-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/54">Live Research Flow</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">Von Makro-Sektor zu konkretem Ticker.</h2>
            <p className="mt-4 text-sm leading-7 text-white/66">
              Das Tool ist so gebaut, dass du nicht bei einer abstrakten Sector-These stehen bleibst. Du kannst sofort sehen, welche Einzelwerte die Bewegung treiben und welcher Name im Basket gerade der sauberste Research-Kandidat ist.
            </p>
            <Link
              className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 border border-white bg-white px-4 py-2 text-sm font-semibold text-[#20252b] transition duration-200 hover:-translate-y-0.5 active:translate-y-[1px]"
              href="/tool#drilldown"
            >
              Drilldown oeffnen
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-3">
            {workflowSteps.map((step) => (
              <div className="grid gap-3 border-y border-[var(--line)] bg-white/72 p-4 sm:grid-cols-[4rem_1fr]" key={step.eyebrow}>
                <span className="number-font text-2xl font-semibold text-[var(--positive)]">{step.eyebrow}</span>
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-[var(--ink-muted)]">{step.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-white px-4 py-14 sm:px-6 lg:px-8" id="trust">
        <div className="mx-auto grid max-w-[1500px] gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Daten & Vertrauen</p>
            <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Transparentes Scoring, klare Grenzen.
            </h2>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <TrustItem
              icon={<Database className="h-5 w-5" aria-hidden="true" />}
              title="Free APIs"
              text="Kostenlose Kurs-, Volumen- und Crypto-Daten werden als Flow Proxy verdichtet."
            />
            <TrustItem
              icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
              title="Kein Blackbox-Signal"
              text="Jede Suggestion zeigt Score-Werte, Belege, Risiken und repraesentative Assets."
            />
            <TrustItem
              icon={<LockKeyhole className="h-5 w-5" aria-hidden="true" />}
              title="Research, kein Rat"
              text="Das Tool ist ein Analysewerkzeug und ersetzt keine eigene Anlageentscheidung."
            />
          </div>
        </div>
      </section>

      <footer className="bg-[#20252b] px-4 py-8 text-white sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold">Sector Finder</p>
            <p className="mt-1 text-xs text-white/52">Flow Proxy Dashboard fuer Sektoren, Themes, ETFs und Crypto.</p>
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-[#9ed6c6] bg-[#9ed6c6] px-4 py-2 text-sm font-semibold text-[#18211f] transition duration-200 hover:-translate-y-0.5 active:translate-y-[1px]"
            href="/tool"
          >
            Login
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </main>
  );
}

function HeroMarketScene() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="landing-grid absolute inset-0 opacity-45" />
      <div className="landing-stream absolute right-[-8%] top-[9%] hidden w-[58rem] rotate-[-5deg] gap-3 lg:grid">
        {heroTiles.concat(heroTiles).map((tile, index) => (
          <div
            className={`landing-tile min-h-32 border p-4 ${tile.tone === "positive" ? "border-[#9ed6c6]/26 bg-[#9ed6c6]/14" : tile.tone === "negative" ? "border-[#ffb4b8]/24 bg-[#ffb4b8]/12" : "border-white/12 bg-white/8"}`}
            key={`${tile.label}-${index}`}
            style={{ "--index": index } as CSSProperties}
          >
            <p className="text-sm font-semibold text-white">{tile.label}</p>
            <p className={`number-font mt-5 text-3xl font-semibold ${tile.tone === "negative" ? "text-[#ffb4b8]" : "text-[#9ed6c6]"}`}>
              {tile.value}
            </p>
            <div className="mt-5 h-1.5 bg-white/10">
              <span className={`block h-full ${tile.tone === "negative" ? "w-[36%] bg-[#ffb4b8]" : "w-[68%] bg-[#9ed6c6]"}`} />
            </div>
          </div>
        ))}
      </div>
      <div className="absolute bottom-[-12rem] right-[4%] hidden h-[32rem] w-[32rem] border border-white/10 lg:block">
        <div className="absolute inset-10 border border-white/10" />
        <div className="absolute inset-20 border border-white/10" />
        <div className="absolute left-1/2 top-8 h-[28rem] w-px bg-white/10" />
        <div className="absolute left-8 top-1/2 h-px w-[28rem] bg-white/10" />
      </div>
    </div>
  );
}

function TrustItem({
  icon,
  title,
  text
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="border-y border-[var(--line)] bg-[var(--surface-muted)] p-4">
      <span className="inline-flex h-10 w-10 items-center justify-center border border-[var(--line)] bg-white text-[var(--ink)]">{icon}</span>
      <h3 className="mt-5 text-lg font-semibold tracking-tight">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">{text}</p>
    </div>
  );
}
