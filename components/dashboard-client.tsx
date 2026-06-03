"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Activity,
  ArrowUpDown,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Database,
  ExternalLink,
  Filter,
  Grid3X3,
  Info,
  LayoutDashboard,
  ListChecks,
  Loader2,
  Menu,
  Radar,
  RefreshCw,
  Route,
  Search,
  ShieldAlert,
  Signal,
  Target,
  TrendingDown,
  TrendingUp,
  X
} from "lucide-react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar as RadarShape,
  RadarChart,
  Tooltip
} from "recharts";
import {
  createRotationCandidateProfile,
  isConfirmedNextRotationCandidate,
  isOverextendedForNextRotation,
  nextRotationCandidateScore
} from "@/lib/rotation-logic";
import type { AssetBreakdown, DashboardResponse, ScoreEvidence, SectorResult, SignalTone } from "@/lib/types";

interface DashboardClientProps {
  initialDashboard: DashboardResponse;
}

type UniverseFilter =
  | "all"
  | "core"
  | "tech-ai"
  | "healthcare-cluster"
  | "future"
  | "energy-metals"
  | "consumer"
  | "finance"
  | "defensive"
  | "regions"
  | "crypto"
  | "rotation";
type ActivePage = "dashboard" | "tutorial" | "heatmap" | "rotation" | "profile" | "compare" | "watchlist" | "alerts" | "drilldown" | "index-finder" | "data";
type AssetSortKey = "rank" | "return1m" | "return3m" | "flowProxyScore" | "rotationScore" | "outflowRisk";
type IndexPeriod = "1D" | "1W" | "1M" | "3M" | "6M";
type HeatRankPeriod = "1M" | "3M" | "6M" | "rotation";
type RotationBucketKind = "early" | "confirmed" | "overextended";
type RotationSuggestionTrend = DashboardResponse["rotationSuggestions"][number]["stability"]["trend"];
type ExperienceMode = "simple" | "advanced";
type WatchlistItemKind = "sector" | "asset";
type AlertMetric = "rotationScore" | "flowProxyScore" | "outflowRisk" | "return1m" | "return3m";
type AlertComparator = ">" | "<";

interface WatchlistItem {
  id: string;
  kind: WatchlistItemKind;
  sectorId: string;
  assetSymbol?: string;
  name: string;
  addedAt: string;
}

interface ResearchAlert {
  id: string;
  sectorId: string;
  metric: AlertMetric;
  comparator: AlertComparator;
  threshold: number;
  enabled: boolean;
  createdAt: string;
}

interface RotationHistoryPoint {
  id: string;
  name: string;
  score: number;
  confidence: number;
  rank: number;
  updatedAt: string;
}

type RotationHistoryMap = Record<string, RotationHistoryPoint[]>;

const productPages: {
  id: ActivePage;
  label: string;
  shortLabel: string;
  description: string;
  group: "Ueberblick" | "Analyse" | "System";
  icon: React.ReactNode;
}[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    shortLabel: "Home",
    description: "Kapitaldruck, Radar und Leaderboards",
    group: "Ueberblick",
    icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
  },
  {
    id: "tutorial",
    label: "Einfuehrung",
    shortLabel: "Guide",
    description: "Visueller Rundgang durch das Tool",
    group: "Ueberblick",
    icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
  },
  {
    id: "heatmap",
    label: "Heatmap",
    shortLabel: "Heat",
    description: "Alle Baskets als Farbmatrix",
    group: "Ueberblick",
    icon: <Grid3X3 className="h-4 w-4" aria-hidden="true" />
  },
  {
    id: "rotation",
    label: "Rotation",
    shortLabel: "Rotation",
    description: "3-6M, Confirmed und Overextended",
    group: "Analyse",
    icon: <Route className="h-4 w-4" aria-hidden="true" />
  },
  {
    id: "profile",
    label: "Sektorprofil",
    shortLabel: "Profil",
    description: "These, Assets, Risiken und Chart",
    group: "Analyse",
    icon: <Info className="h-4 w-4" aria-hidden="true" />
  },
  {
    id: "compare",
    label: "Vergleich",
    shortLabel: "Vergleich",
    description: "Zwei Sektoren direkt vergleichen",
    group: "Analyse",
    icon: <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
  },
  {
    id: "watchlist",
    label: "Merkliste",
    shortLabel: "Merken",
    description: "Sektoren und Aktien speichern",
    group: "Analyse",
    icon: <ListChecks className="h-4 w-4" aria-hidden="true" />
  },
  {
    id: "alerts",
    label: "Regeln",
    shortLabel: "Regeln",
    description: "Regeln fuer Rotation und Risiko",
    group: "Analyse",
    icon: <ShieldAlert className="h-4 w-4" aria-hidden="true" />
  },
  {
    id: "drilldown",
    label: "Einzelwerte",
    shortLabel: "Werte",
    description: "Einzelwerte je Basket analysieren",
    group: "Analyse",
    icon: <BarChart3 className="h-4 w-4" aria-hidden="true" />
  },
  {
    id: "index-finder",
    label: "Index Finder",
    shortLabel: "Index",
    description: "Over-/Underperformer je Index",
    group: "Analyse",
    icon: <Activity className="h-4 w-4" aria-hidden="true" />
  },
  {
    id: "data",
    label: "Datenqualitaet",
    shortLabel: "Daten",
    description: "Provider-Abdeckung und Hinweise",
    group: "System",
    icon: <Database className="h-4 w-4" aria-hidden="true" />
  }
];

const navigationGroups: Array<(typeof productPages)[number]["group"]> = ["Ueberblick", "Analyse", "System"];
const simpleNavigationIds = new Set<ActivePage>(["dashboard", "tutorial", "heatmap", "rotation", "profile", "watchlist", "alerts"]);

interface SignalBriefingCard {
  label: string;
  value: string;
  detail: string;
  tone: SignalTone;
  targetId?: string;
  icon: React.ReactNode;
}

interface RotationPathway {
  from: SectorResult;
  to: SectorResult;
  reason: string;
}

interface RotationBucket {
  id: RotationBucketKind;
  label: string;
  helper: string;
  tone: SignalTone;
  items: SectorResult[];
}

interface AssetRecommendation {
  primary?: AssetBreakdown;
  alternatives: AssetBreakdown[];
  score: number;
  stance: string;
  reasons: string[];
  risk: string;
  tone: SignalTone;
}

interface TradingViewTarget {
  symbol: string;
  chartUrl: string;
  symbolPageUrl: string;
  label: string;
}

interface IndexDefinition {
  id: string;
  ticker: string;
  name: string;
  category: string;
  description: string;
  sourceBasketIds: string[];
}

interface IndexConstituent extends AssetBreakdown {
  sourceNames: string[];
  sourceGroups: string[];
}

const toneClasses: Record<SignalTone, string> = {
  positive: "border-[var(--positive)]/20 bg-[var(--positive-soft)] text-[var(--positive)]",
  negative: "border-[var(--negative)]/20 bg-[var(--negative-soft)] text-[var(--negative)]",
  neutral: "border-slate-300 bg-[var(--neutral-soft)] text-slate-700",
  warning: "border-[var(--warning)]/20 bg-[var(--warning-soft)] text-[var(--warning)]"
};

const toneClassesDark: Record<SignalTone, string> = {
  positive: "border-[#9ed6c6]/20 bg-[#9ed6c6]/12 text-[#9ed6c6]",
  negative: "border-[#ffb4b8]/20 bg-[#ffb4b8]/12 text-[#ffb4b8]",
  neutral: "border-white/12 bg-white/8 text-white/68",
  warning: "border-[#f2d9a3]/20 bg-[#f2d9a3]/12 text-[#f2d9a3]"
};

function useIsClient() {
  return useSyncExternalStore(
    (callback) => {
      const timeoutId = window.setTimeout(callback, 0);
      return () => window.clearTimeout(timeoutId);
    },
    () => true,
    () => false
  );
}

function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") {
      return;
    }

    const update = () => {
      const rect = element.getBoundingClientRect();
      setSize({
        width: Math.max(0, Math.floor(rect.width)),
        height: Math.max(0, Math.floor(rect.height))
      });
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();

    return () => observer.disconnect();
  }, []);

  return [ref, size] as const;
}

function usePersistentState<T>(storageKey: string, initialValue: T) {
  const [value, setValue] = useState<T>(initialValue);
  const hasLoaded = useRef(false);
  const skipNextPersist = useRef(true);

  useEffect(() => {
    function loadStoredValue() {
      try {
        const stored = window.localStorage.getItem(storageKey);
        if (stored) {
          setValue(JSON.parse(stored) as T);
        }
      } catch {
        // If localStorage is unavailable or corrupted, the in-memory state is still usable.
      } finally {
        hasLoaded.current = true;
        skipNextPersist.current = true;
      }
    }

    loadStoredValue();
  }, [storageKey]);

  useEffect(() => {
    if (!hasLoaded.current) {
      return;
    }

    if (skipNextPersist.current) {
      skipNextPersist.current = false;
      return;
    }

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // Persistence is progressive enhancement; never block the research workflow.
    }
  }, [storageKey, value]);

  return [value, setValue] as const;
}

export function DashboardClient({ initialDashboard }: DashboardClientProps) {
  const [dashboard, setDashboard] = useState(initialDashboard);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMounted = useIsClient();
  const [activePage, setActivePage] = useState<ActivePage>("dashboard");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [universeFilter, setUniverseFilter] = useState<UniverseFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialDashboard.rotationSuggestions[0]?.id ?? initialDashboard.sectors[0]?.id ?? null
  );
  const [watchlist, setWatchlist] = usePersistentState<WatchlistItem[]>("sector-finder-watchlist-v1", []);
  const [alerts, setAlerts] = usePersistentState<ResearchAlert[]>("sector-finder-alerts-v1", []);
  const [rotationHistory, setRotationHistory] = usePersistentState<RotationHistoryMap>("sector-finder-rotation-history-v1", {});
  const [experienceMode, setExperienceMode] = usePersistentState<ExperienceMode>("sector-finder-experience-mode-v1", "simple");
  const refreshInFlight = useRef(false);
  const hasAutoRefreshed = useRef(false);

  const allResults = useMemo(() => [...dashboard.sectors, ...dashboard.themes], [dashboard]);
  const filteredResults = useMemo(
    () => filterResults(allResults, universeFilter),
    [allResults, universeFilter]
  );
  const selected = allResults.find((item) => item.id === selectedId) ?? allResults[0];
  const inflowLeaders = [...filteredResults].sort((a, b) => b.flowProxyScore - a.flowProxyScore).slice(0, 6);
  const outflowLeaders = [...filteredResults].sort((a, b) => b.outflowRisk - a.outflowRisk).slice(0, 6);
  const signalBriefing = createSignalBriefing(allResults, dashboard);
  const rotationPathways = createRotationPathways(allResults, dashboard.rotationSuggestions);
  const rotationBuckets = useMemo(() => createRotationBuckets(allResults), [allResults]);
  const avgFlow = average(allResults.map((result) => result.flowProxyScore));
  const avgRotation = average(allResults.map((result) => result.rotationScore));
  const avgOutflow = average(allResults.map((result) => result.outflowRisk));
  const dataTrust = getDashboardDataTrust(dashboard, allResults);
  const alertEvaluations = useMemo(() => evaluateAlerts(alerts, allResults), [alerts, allResults]);
  const activeAlertHits = alertEvaluations.filter((evaluation) => evaluation.triggered && evaluation.alert.enabled);

  const runDashboardRefresh = useCallback(async () => {
    if (refreshInFlight.current) {
      return;
    }

    refreshInFlight.current = true;
    setIsRefreshing(true);
    setError(null);

    try {
      const response = await fetch("/api/refresh", { method: "POST" });
      if (!response.ok) {
        throw new Error(`Refresh fehlgeschlagen (${response.status})`);
      }

      const nextDashboard = (await response.json()) as DashboardResponse;
      setDashboard(nextDashboard);
      setSelectedId((current) => preserveDashboardSelection(current, nextDashboard));
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : "Refresh fehlgeschlagen.");
    } finally {
      refreshInFlight.current = false;
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setRotationHistory((current) =>
      appendRotationHistorySnapshot(current, dashboard.rotationSuggestions, dashboard.lastUpdated)
    );
  }, [dashboard.lastUpdated, dashboard.rotationSuggestions, setRotationHistory]);

  useEffect(() => {
    if (hasAutoRefreshed.current) {
      return;
    }

    hasAutoRefreshed.current = true;
    void runDashboardRefresh();
  }, [runDashboardRefresh]);

  useEffect(() => {
    function applyHashRoute() {
      const nextPage = parsePageHash(window.location.hash);
      if (nextPage) {
        setActivePage(nextPage);
      }
    }

    applyHashRoute();
    window.addEventListener("hashchange", applyHashRoute);
    window.addEventListener("popstate", applyHashRoute);
    return () => {
      window.removeEventListener("hashchange", applyHashRoute);
      window.removeEventListener("popstate", applyHashRoute);
    };
  }, []);

  async function refresh() {
    await runDashboardRefresh();
  }

  function selectItem(id: string) {
    setSelectedId(id);
  }

  function navigate(page: ActivePage) {
    setActivePage(page);
    setIsMenuOpen(false);
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, "", `#${page}`);
    }
  }

  function toggleSectorWatchlist(item: SectorResult) {
    setWatchlist((current) => {
      const id = createWatchlistSectorId(item.id);
      if (current.some((watchItem) => watchItem.id === id)) {
        return current.filter((watchItem) => watchItem.id !== id);
      }

      return [
        {
          id,
          kind: "sector" as const,
          sectorId: item.id,
          name: item.name,
          addedAt: new Date().toISOString()
        },
        ...current
      ].slice(0, 80);
    });
  }

  function toggleAssetWatchlist(basket: SectorResult, asset: AssetBreakdown) {
    setWatchlist((current) => {
      const id = createWatchlistAssetId(basket.id, asset.symbol);
      if (current.some((watchItem) => watchItem.id === id)) {
        return current.filter((watchItem) => watchItem.id !== id);
      }

      return [
        {
          id,
          kind: "asset" as const,
          sectorId: basket.id,
          assetSymbol: asset.symbol,
          name: `${asset.symbol} · ${basket.name}`,
          addedAt: new Date().toISOString()
        },
        ...current
      ].slice(0, 120);
    });
  }

  function removeWatchlistItem(id: string) {
    setWatchlist((current) => current.filter((item) => item.id !== id));
  }

  function addAlert(alert: Omit<ResearchAlert, "id" | "createdAt" | "enabled">) {
    setAlerts((current) => [
      {
        ...alert,
        id: `alert-${Date.now()}-${Math.round(Math.random() * 10000)}`,
        enabled: true,
        createdAt: new Date().toISOString()
      },
      ...current
    ].slice(0, 60));
  }

  function updateAlert(id: string, updates: Partial<ResearchAlert>) {
    setAlerts((current) => current.map((alert) => (alert.id === id ? { ...alert, ...updates } : alert)));
  }

  function removeAlert(id: string) {
    setAlerts((current) => current.filter((alert) => alert.id !== id));
  }

  return (
    <main className="min-h-[100dvh] overflow-x-hidden px-3 pb-20 pt-3 text-[var(--ink)] sm:px-6 sm:pb-5 lg:px-8">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-4">
        <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[rgba(246,247,249,0.9)] py-2 backdrop-blur-md sm:py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)] sm:text-xs">
                <button
                  aria-label="Menue oeffnen"
                  className="mr-1 inline-flex h-9 w-9 items-center justify-center border border-[var(--line)] bg-white text-[var(--ink)] transition duration-200 hover:border-[var(--ink)] active:scale-[0.98] lg:hidden"
                  onClick={() => setIsMenuOpen(true)}
                  type="button"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </button>
                <span>Sector Finder</span>
                <span className="h-1 w-1 rounded-full bg-[var(--ink-muted)]" />
                <span>{pageLabel(activePage)}</span>
              </div>
              <div className="mt-1 flex flex-col gap-1 lg:flex-row lg:items-end lg:gap-3">
                <h1 className="max-w-[320px] break-words text-[19px] font-semibold leading-[1.16] tracking-tight text-[var(--ink)] sm:max-w-none sm:text-2xl lg:text-xl">
                  {pageHeadline(activePage)}
                </h1>
                <p className="max-w-[350px] break-words text-[13px] leading-5 text-[var(--ink-muted)] sm:max-w-2xl sm:text-sm">
                  {pageSubcopy(activePage)}
                </p>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-[auto_auto_auto] sm:items-center">
              <ExperienceModeToggle mode={experienceMode} onChange={setExperienceMode} />
              <div className="flex min-h-11 items-center gap-2 border border-[var(--line)] bg-white px-3 py-2 text-sm text-[var(--ink-muted)]">
                <Clock3 className="h-4 w-4" aria-hidden="true" />
                <span className="number-font">{formatDateTime(dashboard.lastUpdated)}</span>
              </div>
              <button
                className="inline-flex min-h-11 items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#303842] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isRefreshing}
                onClick={refresh}
                type="button"
              >
                {isRefreshing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                )}
                Daten aktualisieren
              </button>
            </div>
          </div>
          <DesktopPageTabs activePage={activePage} mode={experienceMode} onNavigate={navigate} onOpenMenu={() => setIsMenuOpen(true)} />
        </header>

        <NavigationDrawer
          activePage={activePage}
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          onNavigate={navigate}
        />

        {error ? <InlineNotice tone="negative" title="Refresh Error" text={error} /> : null}
        {dashboard.source === "fallback" ? (
          <InlineNotice
            tone="warning"
            title="Demo Cache aktiv"
            text="Die aktuelle Ansicht nutzt Fallback-Daten. Druecke Daten aktualisieren, um Free-API-Daten fuer die Research-Signale zu ziehen."
          />
        ) : null}
        {activeAlertHits.length ? (
          <InlineNotice
            tone="positive"
            title={`${activeAlertHits.length} Alert${activeAlertHits.length === 1 ? "" : "s"} aktiv`}
            text={activeAlertHits.slice(0, 2).map((evaluation) => formatAlertEvaluation(evaluation)).join(" · ")}
          />
        ) : null}

        {activePage !== "tutorial" && experienceMode === "simple" ? (
          <BeginnerGuidePanel activePage={activePage} selected={selected} />
        ) : null}

        {activePage !== "tutorial" ? (
        <section>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[1.1fr_0.9fr_0.9fr_1fr]">
          <MetricTile
            icon={<Signal className="h-4 w-4" aria-hidden="true" />}
            label={experienceMode === "simple" ? "Marktlage" : "Market Regime"}
            value={dashboard.marketRegime.label}
            helper={experienceMode === "simple" ? "Wie der Gesamtmarkt gerade wirkt" : `${dashboard.marketRegime.confidence}/100 Confidence`}
            tone="neutral"
          />
          <MetricTile
            icon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
            label={experienceMode === "simple" ? "Geld-Druck" : "Avg Flow Proxy"}
            value={`${avgFlow.toFixed(1)}`}
            helper={experienceMode === "simple" ? "Steigt, wenn Preis und Volumen zusammenziehen" : "Preis x Volumen"}
            tone={avgFlow >= 58 ? "positive" : avgFlow <= 43 ? "negative" : "neutral"}
          />
          <MetricTile
            icon={<Target className="h-4 w-4" aria-hidden="true" />}
            label={experienceMode === "simple" ? "Rotation" : "Avg Rotation"}
            value={`${avgRotation.toFixed(1)}`}
            helper={experienceMode === "simple" ? "Wo neue Staerke entstehen koennte" : "Setup-Qualitat"}
            tone={avgRotation >= 60 ? "positive" : "neutral"}
          />
          <MetricTile
            icon={<Database className="h-4 w-4" aria-hidden="true" />}
            label={experienceMode === "simple" ? "Datenvertrauen" : "Data Trust"}
            value={`${dataTrust.score}/100`}
            helper={experienceMode === "simple" ? dataTrust.label : `${dataTrust.label} · ${dataTrust.coveragePct}% Coverage`}
            tone={dataTrustTone(dataTrust.score)}
          />
          </div>
        </section>
        ) : null}

        {activePage === "dashboard" ? (
          <>
            <TodayMarketRead
              avgFlow={avgFlow}
              avgOutflow={avgOutflow}
              avgRotation={avgRotation}
              cards={signalBriefing}
              dataTrust={dataTrust}
              mode={experienceMode}
              onSelect={selectItem}
            />

            <section className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
              <div className="border-y border-[var(--line)] bg-white/72 p-3 sm:p-4">
                <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                      {experienceMode === "simple" ? "Sektoren im Überblick" : "Sector Grid"}
                    </p>
                    <h2 className="text-lg font-semibold tracking-tight">
                      {experienceMode === "simple" ? "Was gerade stark oder schwach wirkt" : "Wo Kapitaldruck sichtbar wird"}
                    </h2>
                  </div>
                  <p className="max-w-[342px] break-words text-sm leading-6 text-[var(--ink-muted)] sm:max-w-xl">
                    {experienceMode === "simple"
                      ? "Klick auf einen Bereich, wenn du die Kurzfassung rechts und spaeter das Profil sehen willst."
                      : dashboard.marketRegime.summary}
                  </p>
                </div>
                <UniverseFilterBar
                  active={universeFilter}
                  counts={countFilters(allResults)}
                  mode={experienceMode}
                  onChange={setUniverseFilter}
                />
                <Heatmap
                  mode={experienceMode}
                  results={experienceMode === "simple" ? filteredResults.slice(0, 9) : filteredResults}
                  selectedId={selected?.id}
                  onSelect={selectItem}
                />
              </div>

              <div className="grid self-start gap-5">
                {experienceMode === "simple" ? (
                  <SimpleSelectedRead selected={selected} onOpenDrilldown={() => navigate("drilldown")} onOpenProfile={() => navigate("profile")} />
                ) : (
                  <RotationRadarPanel isMounted={isMounted} selected={selected} />
                )}
                {experienceMode === "advanced" && selected ? <DockedInspector item={selected} avgOutflow={avgOutflow} onOpenDrilldown={() => navigate("drilldown")} /> : null}
              </div>
            </section>

            {experienceMode === "simple" ? (
              <SimpleLeaderSummary inflowLeaders={inflowLeaders} onSelect={selectItem} outflowLeaders={outflowLeaders} />
            ) : (
              <section className="grid gap-5 lg:grid-cols-2">
                <Leaderboard
                  title="Top Inflow Proxies"
                  icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />}
                  items={inflowLeaders}
                  metric="flowProxyScore"
                  selectedId={selected?.id}
                  onSelect={selectItem}
                />
                <Leaderboard
                  title="Top Outflow Risk"
                  icon={<TrendingDown className="h-4 w-4" aria-hidden="true" />}
                  items={outflowLeaders}
                  metric="outflowRisk"
                  selectedId={selected?.id}
                  onSelect={selectItem}
                />
              </section>
            )}
          </>
        ) : null}

        {activePage === "heatmap" ? (
          <TrueHeatmapPage
            mode={experienceMode}
            results={allResults}
            selectedId={selected?.id}
            onOpenDrilldown={() => navigate("drilldown")}
            onOpenProfile={() => navigate("profile")}
            onSelect={selectItem}
          />
        ) : null}

        {activePage === "rotation" ? (
          <div className="grid gap-5">
            <RotationBucketBoard buckets={rotationBuckets} onSelect={selectItem} selectedId={selected?.id} />
            {experienceMode === "simple" ? (
              <SimpleThesisStabilitySummary history={rotationHistory} suggestions={dashboard.rotationSuggestions} onSelect={selectItem} />
            ) : (
              <RotationHistoryPanel history={rotationHistory} onSelect={selectItem} suggestions={dashboard.rotationSuggestions} />
            )}
            {experienceMode === "simple" ? (
              <RotationSuggestionsPanel mode={experienceMode} suggestions={dashboard.rotationSuggestions} onSelect={selectItem} />
            ) : (
              <section className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
                <RotationSuggestionsPanel mode={experienceMode} suggestions={dashboard.rotationSuggestions} onSelect={selectItem} />
                <div className="grid gap-5">
                  <RotationPathways pathways={rotationPathways} onSelect={selectItem} />
                  {selected ? <DockedInspector item={selected} avgOutflow={avgOutflow} onOpenDrilldown={() => navigate("drilldown")} /> : null}
                </div>
              </section>
            )}
          </div>
        ) : null}

        {activePage === "profile" && selected ? (
          <SectorProfilePage
            dataTrust={dataTrust}
            history={rotationHistory[selected.id] ?? []}
            isMounted={isMounted}
            item={selected}
            mode={experienceMode}
            onOpenCompare={() => navigate("compare")}
            onOpenDrilldown={() => navigate("drilldown")}
            onSelect={selectItem}
            onToggleWatchlist={toggleSectorWatchlist}
            results={allResults}
            watchlist={watchlist}
          />
        ) : null}

        {activePage === "compare" ? (
          <CompareModePage
            mode={experienceMode}
            results={allResults}
            selectedId={selected?.id}
            onOpenProfile={() => navigate("profile")}
            onSelect={selectItem}
          />
        ) : null}

        {activePage === "watchlist" ? (
          <WatchlistPage
            items={watchlist}
            onOpenDrilldown={() => navigate("drilldown")}
            onOpenProfile={() => navigate("profile")}
            onRemove={removeWatchlistItem}
            onSelect={selectItem}
            results={allResults}
          />
        ) : null}

        {activePage === "alerts" ? (
          <AlertsPage
            alerts={alerts}
            evaluations={alertEvaluations}
            onAdd={addAlert}
            onRemove={removeAlert}
            onSelect={selectItem}
            onUpdate={updateAlert}
            results={allResults}
          />
        ) : null}

        {activePage === "drilldown" ? (
          <DrilldownPage
            mode={experienceMode}
            results={allResults}
            selectedId={selected?.id}
            watchlist={watchlist}
            onOpenProfile={() => navigate("profile")}
            onSelect={selectItem}
            onToggleAssetWatchlist={toggleAssetWatchlist}
            onToggleSectorWatchlist={toggleSectorWatchlist}
          />
        ) : null}

        {activePage === "index-finder" ? <IndexFinderPage results={allResults} /> : null}

        {activePage === "data" ? (
          <section className="grid gap-5">
            <OwnerDataQualityDashboard dataTrust={dataTrust} notes={dashboard.dataQualityNotes} results={allResults} />
            <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
              <DataCoveragePanel dataTrust={dataTrust} results={allResults} />
              <DataQualityPanel dataTrust={dataTrust} mode={experienceMode} notes={dashboard.dataQualityNotes} />
            </div>
          </section>
        ) : null}

        {activePage === "tutorial" ? (
          <TutorialPage
            dataTrust={dataTrust}
            onNavigate={navigate}
            results={allResults}
            rotationSuggestions={dashboard.rotationSuggestions}
          />
        ) : null}

        <OnboardingFooter activePage={activePage} onNavigate={navigate} />
      </div>

      <MobileBottomNav activePage={activePage} onNavigate={navigate} />
      {isRefreshing ? <LoadingOverlay /> : null}
    </main>
  );
}

function MetricTile({
  icon,
  label,
  value,
  helper,
  tone
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  helper: string;
  tone: SignalTone;
}) {
  return (
    <div className="min-h-[104px] border-y border-[var(--line)] bg-white/72 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">{label}</p>
          <p className="number-font mt-2 truncate text-2xl font-semibold tracking-tight">{value}</p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">{helper}</p>
        </div>
        <span className={`inline-flex h-9 w-9 items-center justify-center border ${toneClasses[tone]}`}>{icon}</span>
      </div>
    </div>
  );
}

function ExperienceModeToggle({ mode, onChange }: { mode: ExperienceMode; onChange: (mode: ExperienceMode) => void }) {
  return (
    <div className="grid min-h-11 grid-cols-2 border border-[var(--line)] bg-white p-1" aria-label="Ansichtsmodus">
      {(["simple", "advanced"] as ExperienceMode[]).map((option) => (
        <button
          className={`min-h-9 px-3 text-xs font-semibold transition duration-200 active:translate-y-[1px] ${
            mode === option ? "bg-[var(--ink)] text-white" : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
          }`}
          key={option}
          onClick={() => onChange(option)}
          type="button"
        >
          {option === "simple" ? "Einfach" : "Profi"}
        </button>
      ))}
    </div>
  );
}

function DesktopPageTabs({
  activePage,
  mode,
  onOpenMenu,
  onNavigate
}: {
  activePage: ActivePage;
  mode: ExperienceMode;
  onOpenMenu: () => void;
  onNavigate: (page: ActivePage) => void;
}) {
  const visiblePages = mode === "simple" ? productPages.filter((page) => simpleNavigationIds.has(page.id)) : productPages;

  return (
    <nav aria-label="Desktop Navigation" className="mt-3 hidden border-t border-[var(--line)] pt-2 lg:block">
      <div className="flex flex-wrap gap-1.5">
        {visiblePages.map((page) => (
          <button
            className={`inline-flex min-h-10 items-center gap-2 border px-3 py-1.5 text-xs font-semibold transition duration-200 active:translate-y-[1px] ${
              activePage === page.id
                ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                : "border-[var(--line)] bg-white/80 text-[var(--ink-muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
            }`}
            key={page.id}
            onClick={() => onNavigate(page.id)}
            type="button"
          >
            <span
              className={`inline-flex h-6 w-6 items-center justify-center border ${
                activePage === page.id ? "border-white/18 bg-white/10 text-white" : "border-[var(--line)] bg-[var(--surface-muted)]"
              }`}
            >
              {page.icon}
            </span>
            {page.label}
          </button>
        ))}
        {mode === "simple" ? (
          <button
            className="inline-flex min-h-10 items-center gap-2 border border-[var(--line)] bg-white/80 px-3 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition duration-200 hover:border-[var(--ink)] hover:text-[var(--ink)] active:translate-y-[1px]"
            onClick={onOpenMenu}
            type="button"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            Alle Seiten
          </button>
        ) : null}
      </div>
    </nav>
  );
}

function MobileBottomNav({
  activePage,
  onNavigate
}: {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
}) {
  const pages = productPages.filter((page) => ["dashboard", "heatmap", "rotation", "profile", "watchlist"].includes(page.id));

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed inset-x-2 bottom-2 z-30 border border-[var(--line)] bg-white/94 p-1 shadow-[0_18px_60px_-32px_rgba(32,37,43,0.52)] backdrop-blur-md lg:hidden"
    >
      <div className="grid grid-cols-5 gap-1">
        {pages.map((page) => (
          <button
            aria-label={page.label}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 border px-1 text-[10px] font-semibold transition duration-200 active:scale-[0.98] ${
              activePage === page.id
                ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                : "border-transparent text-[var(--ink-muted)] hover:border-[var(--line)]"
            }`}
            key={page.id}
            onClick={() => onNavigate(page.id)}
            type="button"
          >
            {page.icon}
            <span className="max-w-full truncate">{page.shortLabel}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

function NavigationDrawer({
  activePage,
  isOpen,
  onClose,
  onNavigate
}: {
  activePage: ActivePage;
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: ActivePage) => void;
}) {
  return (
    <div className={`fixed inset-0 z-40 ${isOpen ? "" : "pointer-events-none"}`} aria-hidden={!isOpen}>
      <button
        aria-label="Menue schliessen"
        className={`absolute inset-0 bg-[#20252b]/24 backdrop-blur-[1px] transition-opacity duration-200 ${isOpen ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
        type="button"
      />
      <nav
        aria-label="Produktnavigation"
        className={`absolute bottom-0 left-0 top-0 w-[320px] max-w-[86vw] overflow-y-auto border-r border-[var(--line)] bg-white p-4 shadow-[22px_0_70px_-45px_rgba(32,37,43,0.65)] transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Sector Finder</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight">Workspace</h2>
          </div>
          <button
            aria-label="Menue schliessen"
            className="inline-flex h-10 w-10 items-center justify-center border border-[var(--line)] transition duration-200 hover:bg-[var(--surface-muted)] active:scale-[0.98]"
            onClick={onClose}
            type="button"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 grid gap-4">
          {navigationGroups.map((group) => (
            <div className="grid gap-2" key={group}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">{group}</p>
              {productPages
                .filter((page) => page.group === group)
                .map((page) => (
                  <button
                    className={`grid min-h-16 grid-cols-[2.25rem_1fr] items-center gap-3 border p-3 text-left transition duration-200 active:translate-y-[1px] ${
                      activePage === page.id
                        ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                        : "border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--ink)]"
                    }`}
                    key={page.id}
                    onClick={() => onNavigate(page.id)}
                    type="button"
                  >
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center border ${
                        activePage === page.id
                          ? "border-white/20 bg-white/10 text-white"
                          : "border-[var(--line)] bg-[var(--surface-muted)] text-[var(--ink)]"
                      }`}
                    >
                      {page.icon}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{page.label}</span>
                      <span className={`mt-1 block text-xs leading-5 ${activePage === page.id ? "text-white/68" : "text-[var(--ink-muted)]"}`}>
                        {page.description}
                      </span>
                    </span>
                  </button>
                ))}
            </div>
          ))}
        </div>

        <div className="mt-5 border-t border-[var(--line)] pt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Spaeter</p>
          <div className="mt-3 grid gap-2">
            {["Eigene Baskets", "Backtests", "PDF Reports"].map((item) => (
              <div className="flex min-h-11 items-center gap-3 border border-dashed border-[var(--line)] px-3 text-sm text-[var(--ink-muted)]" key={item}>
                <ListChecks className="h-4 w-4" aria-hidden="true" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}

function BeginnerGuidePanel({ activePage, selected }: { activePage: ActivePage; selected?: SectorResult }) {
  const guide = beginnerGuideForPage(activePage, selected);

  return (
    <section className="border-y border-[var(--line)] bg-white/80 p-3 sm:p-4">
      <div className="grid gap-3 lg:grid-cols-[220px_1fr] lg:items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Einfach lesen</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight">{guide.title}</h2>
        </div>
        <div className="grid gap-2 md:grid-cols-3">
          {guide.steps.map((step, index) => (
            <div className="border border-[var(--line)] bg-white px-3 py-2 text-sm leading-6 text-[var(--ink-muted)]" key={step}>
              <span className="number-font mr-2 text-xs font-semibold text-[var(--ink)]">{index + 1}</span>
              {step}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function OnboardingFooter({ activePage, onNavigate }: { activePage: ActivePage; onNavigate: (page: ActivePage) => void }) {
  if (activePage === "tutorial") {
    return null;
  }

  return (
    <section className="border-y border-[var(--line)] bg-[#20252b] p-4 text-white">
      <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/54">Neu im Tool?</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">Einmal verstehen, danach schneller lesen.</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/66">
            Die Einfuehrung zeigt den kompletten Weg durch Dashboard, Heatmap, Rotation, Profil, Merkliste und Datenqualitaet mit visuellen Beispielen.
          </p>
        </div>
        <button
          className="inline-flex min-h-11 items-center justify-center gap-2 border border-white bg-white px-4 py-2 text-sm font-semibold text-[#20252b] transition duration-200 hover:-translate-y-0.5 active:translate-y-[1px]"
          onClick={() => onNavigate("tutorial")}
          type="button"
        >
          Einfuehrung oeffnen
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

function TutorialPage({
  dataTrust,
  onNavigate,
  results,
  rotationSuggestions
}: {
  dataTrust: DashboardResponse["dataTrust"];
  onNavigate: (page: ActivePage) => void;
  results: SectorResult[];
  rotationSuggestions: DashboardResponse["rotationSuggestions"];
}) {
  const topFlow = [...results].sort((a, b) => b.flowProxyScore - a.flowProxyScore)[0];
  const topRisk = [...results].sort((a, b) => b.outflowRisk - a.outflowRisk)[0];
  const topRotation = rotationSuggestions[0] ?? topFlow;
  const topProfile = topFlow ?? results[0];

  return (
    <div className="grid min-w-0 gap-5 overflow-hidden">
      <section className="overflow-hidden border-y border-[var(--line)] bg-[#20252b] text-white">
        <div className="grid gap-6 p-4 md:p-5 xl:grid-cols-[0.82fr_1.18fr] xl:items-center">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/54">Einfuehrung</p>
            <h2 className="mt-2 max-w-3xl break-words text-2xl font-semibold leading-tight tracking-tight sm:text-3xl md:text-4xl">
              Sector Finder in einem visuellen Rundgang verstehen.
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/70">
              Ziel: Nach dieser Seite weisst du, wo Staerke sitzt, wo Druck entsteht, welche Rotation stehen bleibt und wann du ins Profil oder in die Merkliste wechselst.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 border border-white bg-white px-4 py-2 text-sm font-semibold text-[#20252b] transition duration-200 hover:-translate-y-0.5 active:translate-y-[1px] sm:w-auto"
                onClick={() => onNavigate("dashboard")}
                type="button"
              >
                Mit Dashboard starten
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 border border-white/18 bg-white/8 px-4 py-2 text-sm font-semibold text-white transition duration-200 hover:border-white/42 active:translate-y-[1px] sm:w-auto"
                onClick={() => onNavigate("rotation")}
                type="button"
              >
                Rotation ansehen
                <Route className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <TutorialHeroGraphic dataTrust={dataTrust} topFlow={topFlow} topRisk={topRisk} topRotationName={topRotation?.name ?? "Rotation"} />
        </div>
      </section>

      <TutorialFlowMap onNavigate={onNavigate} />

      <section className="grid gap-5">
        <TutorialStop
          actionLabel="Dashboard oeffnen"
          description="Der Startpunkt beantwortet drei Fragen: Wie wirkt der Markt, wo entsteht Geld-Druck, und welche Bereiche verdienen einen zweiten Blick?"
          graphic={<TutorialDashboardMini dataTrust={dataTrust} results={results} />}
          label="01"
          onAction={() => onNavigate("dashboard")}
          title="Erst das Marktbild lesen"
        />
        <TutorialStop
          actionLabel="Heatmap oeffnen"
          description="Die Heatmap ist die schnelle Karte. Gruen ist konstruktiv, rot ist Druck oder Risiko. Ein Klick bringt dich in die Detailansicht."
          graphic={<TutorialHeatmapMini results={results} />}
          label="02"
          onAction={() => onNavigate("heatmap")}
          title="Dann die Karte scannen"
        />
        <TutorialStop
          actionLabel="Rotation oeffnen"
          description="Rotation trennt frische Kandidaten, bestaetigte Trends und zu heiss gelaufene Leader. Updates zeigen, ob eine Idee stehen bleibt."
          graphic={<TutorialRotationMini suggestions={rotationSuggestions} />}
          label="03"
          onAction={() => onNavigate("rotation")}
          title="Rotation nicht mit Momentum verwechseln"
        />
        <TutorialStop
          actionLabel="Profil oeffnen"
          description="Im Profil pruefst du, ob These, Risiko, Belege und Einzelwerte zusammenpassen. Erst hier wird aus einer Idee ein Research-Kandidat."
          graphic={<TutorialProfileMini item={topProfile} />}
          label="04"
          onAction={() => onNavigate("profile")}
          title="Die These im Profil bestaetigen"
        />
        <TutorialStop
          actionLabel="Merkliste oeffnen"
          description="Speichere nur Ideen, die du wirklich weiter beobachten willst. Regeln helfen, Schwellen nicht manuell dauernd neu zu pruefen."
          graphic={<TutorialWatchMini item={topProfile} />}
          label="05"
          onAction={() => onNavigate("watchlist")}
          title="Merken, Regeln setzen, spaeter pruefen"
        />
      </section>

      <TutorialConceptGrid />
      <TutorialReadingRecipe onNavigate={onNavigate} />
    </div>
  );
}

function TutorialHeroGraphic({
  dataTrust,
  topFlow,
  topRisk,
  topRotationName
}: {
  dataTrust: DashboardResponse["dataTrust"];
  topFlow?: SectorResult;
  topRisk?: SectorResult;
  topRotationName: string;
}) {
  return (
    <div className="min-w-0 overflow-hidden border border-white/12 bg-white/8 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
      <div className="min-w-0 overflow-hidden border border-white/12 bg-[#f6f7f9] p-3 text-[#20252b]">
        <div className="flex items-center justify-between gap-3 border-b border-[#dfe4ea] pb-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#67717d]">Live Workspace</p>
            <p className="mt-1 break-words text-lg font-semibold tracking-tight">Von Marktbild zu Watchlist</p>
          </div>
          <span className={`border px-2 py-1 text-xs font-semibold ${toneClasses[dataTrustTone(dataTrust.score)]}`}>{dataTrust.score}/100</span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <TutorialMiniMetric label="Staerke" value={topFlow?.name ?? "Sektor"} tone="positive" />
          <TutorialMiniMetric label="Rotation" value={topRotationName} tone="warning" />
          <TutorialMiniMetric label="Risiko" value={topRisk?.name ?? "Risiko"} tone="negative" />
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-[1.25fr_0.75fr]">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {[78, 64, 42, 58, 73, 34, 68, 49, 61, 54, 29, 71].map((value, index) => (
              <span className="h-12 border text-[0px]" key={`${value}-${index}`} style={heatCellStyle(value, index % 5 === 0 ? "risk" : "positive")}>
                {value}
              </span>
            ))}
          </div>
          <div className="grid content-between gap-2 border border-[#dfe4ea] bg-white p-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#67717d]">Naechster Schritt</p>
              <p className="mt-1 text-sm font-semibold">Profil pruefen</p>
            </div>
            <div className="grid gap-1">
              {[82, 64, 51].map((value) => (
                <span className="h-2 bg-[#e9edf1]" key={value}>
                  <span className="block h-full bg-[#19745e]" style={{ width: `${value}%` }} />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TutorialMiniMetric({ label, tone, value }: { label: string; tone: SignalTone; value: string }) {
  return (
    <div className={`min-h-20 min-w-0 border p-2 ${toneClasses[tone]}`}>
      <p className="text-[10px] font-semibold uppercase tracking-normal">{label}</p>
      <p className="mt-2 line-clamp-2 break-words text-sm font-semibold leading-5">{value}</p>
    </div>
  );
}

function TutorialFlowMap({ onNavigate }: { onNavigate: (page: ActivePage) => void }) {
  const steps: Array<{ page: ActivePage; label: string; title: string; text: string; icon: React.ReactNode }> = [
    { page: "dashboard", label: "Start", title: "Marktbild", text: "Gesamtlage und Top-Signale", icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> },
    { page: "heatmap", label: "Scan", title: "Heatmap", text: "Gruen, rot, neutral sortieren", icon: <Grid3X3 className="h-4 w-4" aria-hidden="true" /> },
    { page: "rotation", label: "These", title: "Rotation", text: "Frisch, bestaetigt, ueberdehnt", icon: <Route className="h-4 w-4" aria-hidden="true" /> },
    { page: "profile", label: "Pruefung", title: "Profil", text: "Risiko und Einzelwerte checken", icon: <Info className="h-4 w-4" aria-hidden="true" /> },
    { page: "watchlist", label: "Folgen", title: "Merkliste", text: "Speichern und Regeln setzen", icon: <ListChecks className="h-4 w-4" aria-hidden="true" /> }
  ];

  return (
    <section className="min-w-0 overflow-hidden border-y border-[var(--line)] bg-white/72 p-4">
      <div className="mb-4 grid gap-2 md:grid-cols-[0.7fr_1fr] md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Der komplette Weg</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">So bewegt man sich durch das Tool</h2>
        </div>
        <p className="text-sm leading-6 text-[var(--ink-muted)]">
          Immer von grob zu konkret: erst Markt und Sektoren, dann Rotation, danach Profil und Merkliste.
        </p>
      </div>
      <div className="grid gap-2 lg:grid-cols-5">
        {steps.map((step, index) => (
          <button
            className="group grid min-h-40 min-w-0 content-between border border-[var(--line)] bg-white p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[var(--ink)] active:translate-y-[1px]"
            key={step.page}
            onClick={() => onNavigate(step.page)}
            type="button"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center border border-[var(--line)] bg-[var(--surface-muted)] text-[var(--ink)]">{step.icon}</span>
              <span className="number-font text-xs font-semibold text-[var(--ink-muted)]">{String(index + 1).padStart(2, "0")}</span>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">{step.label}</p>
              <h3 className="mt-1 break-words text-base font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">{step.text}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

function TutorialStop({
  actionLabel,
  description,
  graphic,
  label,
  onAction,
  title
}: {
  actionLabel: string;
  description: string;
  graphic: React.ReactNode;
  label: string;
  onAction: () => void;
  title: string;
}) {
  return (
    <section className="grid min-w-0 gap-4 overflow-hidden border-y border-[var(--line)] bg-white/72 p-4 lg:grid-cols-[0.72fr_1.28fr] lg:items-center">
      <div className="min-w-0">
        <p className="number-font text-sm font-semibold text-[var(--warning)]">{label}</p>
        <h2 className="mt-2 break-words text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--ink-muted)]">{description}</p>
        <button
          className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-3 py-2 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 active:translate-y-[1px]"
          onClick={onAction}
          type="button"
        >
          {actionLabel}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      {graphic}
    </section>
  );
}

function TutorialDashboardMini({ dataTrust, results }: { dataTrust: DashboardResponse["dataTrust"]; results: SectorResult[] }) {
  const leaders = [...results].sort((a, b) => b.flowProxyScore - a.flowProxyScore).slice(0, 3);

  return (
    <div className="min-w-0 overflow-hidden border border-[var(--line)] bg-[#f6f7f9] p-3">
      <div className="grid gap-2 sm:grid-cols-4">
        <TutorialMiniMetric label="Marktlage" value="Neutral bis selektiv" tone="neutral" />
        <TutorialMiniMetric label="Geld-Druck" value={`${average(results.map((result) => result.flowProxyScore)).toFixed(1)}/100`} tone="positive" />
        <TutorialMiniMetric label="Rotation" value={`${average(results.map((result) => result.rotationScore)).toFixed(1)}/100`} tone="warning" />
        <TutorialMiniMetric label="Daten" value={`${dataTrust.score}/100`} tone={dataTrustTone(dataTrust.score)} />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_280px]">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {results.slice(0, 12).map((item) => (
            <span className="min-h-14 min-w-0 break-words border p-2 text-xs font-semibold leading-4" key={item.id} style={heatCellStyle(item.flowProxyScore, "positive")}>
              {item.name}
            </span>
          ))}
        </div>
        <div className="border border-[var(--line)] bg-white p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">Top Staerke</p>
          <div className="mt-2 grid gap-2">
            {leaders.map((item) => (
              <div className="grid grid-cols-[1fr_auto] gap-2 border-t border-[var(--line)] pt-2 text-sm" key={item.id}>
                <span className="truncate font-semibold">{item.name}</span>
                <span className="number-font text-[var(--positive)]">{item.flowProxyScore}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TutorialHeatmapMini({ results }: { results: SectorResult[] }) {
  return (
    <div className="min-w-0 overflow-hidden border border-[var(--line)] bg-white p-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {results.slice(0, 16).map((item, index) => {
          const isRisk = index % 5 === 0;
          const value = isRisk ? item.outflowRisk : item.flowProxyScore;
          return (
            <div className="grid min-h-20 min-w-0 content-between border p-2" key={item.id} style={heatCellStyle(value, isRisk ? "risk" : "positive")}>
              <span className="break-words text-[11px] font-semibold leading-4">{item.name}</span>
              <span className="number-font text-lg font-semibold">{value}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <TutorialLegendChip label="Gruen" text="Konstruktiv" tone="positive" />
        <TutorialLegendChip label="Rot" text="Druck oder Risiko" tone="negative" />
        <TutorialLegendChip label="Hell" text="Noch neutral" tone="neutral" />
      </div>
    </div>
  );
}

function TutorialRotationMini({ suggestions }: { suggestions: DashboardResponse["rotationSuggestions"] }) {
  const names = suggestions.length ? suggestions.map((suggestion) => suggestion.name) : ["Real Estate", "Cybersecurity", "Healthcare"];

  return (
    <div className="min-w-0 overflow-hidden border border-[var(--line)] bg-[#f6f7f9] p-3">
      <div className="grid gap-2 md:grid-cols-3">
        {[
          { title: "Frisch", helper: "Neue Staerke", tone: "positive" as const },
          { title: "Bestaetigt", helper: "Bleibt sichtbar", tone: "warning" as const },
          { title: "Ueberdehnt", helper: "Erst abkuehlen", tone: "negative" as const }
        ].map((lane, laneIndex) => (
          <div className="min-w-0 border border-[var(--line)] bg-white p-3" key={lane.title}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">{lane.title}</p>
            <div className="mt-3 grid gap-2">
              {[0, 1].map((offset) => (
                <div className={`border p-2 ${toneClasses[lane.tone]}`} key={`${lane.title}-${offset}`}>
                  <p className="truncate text-sm font-semibold">{names[(laneIndex + offset) % names.length]}</p>
                  <div className="mt-2 grid gap-1 min-[460px]:grid-cols-3">
                    <span className="border border-current/20 bg-white/60 px-1.5 py-1 text-[10px] font-semibold">1 Update</span>
                    <span className="border border-current/20 bg-white/60 px-1.5 py-1 text-[10px] font-semibold">3 Updates</span>
                    <span className="border border-current/20 bg-white/60 px-1.5 py-1 text-[10px] font-semibold">zu neu</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-[var(--ink-muted)]">{lane.helper}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function TutorialProfileMini({ item }: { item?: SectorResult }) {
  const assetRows = item ? getAssetRows(item).slice(0, 4) : [];

  return (
    <div className="min-w-0 overflow-hidden border border-[var(--line)] bg-white p-3">
      <div className="border border-[var(--line)] bg-[#20252b] p-4 text-white">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/54">{item?.group ?? "Sektor"}</p>
        <h3 className="mt-2 break-words text-2xl font-semibold tracking-tight">{item?.name ?? "Sektorprofil"}</h3>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/66">These, Risiko und Einzelwerte werden zusammen gelesen.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-4">
          <TutorialMiniMetric label="Geld" value={`${item?.flowProxyScore ?? 62}/100`} tone="positive" />
          <TutorialMiniMetric label="Rotation" value={`${item?.rotationScore ?? 58}/100`} tone="warning" />
          <TutorialMiniMetric label="Risiko" value={`${item?.outflowRisk ?? 42}/100`} tone={(item?.outflowRisk ?? 42) >= 58 ? "negative" : "neutral"} />
          <TutorialMiniMetric label="Daten" value={item?.dataQuality ?? "partial"} tone="neutral" />
        </div>
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {assetRows.map((asset) => (
          <div className="grid grid-cols-[1fr_auto] gap-2 border border-[var(--line)] p-3 text-sm" key={asset.symbol}>
            <span className="font-semibold">{asset.symbol}</span>
            <span className="number-font text-[var(--positive)]">{asset.rotationScore}/100</span>
            <span className="col-span-2 text-xs leading-5 text-[var(--ink-muted)]">{asset.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TutorialWatchMini({ item }: { item?: SectorResult }) {
  return (
    <div className="grid min-w-0 gap-3 overflow-hidden border border-[var(--line)] bg-[#f6f7f9] p-3 md:grid-cols-2">
      <div className="border border-[var(--line)] bg-white p-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">Merkliste</p>
        <div className="mt-3 grid gap-2">
          {[item?.name ?? "Cybersecurity", "Real Estate", "Healthcare"].map((name, index) => (
            <div className="grid grid-cols-[1fr_auto] gap-2 border border-[var(--line)] p-2 text-sm" key={`${name}-${index}`}>
              <span className="truncate font-semibold">{name}</span>
              <CheckCircle2 className="h-4 w-4 text-[var(--positive)]" aria-hidden="true" />
              <span className="col-span-2 text-xs text-[var(--ink-muted)]">Bleibt nach Updates im Blick.</span>
            </div>
          ))}
        </div>
      </div>
      <div className="border border-[var(--line)] bg-white p-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">Regel</p>
        <div className="mt-3 grid gap-2">
          <div className="border border-[var(--line)] p-3">
            <p className="text-sm font-semibold">Rotation groesser 70</p>
            <div className="mt-3 h-2 bg-[var(--neutral-soft)]">
              <span className="block h-full w-[72%] bg-[var(--positive)]" />
            </div>
          </div>
          <div className="border border-[var(--line)] p-3">
            <p className="text-sm font-semibold">Risiko kleiner 45</p>
            <div className="mt-3 h-2 bg-[var(--neutral-soft)]">
              <span className="block h-full w-[42%] bg-[var(--warning)]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TutorialLegendChip({ label, text, tone }: { label: string; text: string; tone: SignalTone }) {
  return (
    <div className={`border px-3 py-2 ${toneClasses[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-normal">{label}</p>
      <p className="mt-1 text-sm font-semibold">{text}</p>
    </div>
  );
}

function TutorialConceptGrid() {
  const concepts: Array<{ label: string; title: string; text: string; tone: SignalTone }> = [
    { label: "Geld-Druck", title: "Preis und Volumen ziehen zusammen", text: "Ein Proxy fuer sichtbare Nachfrage, kein echter Fondsflow.", tone: "positive" },
    { label: "Rotation", title: "Neue Staerke entsteht", text: "Wichtiger als ein einzelner schneller Gewinner.", tone: "warning" },
    { label: "Outflow Risk", title: "Hier kann Druck rausgehen", text: "Hoeherer Wert bedeutet: vorsichtiger lesen.", tone: "negative" },
    { label: "Updates", title: "Ideen werden erneut geprueft", text: "Mehrere Updates stabil ist besser als ein kurzer Spike.", tone: "neutral" },
    { label: "zu neu", title: "Noch nicht genug Verlauf", text: "Die Idee kann gut sein, braucht aber weitere Daten-Updates.", tone: "neutral" },
    { label: "Datenvertrauen", title: "Wie belastbar der Snapshot ist", text: "Fallback-Daten immer konservativer interpretieren.", tone: "positive" }
  ];

  return (
    <section className="border-y border-[var(--line)] bg-white/72 p-4">
      <div className="mb-4 grid gap-2 md:grid-cols-[0.75fr_1fr] md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Begriffe in Klartext</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">Die sechs wichtigsten Woerter</h2>
        </div>
        <p className="text-sm leading-6 text-[var(--ink-muted)]">Wenn diese Begriffe sitzen, ist der Rest des Tools deutlich leichter zu lesen.</p>
      </div>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {concepts.map((concept) => (
          <div className={`border p-3 ${toneClasses[concept.tone]}`} key={concept.label}>
            <p className="text-[11px] font-semibold uppercase tracking-normal">{concept.label}</p>
            <h3 className="mt-2 text-base font-semibold tracking-tight">{concept.title}</h3>
            <p className="mt-2 text-sm leading-6 opacity-80">{concept.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function TutorialReadingRecipe({ onNavigate }: { onNavigate: (page: ActivePage) => void }) {
  const recipe = [
    "Marktlage und Datenvertrauen lesen.",
    "Heatmap nach sehr gruenen und sehr roten Feldern scannen.",
    "Rotation pruefen: frisch, bestaetigt oder ueberdehnt?",
    "Profil oeffnen und Risiko mit Einzelwerten abgleichen.",
    "Nur belastbare Ideen speichern oder mit Regeln beobachten."
  ];

  return (
    <section className="border-y border-[var(--line)] bg-[#20252b] p-4 text-white">
      <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/54">60-Sekunden-Rezept</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">So nutzt du das Tool ohne dich zu verlieren.</h2>
          <p className="mt-3 text-sm leading-7 text-white/66">
            Sector Finder ist eine Research-Priorisierung. Er hilft beim Sortieren, ersetzt aber keine eigene Positions-, Risiko- oder Stop-Logik.
          </p>
        </div>
        <div className="grid gap-2">
          {recipe.map((step, index) => (
            <div className="grid grid-cols-[2.25rem_1fr] items-center gap-3 border border-white/12 bg-white/8 p-3" key={step}>
              <span className="number-font inline-flex h-9 w-9 items-center justify-center border border-white/16 bg-white/10 text-sm font-semibold text-white">
                {index + 1}
              </span>
              <span className="text-sm font-semibold leading-6 text-white/82">{step}</span>
            </div>
          ))}
          <button
            className="mt-2 inline-flex min-h-11 items-center justify-center gap-2 border border-white bg-white px-4 py-2 text-sm font-semibold text-[#20252b] transition duration-200 hover:-translate-y-0.5 active:translate-y-[1px]"
            onClick={() => onNavigate("dashboard")}
            type="button"
          >
            Jetzt anwenden
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

function beginnerGuideForPage(activePage: ActivePage, selected?: SectorResult) {
  switch (activePage) {
    case "tutorial":
      return {
        title: "Das ganze Tool verstehen",
        steps: ["Erst den visuellen Ablauf anschauen.", "Dann die Begriffe in Klartext lesen.", "Zum Schluss das 60-Sekunden-Rezept nutzen."]
      };
    case "rotation":
      return {
        title: "Was ist die wichtigste These?",
        steps: ["Links: fruehe Kandidaten, Mitte: bestaetigte Trends, Rechts: zu heiss gelaufene Leader.", "Bevorzuge Kandidaten, die mehrere Daten-Updates stabil bleiben.", "Klicke einen Kandidaten an und oeffne danach das Profil."]
      };
    case "profile":
      return {
        title: selected ? `${selected.name} in Klartext` : "Sektorprofil in Klartext",
        steps: ["Oben steht die Hauptthese.", "Gruen ist konstruktiv, rot ist Risiko.", "Details und Chart sind nur fuer die zweite Analyse-Ebene."]
      };
    case "compare":
      return {
        title: "Wer ist staerker?",
        steps: ["Waehle zwei Sektoren.", "Mehr gruen heisst bessere Struktur.", "Achte besonders auf Rotation und Risiko."]
      };
    case "watchlist":
      return {
        title: "Deine Merkliste",
        steps: ["Speichere nur Dinge, die du wirklich weiter beobachten willst.", "Nach jedem Daten-Update aktualisieren sich die Werte.", "Oeffne Profil oder Drilldown fuer die naechste Ebene."]
      };
    case "alerts":
      return {
        title: "Regeln statt Dauercheck",
        steps: ["Waehle einen Sektor.", "Definiere eine einfache Schwelle.", "Der Monitor zeigt, ob die Regel im aktuellen Snapshot trifft."]
      };
    case "data":
      return {
        title: "Kann ich den Daten trauen?",
        steps: ["Hohe Datenbasis ist gut.", "Fallback bedeutet: nur eingeschraenkt nutzen.", "Technische Hinweise sind fuer Fortgeschrittene."]
      };
    case "drilldown":
      return {
        title: "Eine Ebene tiefer",
        steps: ["Erst den Sektor waehlen.", "Dann die staerksten Einzelwerte anschauen.", "Nicht jede starke Aktie ist automatisch ein Kauf."]
      };
    case "heatmap":
      return {
        title: "Farben schnell lesen",
        steps: ["Gruen zeigt Staerke.", "Rot zeigt Druck oder Risiko.", "Klicke auf ein Feld, wenn du mehr Details willst."]
      };
    case "index-finder":
      return {
        title: "Index einfach lesen",
        steps: ["Gruene Balken laufen besser als der Rest.", "Rote Balken sind Underperformer.", "Dips sind erst spannend, wenn die Schwaeche stoppt."]
      };
    case "dashboard":
    default:
      return {
        title: "In 10 Sekunden verstehen",
        steps: ["Wo sitzt gerade Staerke?", "Wo geht Druck raus?", "Welche Rotation bleibt stabil statt nur kurz zu springen?"]
      };
  }
}

function TodayMarketRead({
  avgFlow,
  avgOutflow,
  avgRotation,
  cards,
  dataTrust,
  mode,
  onSelect
}: {
  avgFlow: number;
  avgOutflow: number;
  avgRotation: number;
  cards: SignalBriefingCard[];
  dataTrust: DashboardResponse["dataTrust"];
  mode: ExperienceMode;
  onSelect: (id: string) => void;
}) {
  const inflow = cards[0];
  const outflow = cards[1];
  const rotation = cards[2];
  const signalConfidence = avgFlow * 0.28 + avgRotation * 0.42 + (100 - avgOutflow) * 0.3;
  const confidence = Math.round((signalConfidence * 0.76 + dataTrust.score * 0.24) * 10) / 10;
  const thesis = `${inflow?.value ?? "Noch leer"} fuehrt, ${outflow?.value ?? "kein klarer Abfluss"} verliert Druck, Watchlist: ${rotation?.value ?? "warten"}.`;

  return (
    <section className="grid gap-3 border-y border-[var(--line)] bg-[#20252b] p-3 text-white sm:p-4 xl:grid-cols-[1.05fr_1.35fr]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/56">
          <Target className="h-4 w-4 text-[#9ed6c6]" aria-hidden="true" />
          {mode === "simple" ? "Markt in Klartext" : "Today's Market Read"}
        </div>
        <h2 className="mt-3 max-w-3xl text-2xl font-semibold leading-tight tracking-tight sm:text-3xl xl:text-2xl">
          {thesis}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/68">
          {mode === "simple"
            ? "Kurz gesagt: erst Fuehrung erkennen, dann Risiko pruefen, dann nur stabile Kandidaten weiter anschauen."
            : "Das ist die kompakte 10-Sekunden-These aus Flow Proxy, Relative Strength, Rotation Score und Outflow Risk."}
        </p>
        <div className="mt-4 grid max-w-xl gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <div className="flex items-center justify-between gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-white/54">
              <span>{mode === "simple" ? "Vertrauen in diese Lesart" : "Read Confidence"}</span>
              <span className="number-font text-white">{confidence.toFixed(1)}/100</span>
            </div>
            <div className="mt-2 h-2 bg-white/10">
              <div className="h-full bg-[#9ed6c6]" style={{ width: `${Math.max(8, Math.min(100, confidence))}%` }} />
            </div>
          </div>
          <span className="number-font border border-white/12 bg-white/6 px-3 py-2 text-sm font-semibold text-white/78">
            {mode === "simple" ? `Daten ${dataTrust.score}/100 / Rotation ${avgRotation.toFixed(1)}` : `Trust ${dataTrust.score}/100 / Rotation ${avgRotation.toFixed(1)}`}
          </span>
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <button
            className={`min-h-28 border border-white/10 bg-white/[0.06] p-3 text-left transition duration-200 hover:border-white/32 hover:bg-white/[0.09] active:translate-y-[1px] ${
              card.targetId ? "" : "cursor-default"
            }`}
            disabled={!card.targetId}
            key={card.label}
            onClick={() => card.targetId && onSelect(card.targetId)}
            type="button"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/52">{simpleCardLabel(card.label, mode)}</p>
              <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center border ${toneClassesDark[card.tone]}`}>{card.icon}</span>
            </div>
            <p className="mt-3 line-clamp-2 text-sm font-semibold leading-5 text-white">{card.value}</p>
            <p className="mt-2 line-clamp-3 text-xs leading-5 text-white/60">{mode === "simple" ? simplifySignalDetail(card) : card.detail}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

function SignalBriefing({
  cards,
  onSelect
}: {
  cards: SignalBriefingCard[];
  onSelect: (id: string) => void;
}) {
  return (
    <section className="grid gap-3 lg:grid-cols-4">
      {cards.map((card, index) => (
        <button
          className={`cascade-in min-h-32 border bg-white/76 p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[var(--ink)] active:translate-y-[1px] ${card.targetId ? "" : "cursor-default"}`}
          disabled={!card.targetId}
          key={card.label}
          onClick={() => card.targetId && onSelect(card.targetId)}
          style={{ "--index": index } as React.CSSProperties}
          type="button"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">{card.label}</p>
              <p className="mt-2 truncate text-lg font-semibold tracking-tight">{card.value}</p>
            </div>
            <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center border ${toneClasses[card.tone]}`}>
              {card.icon}
            </span>
          </div>
          <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">{card.detail}</p>
        </button>
      ))}
    </section>
  );
}

function UniverseFilterBar({
  active,
  counts,
  mode,
  onChange
}: {
  active: UniverseFilter;
  counts: Record<UniverseFilter, number>;
  mode: ExperienceMode;
  onChange: (filter: UniverseFilter) => void;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 border-y border-[var(--line)] py-3">
      <span className="mr-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
        <Filter className="h-3.5 w-3.5" aria-hidden="true" />
        {mode === "simple" ? "Filter" : "Lens"}
      </span>
      {lensFilterOptions.map((filter) => (
        <button
          className={`min-h-9 border px-3 py-1.5 text-xs font-semibold transition duration-200 active:translate-y-[1px] ${
            active === filter.id
              ? "border-[var(--ink)] bg-[var(--ink)] text-white"
              : "border-[var(--line)] bg-white text-[var(--ink-muted)] hover:border-[var(--ink)]"
          }`}
          key={filter.id}
          onClick={() => onChange(filter.id)}
          type="button"
        >
          {filter.label}
          <span className="number-font ml-2 opacity-70">{counts[filter.id]}</span>
        </button>
      ))}
    </div>
  );
}

function CompactClusterFilter({
  active,
  counts,
  onChange
}: {
  active: UniverseFilter;
  counts: Record<UniverseFilter, number>;
  onChange: (filter: UniverseFilter) => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5 border-y border-[var(--line)] py-3">
      {lensFilterOptions
        .filter((filter) => filter.id !== "rotation")
        .map((filter) => (
          <button
            className={`min-h-8 border px-2 py-1 text-[11px] font-semibold transition duration-200 active:translate-y-[1px] ${
              active === filter.id
                ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                : "border-[var(--line)] bg-white text-[var(--ink-muted)] hover:border-[var(--ink)]"
            }`}
            key={filter.id}
            onClick={() => onChange(filter.id)}
            type="button"
          >
            {filter.shortLabel ?? filter.label}
            <span className="number-font ml-1 opacity-70">{counts[filter.id]}</span>
          </button>
        ))}
    </div>
  );
}

function Heatmap({
  mode,
  results,
  selectedId,
  onSelect
}: {
  mode: ExperienceMode;
  results: SectorResult[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  if (!results.length) {
    return (
      <div className="border border-dashed border-[var(--line)] bg-white/70 p-6">
        <p className="text-sm font-semibold">Keine Treffer in dieser Lens</p>
        <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
          Wechsel die Lens oder druecke Daten aktualisieren, wenn du echte Live-/Partial-Abdeckung sehen willst.
        </p>
      </div>
    );
  }

  return (
    <div className="grid max-w-[342px] gap-2 sm:max-w-none sm:grid-cols-2 xl:grid-cols-3">
      {[...results]
        .sort((a, b) => b.rotationScore - a.rotationScore)
        .map((result) => (
          <button
            className={`min-h-32 overflow-hidden border p-2.5 text-left transition duration-200 hover:-translate-y-0.5 active:translate-y-[1px] sm:p-3 ${
              selectedId === result.id ? "border-[var(--ink)] bg-white" : "border-[var(--line)] bg-white/74"
            }`}
            key={result.id}
            onClick={() => onSelect(result.id)}
            type="button"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{result.name}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">{result.group}</p>
              </div>
              <StatusPill mode={mode} status={result.status} />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <MiniScore label={mode === "simple" ? "Geld" : "Flow"} value={result.flowProxyScore} />
              <MiniScore label={mode === "simple" ? "Setup" : "Rot"} value={result.rotationScore} />
              <MiniScore label={mode === "simple" ? "Risiko" : "Risk"} value={result.outflowRisk} inverse />
            </div>
            <Sparkline values={result.sparkline} tone={result.outflowRisk > 60 ? "negative" : "positive"} />
          </button>
        ))}
    </div>
  );
}

function Leaderboard({
  title,
  icon,
  items,
  metric,
  selectedId,
  onSelect
}: {
  title: string;
  icon: React.ReactNode;
  items: SectorResult[];
  metric: "flowProxyScore" | "outflowRisk";
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="border-y border-[var(--line)] bg-white/72 p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          {icon}
          {title}
        </h2>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">Ranked</span>
      </div>
      <div className="divide-y divide-[var(--line)]">
        {items.map((item, index) => (
          <button
            className={`grid min-h-16 w-full grid-cols-[2rem_1fr_auto] items-center gap-3 py-3 text-left transition duration-200 hover:px-2 active:translate-y-[1px] ${
              selectedId === item.id ? "bg-[var(--surface-muted)] px-2" : ""
            }`}
            key={item.id}
            onClick={() => onSelect(item.id)}
            type="button"
          >
            <span className="number-font text-sm text-[var(--ink-muted)]">{index + 1}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{item.name}</span>
              <span className="mt-1 block truncate text-xs text-[var(--ink-muted)]">
                {item.representativeAssets.slice(0, 4).join(" / ")}
              </span>
            </span>
            <span className="number-font text-lg font-semibold">{item[metric]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function SimpleLeaderSummary({
  inflowLeaders,
  outflowLeaders,
  onSelect
}: {
  inflowLeaders: SectorResult[];
  outflowLeaders: SectorResult[];
  onSelect: (id: string) => void;
}) {
  const inflow = inflowLeaders[0];
  const outflow = outflowLeaders[0];

  return (
    <section className="grid gap-3 border-y border-[var(--line)] bg-white/72 p-4 lg:grid-cols-2">
      <SimpleLeaderCard
        helper="Hier ist gerade die meiste sichtbare Staerke."
        icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />}
        item={inflow}
        metricLabel="Geld-Druck"
        metricValue={inflow ? `${inflow.flowProxyScore}/100` : "-"}
        onSelect={onSelect}
        title="Staerkster Bereich"
        tone="positive"
      />
      <SimpleLeaderCard
        helper="Hier ist der Druck am kritischsten."
        icon={<TrendingDown className="h-4 w-4" aria-hidden="true" />}
        item={outflow}
        metricLabel="Risiko"
        metricValue={outflow ? `${outflow.outflowRisk}/100` : "-"}
        onSelect={onSelect}
        title="Schwaechster Bereich"
        tone="negative"
      />
    </section>
  );
}

function SimpleLeaderCard({
  helper,
  icon,
  item,
  metricLabel,
  metricValue,
  onSelect,
  title,
  tone
}: {
  helper: string;
  icon: React.ReactNode;
  item?: SectorResult;
  metricLabel: string;
  metricValue: string;
  onSelect: (id: string) => void;
  title: string;
  tone: SignalTone;
}) {
  return (
    <button
      className="grid min-h-28 grid-cols-[1fr_auto] gap-3 border border-[var(--line)] bg-white p-3 text-left transition duration-200 hover:border-[var(--ink)] active:translate-y-[1px]"
      disabled={!item}
      onClick={() => item && onSelect(item.id)}
      type="button"
    >
      <span className="min-w-0">
        <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">{title}</span>
        <span className="mt-2 block truncate text-lg font-semibold tracking-tight">{item?.name ?? "Keine Daten"}</span>
        <span className="mt-2 block text-sm leading-6 text-[var(--ink-muted)]">{helper}</span>
      </span>
      <span className={`grid min-w-24 place-items-center border px-3 py-2 ${toneClasses[tone]}`}>
        <span>{icon}</span>
        <span className="number-font mt-2 text-lg font-semibold">{metricValue}</span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em]">{metricLabel}</span>
      </span>
    </button>
  );
}

function SimpleSelectedRead({
  selected,
  onOpenDrilldown,
  onOpenProfile
}: {
  selected?: SectorResult;
  onOpenDrilldown: () => void;
  onOpenProfile: () => void;
}) {
  if (!selected) {
    return (
      <aside className="border-y border-[var(--line)] bg-[#242a30] p-4 text-white">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/58">Auswahl</p>
        <h2 className="mt-2 text-lg font-semibold tracking-tight">Klick auf einen Sektor</h2>
        <p className="mt-3 text-sm leading-6 text-white/66">
          Danach siehst du hier eine kurze Einschätzung ohne Chart-Jargon.
        </p>
      </aside>
    );
  }

  const verdict =
    selected.outflowRisk >= 58
      ? "Erst beobachten: Das Risiko ist noch hoch."
      : isOverextendedForNextRotation(selected)
        ? "Schon stark gelaufen: Nicht als frische Rotation lesen."
        : selected.rotationScore >= 58
          ? "Spannend fuer die Watchlist."
          : "Neutral: Noch keine klare These.";

  return (
    <aside className="border-y border-[var(--line)] bg-[#242a30] p-4 text-white">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/58">Auswahl in Klartext</p>
          <h2 className="mt-1 truncate text-xl font-semibold tracking-tight">{selected.name}</h2>
          <p className="mt-1 text-xs uppercase tracking-[0.16em] text-white/48">{selected.group}</p>
        </div>
        <StatusPill mode="simple" status={selected.status} />
      </div>
      <p className="mt-4 border-l border-[#9ed6c6] pl-3 text-sm font-semibold leading-6 text-white">{verdict}</p>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <Fact label="1 Monat" value={formatPercent(selected.return1m)} />
        <Fact label="3 Monate" value={formatPercent(selected.return3m)} />
        <Fact label="Risiko" value={`${selected.outflowRisk}/100`} />
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
        <button
          className="min-h-10 border border-white/18 bg-white/8 px-3 text-sm font-semibold text-white transition duration-200 hover:bg-white/12 active:translate-y-[1px]"
          onClick={onOpenProfile}
          type="button"
        >
          Profil öffnen
        </button>
        <button
          className="min-h-10 border border-white/18 bg-white/8 px-3 text-sm font-semibold text-white transition duration-200 hover:bg-white/12 active:translate-y-[1px]"
          onClick={onOpenDrilldown}
          type="button"
        >
          Einzelwerte ansehen
        </button>
      </div>
    </aside>
  );
}

function RotationRadarPanel({
  isMounted,
  selected
}: {
  isMounted: boolean;
  selected?: SectorResult;
}) {
  const [radarRef, radarSize] = useElementSize<HTMLDivElement>();
  const radarReady = isMounted && radarSize.width >= 220 && radarSize.height >= 220;
  const radarWidth = Math.max(220, radarSize.width);
  const radarHeight = Math.max(220, radarSize.height);

  return (
    <div className="border-y border-[var(--line)] bg-[#242a30] p-4 text-white">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/58">Rotation Radar</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight">{selected?.name ?? "Keine Auswahl"}</h2>
        </div>
        <Radar className="mt-1 h-5 w-5 text-[#9ed6c6]" aria-hidden="true" />
      </div>
      <div className="mt-3 h-64 min-w-[220px] overflow-hidden" ref={radarRef}>
        {radarReady ? (
          <RadarChart data={radarData(selected)} height={radarHeight} width={radarWidth}>
            <PolarGrid stroke="rgba(255,255,255,0.18)" />
            <PolarAngleAxis dataKey="label" tick={{ fill: "rgba(255,255,255,0.72)", fontSize: 11 }} />
            <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "rgba(255,255,255,0.42)", fontSize: 10 }} />
            <RadarShape dataKey="value" stroke="#9ed6c6" fill="#9ed6c6" fillOpacity={0.28} />
            <Tooltip
              contentStyle={{
                background: "#20252b",
                border: "1px solid rgba(255,255,255,0.18)",
                color: "#fff"
              }}
            />
          </RadarChart>
        ) : (
          <div className="skeleton h-full w-full border border-white/10 bg-white/10" />
        )}
      </div>
      {selected ? (
        <div className="grid grid-cols-2 gap-2 border-t border-white/15 pt-3 text-sm">
          <Fact label="1W" value={formatPercent(selected.return1w)} />
          <Fact label="1M" value={formatPercent(selected.return1m)} />
          <Fact label="3M" value={formatPercent(selected.return3m)} />
          <Fact label="Risk" value={`${selected.outflowRisk}/100`} />
        </div>
      ) : null}
    </div>
  );
}

function DockedInspector({
  item,
  avgOutflow,
  onOpenDrilldown
}: {
  item: SectorResult;
  avgOutflow: number;
  onOpenDrilldown?: () => void;
}) {
  return (
    <aside className="border-y border-[var(--line)] bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">{item.group}</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">{item.name}</h2>
        </div>
        <StatusPill status={item.status} />
      </div>

      <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">{item.description}</p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <LargeScore label="Flow Proxy" value={item.flowProxyScore} tone={item.flowProxyScore >= 60 ? "positive" : "neutral"} />
        <LargeScore label="Rotation" value={item.rotationScore} tone={item.rotationScore >= 60 ? "positive" : "neutral"} />
        <LargeScore label="Rel. Strength" value={item.relativeStrengthScore} tone={item.relativeStrengthScore >= 60 ? "positive" : "neutral"} />
        <LargeScore label="Outflow Risk" value={item.outflowRisk} tone={item.outflowRisk >= avgOutflow ? "warning" : "neutral"} />
      </div>

      <div className="mt-4 border-t border-[var(--line)] pt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Belege</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {item.evidence.map((evidence) => (
            <EvidenceChip evidence={evidence} key={evidence.label} />
          ))}
        </div>
      </div>

      <div className="mt-4 border-t border-[var(--line)] pt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Representative Assets</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {item.representativeAssets.map((asset) => (
            <span className="number-font border border-[var(--line)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs" key={asset}>
              {asset}
            </span>
          ))}
        </div>
        {onOpenDrilldown ? (
          <button
            className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-3 py-2 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#303842] active:translate-y-[1px]"
            onClick={onOpenDrilldown}
            type="button"
          >
            Drilldown oeffnen
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <ResearchChecklist item={item} />

      <InlineNotice
        tone="warning"
        title="Finanzhinweis"
        text="Flow Proxy ist ein research-orientiertes Signal aus kostenlosen Daten und keine Anlageberatung."
      />
    </aside>
  );
}

function RotationSuggestionsPanel({
  mode,
  suggestions,
  onSelect
}: {
  mode: ExperienceMode;
  suggestions: DashboardResponse["rotationSuggestions"];
  onSelect: (id: string) => void;
}) {
  return (
    <div className="border-y border-[var(--line)] bg-white/72 p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Strategic Rotation</p>
          <h2 className="text-lg font-semibold tracking-tight">3-6M Rotationsthese</h2>
          <p className="mt-1 text-sm leading-6 text-[var(--ink-muted)]">
            {mode === "simple"
              ? "Das sind die Kandidaten, die als naechstes spannend werden koennten. Ein Daten-Update ist ein neu geladener Stand; wenn eine Idee ueber mehrere Updates sichtbar bleibt, ist sie belastbarer als ein kurzer Spike."
              : "Geglaettete Auswahl aus 1M/3M/6M-Struktur, Basket-Breite und Risiko. Hourly Updates aktualisieren Daten, sollen aber die Kernthese nicht staendig drehen."}
          </p>
        </div>
        <Target className="h-5 w-5 text-[var(--warning)]" aria-hidden="true" />
      </div>

      <div className="grid gap-3">
        {suggestions.length ? suggestions.map((suggestion, index) => (
          <button
            className="cascade-in border border-[var(--line)] bg-white p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[var(--ink)] active:translate-y-[1px]"
            key={suggestion.id}
            onClick={() => onSelect(suggestion.id)}
            style={{ "--index": index } as React.CSSProperties}
            type="button"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{suggestion.name}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
                  {mode === "simple" ? simpleRotationThesis(suggestion) : suggestion.thesis}
                </p>
              </div>
              <span className="number-font shrink-0 border border-[var(--warning)]/20 bg-[var(--warning-soft)] px-2.5 py-1 text-sm font-semibold text-[var(--warning)]">
                {suggestion.score}
              </span>
            </div>

            <div className="mt-3 grid gap-2 border-y border-[var(--line)] py-3 min-[480px]:grid-cols-3">
              <RotationStabilityMetric
                label={mode === "simple" ? "Tendenz" : "These"}
                tone={rotationTrendTone(suggestion.stability?.trend)}
                value={rotationTrendLabel(suggestion.stability?.trend)}
              />
              <RotationStabilityMetric
                label="Sichtbar"
                tone={(suggestion.stability?.refreshes ?? 0) >= 3 ? "positive" : "neutral"}
                value={formatUpdateCount(suggestion.stability?.refreshes ?? 1)}
                help="So oft blieb diese Rotationsthese nach einem Daten-Update weiter sichtbar."
              />
              <RotationStabilityMetric
                label={mode === "simple" ? "Vertrauen" : "Confidence"}
                tone={dataTrustTone(suggestion.stability?.confidence ?? 50)}
                value={`${suggestion.stability?.confidence ?? 50}/100`}
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {(mode === "simple" ? suggestion.evidence.slice(0, 3) : suggestion.evidence).map((evidence) => (
                <EvidenceChip evidence={evidence} key={evidence.label} />
              ))}
            </div>

            <div className="mt-3 grid gap-2 border-t border-[var(--line)] pt-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <p className="text-xs leading-5 text-[var(--ink-muted)]">{mode === "simple" ? "Naechster Schritt: Profil oeffnen und pruefen, ob Risiko und Datenqualitaet passen." : suggestion.risk}</p>
              <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
                Details
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
          </button>
        )) : (
          <div className="border border-dashed border-[var(--line)] bg-white/70 p-4 text-sm leading-6 text-[var(--ink-muted)]">
            Aktuell gibt es keine ausreichend stabile 3-6M-Rotationsthese. Das ist ein valides Signal: lieber warten, bis Breite, Risiko und mittlere Timeframes zusammenpassen.
          </div>
        )}
      </div>
    </div>
  );
}

function RotationHistoryPanel({
  history,
  suggestions,
  onSelect
}: {
  history: RotationHistoryMap;
  suggestions: DashboardResponse["rotationSuggestions"];
  onSelect: (id: string) => void;
}) {
  const rows = suggestions.map((suggestion, index) => {
    const points = history[suggestion.id] ?? [];
    const latest = points[0];
    return {
      suggestion,
      points,
      latest,
      refreshCount: Math.max(points.length, suggestion.stability?.refreshes ?? 1),
      stableScore: latest ? thesisStabilityScore(points) : suggestion.stability?.confidence ?? 50,
      index
    };
  });

  return (
    <section className="border-y border-[var(--line)] bg-white/72 p-4">
      <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Rotation History</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight">These Stability ueber Updates</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ink-muted)]">
            Jedes Daten-Update schreibt die Top-Rotationskandidaten lokal mit. Die Fenster 1, 3 und 5 Updates zeigen, wie stabil die These in diesem Verlauf bleibt. Zu neu heisst: Dafuer gibt es noch nicht genug gespeicherte Updates.
          </p>
        </div>
        <span className="number-font border border-[var(--line)] bg-white px-3 py-2 text-sm font-semibold text-[var(--ink-muted)]">
          {Object.values(history).reduce((count, points) => count + points.length, 0)} Snapshots
        </span>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        {rows.length ? rows.map(({ suggestion, points, refreshCount, stableScore, index }) => (
          <button
            className="cascade-in border border-[var(--line)] bg-white p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[var(--ink)] active:translate-y-[1px]"
            key={suggestion.id}
            onClick={() => onSelect(suggestion.id)}
            style={{ "--index": index } as React.CSSProperties}
            type="button"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{suggestion.name}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  {refreshCount >= 5 ? "5+ Updates stabil" : `${formatUpdateCount(refreshCount)} beobachtet`}
                </p>
              </div>
              <span className={`number-font shrink-0 border px-2.5 py-1 text-xs font-semibold ${toneClasses[dataTrustTone(stableScore)]}`}>
                {Math.round(stableScore)}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <RotationStabilityMetric label="1 Update" value={historyWindowValue(points, 1)} tone={historyWindowTone(points, 1)} help={historyWindowHelp(1)} />
              <RotationStabilityMetric label="3 Updates" value={historyWindowValue(points, 3)} tone={historyWindowTone(points, 3)} help={historyWindowHelp(3)} />
              <RotationStabilityMetric label="5 Updates" value={historyWindowValue(points, 5)} tone={historyWindowTone(points, 5)} help={historyWindowHelp(5)} />
            </div>

            <div className="mt-3 flex h-9 items-end gap-1 border-t border-[var(--line)] pt-3">
              {(points.length ? points.slice(0, 8).reverse() : [{ score: suggestion.score, updatedAt: "", confidence: suggestion.stability?.confidence ?? 50, rank: 1, id: suggestion.id, name: suggestion.name }]).map((point, pointIndex) => (
                <span
                  aria-hidden="true"
                  className="w-full bg-[var(--positive)]"
                  key={`${point.updatedAt}-${pointIndex}`}
                  style={{ height: `${Math.max(14, Math.min(100, point.score))}%`, opacity: 0.42 + pointIndex * 0.06 }}
                />
              ))}
            </div>
          </button>
        )) : (
          <div className="border border-dashed border-[var(--line)] bg-white p-4 text-sm leading-6 text-[var(--ink-muted)]">
            Noch keine Rotation-History. Nach dem naechsten Daten-Update wird der erste Stand gespeichert.
          </div>
        )}
      </div>
    </section>
  );
}

function SimpleThesisStabilitySummary({
  history,
  suggestions,
  onSelect
}: {
  history: RotationHistoryMap;
  suggestions: DashboardResponse["rotationSuggestions"];
  onSelect: (id: string) => void;
}) {
  const topSuggestions = suggestions.slice(0, 3);

  return (
    <section className="border-y border-[var(--line)] bg-white/72 p-4">
      <div className="grid gap-3 lg:grid-cols-[220px_1fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Stabilitaet</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight">Bleibt die Idee stehen?</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
            Nach jedem Daten-Update wird geprueft, ob die Idee noch auf der Liste steht. 1, 3 und 5 Updates zeigen, ob sie nur kurz auftaucht oder wirklich stehen bleibt.
          </p>
        </div>
        <div className="grid gap-2 md:grid-cols-3">
          {topSuggestions.map((suggestion) => {
            const points = history[suggestion.id] ?? [];
            return (
              <button
                className="border border-[var(--line)] bg-white p-3 text-left transition duration-200 hover:border-[var(--ink)] active:translate-y-[1px]"
                key={suggestion.id}
                onClick={() => onSelect(suggestion.id)}
                type="button"
              >
                <p className="truncate text-sm font-semibold">{suggestion.name}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
                  {points.length >= 5 ? "Schon 5 Updates beobachtet." : points.length >= 3 ? "Seit 3 Updates auf der Liste." : "Noch frische Idee."}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <RotationStabilityMetric label="1 Update" value={historyWindowValue(points, 1)} tone={historyWindowTone(points, 1)} help={historyWindowHelp(1)} />
                  <RotationStabilityMetric label="3 Updates" value={historyWindowValue(points, 3)} tone={historyWindowTone(points, 3)} help={historyWindowHelp(3)} />
                  <RotationStabilityMetric label="5 Updates" value={historyWindowValue(points, 5)} tone={historyWindowTone(points, 5)} help={historyWindowHelp(5)} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function RotationBucketBoard({
  buckets,
  onSelect,
  selectedId
}: {
  buckets: RotationBucket[];
  onSelect: (id: string) => void;
  selectedId?: string;
}) {
  return (
    <section className="border-y border-[var(--line)] bg-white/72 p-3 sm:p-4">
      <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Rotationslogik</p>
          <h2 className="text-lg font-semibold tracking-tight">Frisch, bestaetigt oder schon heiss gelaufen?</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ink-muted)]">
            Links sind die frischeren 3-6M-Ideen. In der Mitte stehen Trends, die schon laufen. Rechts siehst du Leader, bei denen Warten oft sinnvoller ist.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="border border-[var(--positive)]/20 bg-[var(--positive-soft)] px-2.5 py-1 text-[var(--positive)]">3-6M</span>
          <span className="border border-[var(--warning)]/20 bg-[var(--warning-soft)] px-2.5 py-1 text-[var(--warning)]">bestaetigt</span>
          <span className="border border-[var(--negative)]/20 bg-[var(--negative-soft)] px-2.5 py-1 text-[var(--negative)]">ueberdehnt</span>
        </div>
      </div>

      <div className="mt-4 grid gap-3 xl:grid-cols-3">
        {buckets.map((bucket) => (
          <div className={`border p-3 ${toneClasses[bucket.tone]}`} key={bucket.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em]">{bucket.label}</p>
                <p className="mt-2 break-words text-sm leading-6 opacity-80">{bucket.helper}</p>
              </div>
              <span className="number-font shrink-0 border border-current/20 bg-white/36 px-2 py-1 text-xs font-semibold">{bucket.items.length}</span>
            </div>
            <div className="mt-3 grid gap-2">
              {bucket.items.map((item) => (
                <button
                  className={`border bg-white/72 p-3 text-left transition duration-200 hover:border-[var(--ink)] active:translate-y-[1px] ${
                    selectedId === item.id ? "border-[var(--ink)]" : "border-current/16"
                  }`}
                  key={`${bucket.id}-${item.id}`}
                  onClick={() => onSelect(item.id)}
                  type="button"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--ink)]">{item.name}</p>
                      <p className="mt-1 truncate text-xs uppercase tracking-[0.12em] text-[var(--ink-muted)]">{item.group}</p>
                    </div>
                    <span className="number-font shrink-0 text-sm font-semibold text-[var(--ink)]">{Math.round(rotationStageScore(item, bucket.id))}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-3">
                    <SmallHeatFact label="1M" value={formatPercent(item.return1m)} tone={item.return1m >= 0 ? "positive" : "negative"} />
                    <SmallHeatFact label="3M" value={formatPercent(item.return3m)} tone={item.return3m >= 30 ? "warning" : item.return3m < 0 ? "negative" : "neutral"} />
                    <SmallHeatFact label="Risiko" value={`${item.outflowRisk}`} tone={item.outflowRisk >= 58 ? "warning" : "neutral"} />
                  </div>
                </button>
              ))}
              {!bucket.items.length ? (
                <div className="border border-dashed border-current/20 bg-white/50 p-3 text-sm leading-6 opacity-80">
                  Nach dem naechsten Refresh koennen hier Kandidaten auftauchen.
                </div>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function TrueHeatmapPage({
  mode,
  results,
  selectedId,
  onOpenDrilldown,
  onOpenProfile,
  onSelect
}: {
  mode: ExperienceMode;
  results: SectorResult[];
  selectedId?: string;
  onOpenDrilldown: () => void;
  onOpenProfile: () => void;
  onSelect: (id: string) => void;
}) {
  const [heatPeriod, setHeatPeriod] = useState<HeatRankPeriod>("3M");
  const sortedResults = [...results].sort((a, b) => b.rotationScore + b.flowProxyScore - (a.rotationScore + a.flowProxyScore));
  const heatRankedResults = useMemo(() => createHeatRankedResults(results, heatPeriod), [heatPeriod, results]);
  const rotationCandidates = useMemo(() => createSectorRotationCandidates(results), [results]);
  const selected = sortedResults.find((item) => item.id === selectedId) ?? sortedResults[0];
  const avgOutflow = average(results.map((result) => result.outflowRisk));
  const metrics = [
    { label: mode === "simple" ? "Geld" : "Flow", getValue: (item: SectorResult) => item.flowProxyScore, mode: "positive" as const },
    { label: "Rotation", getValue: (item: SectorResult) => item.rotationScore, mode: "positive" as const },
    { label: "Momentum", getValue: (item: SectorResult) => item.momentumScore, mode: "positive" as const },
    { label: mode === "simple" ? "Marktstaerke" : "Rel. Strength", getValue: (item: SectorResult) => item.relativeStrengthScore, mode: "positive" as const },
    { label: mode === "simple" ? "Risiko" : "Outflow Risk", getValue: (item: SectorResult) => item.outflowRisk, mode: "risk" as const }
  ];

  return (
    <section className="grid min-w-0 gap-5">
      <div className="min-w-0 border-y border-[var(--line)] bg-white/72 p-3 sm:p-4">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">{mode === "simple" ? "Grosse Heatmap" : "True Heatmap"}</p>
            <h2 className="text-lg font-semibold tracking-tight">{mode === "simple" ? "Alle Bereiche auf einen Blick" : "Sector Heat Rankings und Signal-Matrix"}</h2>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className="border border-[var(--positive)]/20 bg-[var(--positive-soft)] px-2.5 py-1 text-[var(--positive)]">stark</span>
            <span className="border border-[var(--warning)]/20 bg-[var(--warning-soft)] px-2.5 py-1 text-[var(--warning)]">beobachten</span>
            <span className="border border-[var(--negative)]/20 bg-[var(--negative-soft)] px-2.5 py-1 text-[var(--negative)]">schwach</span>
          </div>
        </div>

        <SectorHeatRankingBoard
          activePeriod={heatPeriod}
          onChangePeriod={setHeatPeriod}
          onSelect={onSelect}
          results={heatRankedResults}
          rotationCandidates={rotationCandidates}
          selectedId={selectedId}
        />
      </div>

      <section className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 border-y border-[var(--line)] bg-white/72 p-3 sm:p-4">
          <div className="border-b border-[var(--line)] pb-4">
          <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">{mode === "simple" ? "Signalmatrix" : "Signal Matrix"}</p>
              <h3 className="text-base font-semibold tracking-tight">{mode === "simple" ? "Geld, Rotation, Momentum und Risiko" : "Flow, Rotation, Momentum und Risiko"}</h3>
            </div>
            <p className="text-xs leading-5 text-[var(--ink-muted)]">Detailansicht fuer die Werte hinter den Ranking-Karten.</p>
          </div>
          </div>

        <div className="grid min-w-0 gap-2 md:hidden">
          {sortedResults.map((item, index) => (
            <button
              className={`cascade-in w-full max-w-[calc(100vw-3rem)] min-w-0 overflow-hidden border p-3 text-left transition duration-200 active:translate-y-[1px] ${
                selectedId === item.id ? "border-[var(--ink)] bg-white" : "border-[var(--line)] bg-white/76"
              }`}
              key={item.id}
              onClick={() => onSelect(item.id)}
              style={{ "--index": index } as React.CSSProperties}
              type="button"
            >
              <div className="flex min-w-0 flex-col items-start gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{item.name}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.13em] text-[var(--ink-muted)]">{item.group}</p>
                </div>
                <StatusPill mode={mode} status={item.status} />
              </div>
              <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {metrics.map((metric) => (
                  <MobileHeatmapValue
                    key={`${item.id}-${metric.label}`}
                    label={metric.label}
                    mode={metric.mode}
                    value={metric.getValue(item)}
                  />
                ))}
              </div>
            </button>
          ))}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-[220px_repeat(5,minmax(92px,1fr))_120px] gap-1 border-b border-[var(--line)] pb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              <span>Basket</span>
              {metrics.map((metric) => (
                <span className="text-center" key={metric.label}>
                  {metric.label}
                </span>
              ))}
              <span className="text-right">Status</span>
            </div>

            <div className="mt-2 grid gap-1">
              {sortedResults.map((item, index) => (
                <button
                  className={`cascade-in grid min-h-14 grid-cols-[220px_repeat(5,minmax(92px,1fr))_120px] items-stretch gap-1 text-left transition duration-200 active:translate-y-[1px] ${
                    selectedId === item.id ? "outline outline-2 outline-[var(--ink)]" : "hover:outline hover:outline-1 hover:outline-[var(--ink)]"
                  }`}
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  style={{ "--index": index } as React.CSSProperties}
                  type="button"
                >
                  <span className="flex min-w-0 flex-col justify-center border border-[var(--line)] bg-white px-3 py-2">
                    <span className="truncate text-sm font-semibold">{item.name}</span>
                    <span className="mt-1 truncate text-xs uppercase tracking-[0.12em] text-[var(--ink-muted)]">{item.group}</span>
                  </span>
                  {metrics.map((metric) => (
                    <HeatmapValueCell
                      key={`${item.id}-${metric.label}`}
                      label={metric.label}
                      mode={metric.mode}
                      value={metric.getValue(item)}
                    />
                  ))}
                  <span className="flex items-center justify-end border border-[var(--line)] bg-white px-2">
                    <StatusPill mode={mode} status={item.status} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
        </div>

      <div className="grid min-w-0 self-start gap-5">
        {sortedResults[0] ? (
          <div className="border-y border-[var(--line)] bg-white/72 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">{mode === "simple" ? "Lesen lernen" : "Heatmap Read"}</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight">So liest du die Matrix</h2>
            <div className="mt-4 grid gap-3 text-sm leading-6 text-[var(--ink-muted)]">
              <p>Gruene Felder sind konstruktiv: Staerke, Rotation oder Momentum passen.</p>
              <p>Rot bedeutet Vorsicht. Beim Risiko ist weniger besser.</p>
              <p>Gute Rotation ist nicht nur Performance, sondern neue Staerke ohne extremes Risiko.</p>
            </div>
          </div>
        ) : null}
        {selected ? (
          mode === "simple" ? (
            <SimpleSelectedRead selected={selected} onOpenDrilldown={onOpenDrilldown} onOpenProfile={onOpenProfile} />
          ) : (
            <DockedInspector item={selected} avgOutflow={avgOutflow} onOpenDrilldown={onOpenDrilldown} />
          )
        ) : null}
      </div>
      </section>
    </section>
  );
}

function SectorHeatRankingBoard({
  activePeriod,
  onChangePeriod,
  onSelect,
  results,
  rotationCandidates,
  selectedId
}: {
  activePeriod: HeatRankPeriod;
  onChangePeriod: (period: HeatRankPeriod) => void;
  onSelect: (id: string) => void;
  results: SectorResult[];
  rotationCandidates: SectorResult[];
  selectedId?: string;
}) {
  return (
    <section className="overflow-hidden border border-[var(--line)] bg-[#f7faf9] p-3 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Sektor-Rangliste</p>
          <h3 className="mt-1 text-xl font-semibold tracking-tight">Welche Sektoren sind heiss gelaufen?</h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--ink-muted)]">
            {activePeriod === "rotation" ? "Top Setups nach stabilerer 3-6M-Rotation, Geld-Druck und Risiko." : "Oben die staerksten Gewinner, unten die schwaechsten Bereiche im gewaehlten Zeitraum."}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {heatRankOptions.map((option) => (
            <button
              className={`min-h-9 border px-3 py-1.5 text-xs font-semibold transition duration-200 active:translate-y-[1px] ${
                activePeriod === option.key
                  ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                  : "border-[var(--line)] bg-white text-[var(--ink-muted)] hover:border-[var(--ink)]"
              }`}
              key={option.key}
              onClick={() => onChangePeriod(option.key)}
              title={option.helper}
              type="button"
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {results.map((item, index) => (
          <SectorHeatRankCard
            activePeriod={activePeriod}
            index={index}
            item={item}
            key={item.id}
            onSelect={onSelect}
            selected={selectedId === item.id}
          />
        ))}
      </div>

      <div className="mt-4 grid gap-3 border-t border-[var(--line)] pt-4 lg:grid-cols-[220px_1fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">3-6M Watchlist</p>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
            Interessant sind nicht die staerksten 1W-Spikes, sondern Sektoren mit sauberer 1M/3M/6M-Struktur, Breite und kontrolliertem Risiko.
          </p>
        </div>
        <div className="grid gap-2 md:grid-cols-3">
          {rotationCandidates.map((candidate) => (
            <button
              className="border border-[var(--line)] bg-white p-3 text-left transition duration-200 hover:border-[var(--ink)] active:translate-y-[1px]"
              key={candidate.id}
              onClick={() => onSelect(candidate.id)}
              type="button"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{candidate.name}</p>
                  <p className="mt-1 truncate text-xs uppercase tracking-[0.12em] text-[var(--ink-muted)]">{candidate.group}</p>
                </div>
                <span className="number-font border border-[var(--warning)]/20 bg-[var(--warning-soft)] px-2 py-1 text-xs font-semibold text-[var(--warning)]">
                  {Math.round(sectorRotationCandidateScore(candidate))}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-3">
                <SmallHeatFact label="1M" value={formatPercent(candidate.return1m)} tone={candidate.return1m >= 0 ? "positive" : "negative"} />
                <SmallHeatFact label="3M" value={formatPercent(candidate.return3m)} tone={candidate.return3m >= 26 ? "warning" : "neutral"} />
                <SmallHeatFact label="Rot" value={`${candidate.rotationScore}`} tone={candidate.rotationScore >= 60 ? "positive" : "neutral"} />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function SectorHeatRankCard({
  activePeriod,
  index,
  item,
  onSelect,
  selected
}: {
  activePeriod: HeatRankPeriod;
  index: number;
  item: SectorResult;
  onSelect: (id: string) => void;
  selected: boolean;
}) {
  const value = getHeatRankValue(item, activePeriod);
  const valueLabel = activePeriod === "rotation" ? `${Math.round(value)}/100` : formatPercent(value);
  const positiveDisplay = activePeriod === "rotation" ? value >= 58 : value >= 0;
  const oneMonthValue = item.return1m;
  const cardTone = heatRankTone(item, activePeriod);
  const isHot = activePeriod !== "rotation" && (value >= 24 || (item.return3m >= 28 && item.return1m >= 6));
  const isWatch = activePeriod === "rotation" && value >= 62;
  const isCold = activePeriod !== "rotation" && value < 0;
  const isCooling = item.return1m < 0 && item.return3m > 8;
  const assetsCount = getAssetRows(item).length || item.representativeAssets.length;

  return (
    <button
      className={`group min-h-32 overflow-hidden border p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[var(--ink)] active:translate-y-[1px] ${
        selected ? "outline outline-2 outline-[var(--ink)]" : ""
      }`}
      onClick={() => onSelect(item.id)}
      style={heatRankCardStyle(cardTone)}
      type="button"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="number-font border border-black/5 bg-white/46 px-2 py-1 text-[11px] font-semibold text-[var(--ink-muted)]">#{index + 1}</span>
        {isHot ? (
          <span className="border border-[var(--negative)]/20 bg-[var(--negative)] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
            Hot
          </span>
        ) : isWatch ? (
          <span className="border border-[var(--warning)]/20 bg-[var(--warning-soft)] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--warning)]">
            Watch
          </span>
        ) : isCold ? (
          <span className="border border-[var(--negative)]/20 bg-[var(--negative-soft)] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--negative)]">
            Cold
          </span>
        ) : isCooling ? (
          <span className="border border-[var(--warning)]/20 bg-[var(--warning-soft)] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--warning)]">
            Cooling
          </span>
        ) : null}
      </div>

      <div className="mt-4 min-w-0">
        <p className="truncate text-sm font-semibold">{item.name}</p>
        <p className={`number-font mt-2 text-2xl font-semibold tracking-tight ${positiveDisplay ? "text-[var(--positive)]" : "text-[var(--negative)]"}`}>
          {valueLabel}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_auto] items-end gap-3 border-t border-black/6 pt-3">
        <p className="number-font text-xs text-[var(--ink-muted)]">{assetsCount} Werte</p>
        <p className={`number-font text-xs font-semibold ${oneMonthValue >= 0 ? "text-[var(--positive)]" : "text-[var(--negative)]"}`}>
          1M: {formatPercent(oneMonthValue)}
        </p>
      </div>
    </button>
  );
}

function SmallHeatFact({ label, value, tone }: { label: string; value: string; tone: SignalTone }) {
  return (
    <span className={`min-w-0 border px-2 py-1.5 ${toneClasses[tone]}`}>
      <span className="block truncate text-[10px] font-semibold uppercase tracking-[0.1em]">{label}</span>
      <span className="number-font mt-1 block truncate text-xs font-semibold">{value}</span>
    </span>
  );
}

function DrilldownPage({
  mode,
  results,
  selectedId,
  watchlist,
  onOpenProfile,
  onSelect,
  onToggleAssetWatchlist,
  onToggleSectorWatchlist
}: {
  mode: ExperienceMode;
  results: SectorResult[];
  selectedId?: string;
  watchlist: WatchlistItem[];
  onOpenProfile: () => void;
  onSelect: (id: string) => void;
  onToggleAssetWatchlist: (basket: SectorResult, asset: AssetBreakdown) => void;
  onToggleSectorWatchlist: (item: SectorResult) => void;
}) {
  const [basketQuery, setBasketQuery] = useState("");
  const [basketCluster, setBasketCluster] = useState<UniverseFilter>("all");
  const [assetQuery, setAssetQuery] = useState("");
  const [sortKey, setSortKey] = useState<AssetSortKey>("rank");
  const [selectedAssetSymbol, setSelectedAssetSymbol] = useState<string | null>(null);
  const selectedBasket = results.find((item) => item.id === selectedId) ?? results[0];
  const basketCounts = useMemo(() => countFilters(results), [results]);
  const basketRows = useMemo(
    () =>
      filterResults(results, basketCluster)
        .filter((item) => `${item.name} ${item.group} ${item.representativeAssets.join(" ")}`.toLowerCase().includes(basketQuery.toLowerCase()))
        .sort((a, b) => b.rotationScore + b.flowProxyScore - (a.rotationScore + a.flowProxyScore)),
    [basketCluster, basketQuery, results]
  );
  const assetRows = useMemo(() => {
    if (!selectedBasket) {
      return [];
    }

    return getAssetRows(selectedBasket)
      .filter((asset) => `${asset.symbol} ${asset.name} ${asset.role}`.toLowerCase().includes(assetQuery.toLowerCase()))
      .sort((a, b) => compareAssets(a, b, sortKey));
  }, [assetQuery, selectedBasket, sortKey]);
  const selectedAsset = assetRows.find((asset) => asset.symbol === selectedAssetSymbol) ?? assetRows[0];
  const bestOneMonth = maxBy(assetRows, (asset) => asset.return1m);
  const weakestOneMonth = minBy(assetRows, (asset) => asset.return1m);
  const dispersion = bestOneMonth && weakestOneMonth ? bestOneMonth.return1m - weakestOneMonth.return1m : 0;
  const recommendation = selectedBasket ? createAssetRecommendation(selectedBasket, assetRows) : createEmptyAssetRecommendation();
  const sectorWatched = isSectorWatched(watchlist, selectedBasket.id);
  const assetWatched = selectedAsset ? isAssetWatched(watchlist, selectedBasket.id, selectedAsset.symbol) : false;
  const visibleAssetRows = mode === "simple" ? assetRows.slice(0, 12) : assetRows;

  if (!selectedBasket) {
    return <InlineNotice tone="neutral" title="Noch keine Baskets" text="Nach dem ersten Refresh erscheinen hier die Einzelwerte pro Basket." />;
  }

  return (
    <section className="grid min-w-0 gap-5 xl:grid-cols-[280px_minmax(0,1fr)_340px]">
      <aside className="min-w-0 self-start border-y border-[var(--line)] bg-white/72 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Auswahl</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight">Basket-Auswahl</h2>
          </div>
          <BarChart3 className="h-5 w-5 text-[var(--positive)]" aria-hidden="true" />
        </div>

        <label className="mt-4 flex min-h-10 items-center gap-2 border border-[var(--line)] bg-white px-3 text-sm">
          <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
          <span className="sr-only">Basket suchen</span>
          <input
            className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-[var(--ink-muted)]"
            onChange={(event) => setBasketQuery(event.target.value)}
            placeholder="Basket suchen"
            value={basketQuery}
          />
        </label>

        <CompactClusterFilter active={basketCluster} counts={basketCounts} onChange={setBasketCluster} />

        <div className="mt-3 grid max-h-[64dvh] gap-2 overflow-y-auto pr-1">
          {basketRows.map((item) => (
            <button
              className={`grid min-h-14 grid-cols-[1fr_auto] items-center gap-2 border px-3 py-2 text-left transition duration-200 active:translate-y-[1px] ${
                selectedBasket.id === item.id ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--line)] bg-white hover:border-[var(--ink)]"
              }`}
              key={item.id}
              onClick={() => onSelect(item.id)}
              type="button"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{item.name}</span>
                <span className={`mt-1 block truncate text-xs ${selectedBasket.id === item.id ? "text-white/64" : "text-[var(--ink-muted)]"}`}>
                  {item.group}
                </span>
              </span>
              <span className="number-font text-sm font-semibold">{item.assetBreakdown?.length ?? item.representativeAssets.length}</span>
            </button>
          ))}
          {!basketRows.length ? (
            <div className="border border-dashed border-[var(--line)] bg-white p-3 text-sm leading-6 text-[var(--ink-muted)]">
              Kein Basket in diesem Cluster. Suche loeschen oder Cluster wechseln.
            </div>
          ) : null}
        </div>
      </aside>

      <div className="min-w-0 border-y border-[var(--line)] bg-white/72 p-3 sm:p-4">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">{mode === "simple" ? "Einzelwerte" : "Asset Drilldown"}</p>
            <h2 className="mt-1 break-words text-xl font-semibold tracking-tight">{selectedBasket.name}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--ink-muted)]">
              {mode === "simple"
                ? "Die wichtigsten Einzelwerte aus diesem Basket. Gruen ist besser, hohes Risiko erst genauer pruefen."
                : "Einzelwerte aus dem Basket, nach internem Signal-Rank oder Performance sortierbar."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusPill mode={mode} status={selectedBasket.status} />
            <button
              className={`inline-flex min-h-9 items-center justify-center border px-3 py-1.5 text-xs font-semibold transition duration-200 active:translate-y-[1px] ${
                sectorWatched ? "border-[var(--positive)]/20 bg-[var(--positive-soft)] text-[var(--positive)]" : "border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--ink)]"
              }`}
              onClick={() => onToggleSectorWatchlist(selectedBasket)}
              type="button"
            >
              {sectorWatched ? "Sektor gespeichert" : "Sektor speichern"}
            </button>
            {selectedAsset ? (
              <button
                className={`inline-flex min-h-9 items-center justify-center border px-3 py-1.5 text-xs font-semibold transition duration-200 active:translate-y-[1px] ${
                  assetWatched ? "border-[var(--positive)]/20 bg-[var(--positive-soft)] text-[var(--positive)]" : "border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--ink)]"
                }`}
                onClick={() => onToggleAssetWatchlist(selectedBasket, selectedAsset)}
                type="button"
              >
                {assetWatched ? `${selectedAsset.symbol} gespeichert` : `${selectedAsset.symbol} speichern`}
              </button>
            ) : null}
            <button
              className="inline-flex min-h-9 items-center justify-center gap-1.5 border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-white transition duration-200 active:translate-y-[1px]"
              onClick={onOpenProfile}
              type="button"
            >
              Profil
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid gap-2 md:grid-cols-4">
          <DrilldownStat label={mode === "simple" ? "Staerkster Wert" : "Top 1M"} value={bestOneMonth ? bestOneMonth.symbol : "-"} helper={bestOneMonth ? formatPercent(bestOneMonth.return1m) : "keine Daten"} tone="positive" />
          <DrilldownStat label="Schwaechste 1M" value={weakestOneMonth ? weakestOneMonth.symbol : "-"} helper={weakestOneMonth ? formatPercent(weakestOneMonth.return1m) : "keine Daten"} tone={weakestOneMonth && weakestOneMonth.return1m < 0 ? "negative" : "neutral"} />
          <DrilldownStat label={mode === "simple" ? "Abstand" : "Dispersion"} value={formatPercent(dispersion)} helper="Top minus schwachster 1M-Wert" tone={dispersion >= 12 ? "warning" : "neutral"} />
          <DrilldownStat label={mode === "simple" ? "Daten" : "Coverage"} value={`${assetRows.length}`} helper={`${selectedBasket.dataQuality} Basket-Daten`} tone={selectedBasket.dataQuality === "live" ? "positive" : "warning"} />
        </div>

        <div className="mt-4 grid gap-3 border-y border-[var(--line)] py-3 lg:grid-cols-[1fr_auto] lg:items-center">
          <label className="flex min-h-10 items-center gap-2 border border-[var(--line)] bg-white px-3 text-sm">
            <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
            <span className="sr-only">Asset filtern</span>
            <input
              className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-[var(--ink-muted)]"
              onChange={(event) => setAssetQuery(event.target.value)}
              placeholder="Asset, Coin oder ETF filtern"
              value={assetQuery}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {assetSortOptions.map((option) => (
              <button
                className={`inline-flex min-h-9 items-center gap-1.5 border px-2.5 py-1 text-xs font-semibold transition duration-200 active:translate-y-[1px] ${
                  sortKey === option.key
                    ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                    : "border-[var(--line)] bg-white text-[var(--ink-muted)] hover:border-[var(--ink)]"
                }`}
                key={option.key}
                onClick={() => setSortKey(option.key)}
                type="button"
              >
                <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                {mode === "simple" ? simpleAssetSortLabel(option.key) : option.label}
              </button>
            ))}
          </div>
        </div>

        {visibleAssetRows.length ? (
          <>
            {mode === "simple" ? (
              <SimpleAssetFocusGrid assets={visibleAssetRows} onSelect={setSelectedAssetSymbol} selectedAsset={selectedAsset} />
            ) : (
            <div className="hidden overflow-x-auto lg:block">
              <div className="min-w-[980px]">
                <div className="grid grid-cols-[180px_repeat(5,88px)_repeat(4,96px)] gap-1 border-b border-[var(--line)] pb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  <span>Asset</span>
                  <span className="text-right">1W</span>
                  <span className="text-right">1M</span>
                  <span className="text-right">3M</span>
                  <span className="text-right">6M</span>
                  <span className="text-right">Vol</span>
                  <span className="text-right">Flow</span>
                  <span className="text-right">Momentum</span>
                  <span className="text-right">Rotation</span>
                  <span className="text-right">Risk</span>
                </div>
                <div className="mt-2 grid gap-1">
                  {assetRows.map((asset, index) => (
                    <button
                      className={`cascade-in grid min-h-14 grid-cols-[180px_repeat(5,88px)_repeat(4,96px)] items-center gap-1 text-left transition duration-200 active:translate-y-[1px] ${
                        selectedAsset?.symbol === asset.symbol ? "outline outline-2 outline-[var(--ink)]" : "hover:outline hover:outline-1 hover:outline-[var(--ink)]"
                      }`}
                      key={asset.symbol}
                      onClick={() => setSelectedAssetSymbol(asset.symbol)}
                      style={{ "--index": index } as React.CSSProperties}
                      type="button"
                    >
                      <span className="flex min-w-0 flex-col justify-center border border-[var(--line)] bg-white px-3 py-2">
                        <span className="number-font truncate text-sm font-semibold">{asset.symbol}</span>
                        <span className="mt-1 truncate text-xs text-[var(--ink-muted)]">{asset.role}</span>
                      </span>
                      <AssetPercentCell value={asset.return1w} />
                      <AssetPercentCell value={asset.return1m} />
                      <AssetPercentCell value={asset.return3m} />
                      <AssetPercentCell value={asset.return6m} />
                      <AssetPercentCell value={asset.volumeTrend} />
                      <AssetScoreCell value={asset.flowProxyScore} />
                      <AssetScoreCell value={asset.momentumScore} />
                      <AssetScoreCell value={asset.rotationScore} />
                      <AssetScoreCell value={asset.outflowRisk} inverse />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            )}

            {mode === "advanced" ? (
            <div className="mt-3 grid gap-2 lg:hidden">
              {visibleAssetRows.map((asset, index) => (
                <button
                  className={`cascade-in border p-3 text-left transition duration-200 active:translate-y-[1px] ${
                    selectedAsset?.symbol === asset.symbol ? "border-[var(--ink)] bg-white" : "border-[var(--line)] bg-white/76"
                  }`}
                  key={asset.symbol}
                  onClick={() => setSelectedAssetSymbol(asset.symbol)}
                  style={{ "--index": index } as React.CSSProperties}
                  type="button"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="number-font truncate text-sm font-semibold">{asset.symbol}</p>
                      <p className="mt-1 truncate text-xs text-[var(--ink-muted)]">{asset.name}</p>
                    </div>
                    <span className="border border-[var(--line)] bg-[var(--surface-muted)] px-2 py-1 text-xs font-semibold text-[var(--ink-muted)]">{asset.role}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <MiniMetric label="1M" value={formatPercent(asset.return1m)} tone={asset.return1m >= 0 ? "positive" : "negative"} />
                    <MiniMetric label="3M" value={formatPercent(asset.return3m)} tone={asset.return3m >= 0 ? "positive" : "negative"} />
                    <MiniMetric label="Flow" value={`${asset.flowProxyScore}`} tone={asset.flowProxyScore >= 60 ? "positive" : "neutral"} />
                    <MiniMetric label="Risk" value={`${asset.outflowRisk}`} tone={asset.outflowRisk >= 58 ? "warning" : "neutral"} />
                  </div>
                </button>
              ))}
            </div>
            ) : null}
          </>
        ) : (
          <div className="border border-dashed border-[var(--line)] bg-white p-6">
            <p className="text-sm font-semibold">Keine Einzelwerte in diesem Filter</p>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
              Loesche den Asset-Filter oder wechsle links den Basket.
            </p>
          </div>
        )}

        <AssetRecommendationPanel recommendation={recommendation} />
        {mode === "advanced" ? <TradingViewChartPanel asset={selectedAsset} basket={selectedBasket} /> : null}
      </div>

      <div className="grid min-w-0 self-start gap-4 xl:sticky xl:top-32">
        <StickyAssetRecommendationPanel
          basket={selectedBasket}
          onSelectAsset={setSelectedAssetSymbol}
          recommendation={recommendation}
        />
        {mode === "advanced" ? <AssetDetailPanel asset={selectedAsset} basket={selectedBasket} /> : null}
      </div>
    </section>
  );
}

function SectorProfilePage({
  dataTrust,
  history,
  isMounted,
  item,
  mode,
  onOpenCompare,
  onOpenDrilldown,
  onSelect,
  onToggleWatchlist,
  results,
  watchlist
}: {
  dataTrust: DashboardResponse["dataTrust"];
  history: RotationHistoryPoint[];
  isMounted: boolean;
  item: SectorResult;
  mode: ExperienceMode;
  onOpenCompare: () => void;
  onOpenDrilldown: () => void;
  onSelect: (id: string) => void;
  onToggleWatchlist: (item: SectorResult) => void;
  results: SectorResult[];
  watchlist: WatchlistItem[];
}) {
  const assetRows = getAssetRows(item).slice(0, 12);
  const recommendation = createAssetRecommendation(item, getAssetRows(item));
  const watched = isSectorWatched(watchlist, item.id);
  const peerRows = [...results]
    .filter((candidate) => candidate.id !== item.id && (candidate.group === item.group || candidate.kind === item.kind))
    .sort((a, b) => Math.abs(b.rotationScore - item.rotationScore) - Math.abs(a.rotationScore - item.rotationScore))
    .slice(0, 4);

  return (
    <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="grid min-w-0 gap-5">
        <section className="border-y border-[var(--line)] bg-[#20252b] p-4 text-white">
          <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-start">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/58">{item.group}</p>
              <h2 className="mt-2 break-words text-3xl font-semibold tracking-tight">{item.name}</h2>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-white/68">{createSectorProfileThesis(item, history)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className={`inline-flex min-h-10 items-center justify-center border px-3 py-2 text-sm font-semibold transition duration-200 active:translate-y-[1px] ${
                  watched ? "border-[#9ed6c6]/28 bg-[#9ed6c6]/14 text-[#9ed6c6]" : "border-white/16 bg-white/6 text-white hover:border-white/36"
                }`}
                onClick={() => onToggleWatchlist(item)}
                type="button"
              >
                {watched ? "Gespeichert" : "Speichern"}
              </button>
              <button
                className="inline-flex min-h-10 items-center justify-center gap-2 border border-white bg-white px-3 py-2 text-sm font-semibold text-[#20252b] transition duration-200 active:translate-y-[1px]"
                onClick={onOpenCompare}
                type="button"
              >
                Vergleichen
                <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-2 md:grid-cols-5">
            <IndexHeroStat label={mode === "simple" ? "Geld" : "Flow"} value={`${item.flowProxyScore}/100`} tone={item.flowProxyScore >= 60 ? "positive" : "neutral"} />
            <IndexHeroStat label="Rotation" value={`${item.rotationScore}/100`} tone={item.rotationScore >= 60 ? "positive" : "warning"} />
            <IndexHeroStat label={mode === "simple" ? "Staerke zum Markt" : "Rel. Strength"} value={`${item.relativeStrengthScore}/100`} tone={item.relativeStrengthScore >= 58 ? "positive" : "neutral"} />
            <IndexHeroStat label={mode === "simple" ? "Risiko" : "Outflow Risk"} value={`${item.outflowRisk}/100`} tone={item.outflowRisk >= 58 ? "negative" : "neutral"} />
            <IndexHeroStat label={mode === "simple" ? "Daten" : "Data"} value={item.dataQuality} tone={item.dataQuality === "live" ? "positive" : item.dataQuality === "partial" ? "warning" : "negative"} />
          </div>
        </section>

        <section className={`grid gap-5 ${mode === "simple" ? "" : "lg:grid-cols-[0.8fr_1.2fr]"}`}>
          <div className="border-y border-[var(--line)] bg-white/72 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">{mode === "simple" ? "These bleibt stabil?" : "Thesis Stability"}</p>
            <h3 className="mt-1 text-lg font-semibold tracking-tight">Update-Verlauf</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
              Die Fenster zeigen den Stabilitaets-Score nach 1, 3 und 5 gespeicherten Daten-Updates. Zu neu heisst: Es fehlt noch Verlauf.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <RotationStabilityMetric label="1 Update" value={historyWindowValue(history, 1)} tone={historyWindowTone(history, 1)} help={historyWindowHelp(1)} />
              <RotationStabilityMetric label="3 Updates" value={historyWindowValue(history, 3)} tone={historyWindowTone(history, 3)} help={historyWindowHelp(3)} />
              <RotationStabilityMetric label="5 Updates" value={historyWindowValue(history, 5)} tone={historyWindowTone(history, 5)} help={historyWindowHelp(5)} />
            </div>
            <p className="mt-4 text-sm leading-6 text-[var(--ink-muted)]">{history.length ? profileHistoryRead(history) : "Noch kein Verlauf fuer dieses Profil. Das naechste Daten-Update speichert die These lokal."}</p>
          </div>

          {mode === "simple" ? (
            <details className="border-y border-[var(--line)] bg-white/72 p-4">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--ink)]">Belege und Risiken anzeigen</summary>
              <div className="mt-4 grid gap-3">
                <div className="flex flex-wrap gap-2">
                  {[...item.evidence, ...createRotationCandidateProfileEvidence(item)].slice(0, 6).map((evidence) => (
                    <EvidenceChip evidence={evidence} key={`${evidence.label}-${evidence.value}`} />
                  ))}
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  {createResearchChecklist(item).slice(0, 2).map((check) => (
                    <div className="border border-[var(--line)] bg-white p-3 text-sm leading-6 text-[var(--ink-muted)]" key={check}>
                      {check}
                    </div>
                  ))}
                </div>
              </div>
            </details>
          ) : (
          <div className="border-y border-[var(--line)] bg-white/72 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Belege & Risiken</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {[...item.evidence, ...createRotationCandidateProfileEvidence(item)].map((evidence) => (
                <EvidenceChip evidence={evidence} key={`${evidence.label}-${evidence.value}`} />
              ))}
            </div>
            <div className="mt-4 grid gap-2 md:grid-cols-2">
              {createResearchChecklist(item).map((check) => (
                <div className="border border-[var(--line)] bg-white p-3 text-sm leading-6 text-[var(--ink-muted)]" key={check}>
                  {check}
                </div>
              ))}
            </div>
          </div>
          )}
        </section>

        <section className="border-y border-[var(--line)] bg-white/72 p-4">
          <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Assets im Profil</p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight">Top Einzelwerte im Basket</h3>
            </div>
            <button
              className="inline-flex min-h-10 items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-3 py-2 text-sm font-semibold text-white transition duration-200 active:translate-y-[1px]"
              onClick={onOpenDrilldown}
              type="button"
            >
              Voller Drilldown
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {assetRows.map((asset) => (
              <div className="border border-[var(--line)] bg-white p-3" key={asset.symbol}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="number-font truncate text-sm font-semibold">{asset.symbol}</p>
                    <p className="mt-1 truncate text-xs text-[var(--ink-muted)]">{asset.role}</p>
                  </div>
                  <span className="number-font text-sm font-semibold">{Math.round(assetCandidateScore(asset))}</span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <SmallHeatFact label="1M" value={formatPercent(asset.return1m)} tone={asset.return1m >= 0 ? "positive" : "negative"} />
                  <SmallHeatFact label="3M" value={formatPercent(asset.return3m)} tone={asset.return3m >= 0 ? "positive" : "negative"} />
                  <SmallHeatFact label={mode === "simple" ? "Risiko" : "Risk"} value={`${asset.outflowRisk}`} tone={asset.outflowRisk >= 58 ? "warning" : "neutral"} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {mode === "advanced" && recommendation.primary ? <TradingViewChartPanel asset={recommendation.primary} basket={item} /> : null}
      </div>

      <aside className="grid self-start gap-5 xl:sticky xl:top-32">
        {mode === "advanced" ? <RotationRadarPanel isMounted={isMounted} selected={item} /> : null}
        <StickyAssetRecommendationPanel basket={item} onSelectAsset={() => onOpenDrilldown()} recommendation={recommendation} />
        <div className="border-y border-[var(--line)] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Aehnliche Profile</p>
          <div className="mt-3 grid gap-2">
            {peerRows.map((peer) => (
              <button
                className="grid min-h-12 grid-cols-[1fr_auto] items-center gap-2 border border-[var(--line)] bg-white px-3 py-2 text-left transition duration-200 hover:border-[var(--ink)] active:translate-y-[1px]"
                key={peer.id}
                onClick={() => onSelect(peer.id)}
                type="button"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{peer.name}</span>
                  <span className="mt-1 block truncate text-xs text-[var(--ink-muted)]">{peer.group}</span>
                </span>
                <span className="number-font text-sm font-semibold">{peer.rotationScore}</span>
              </button>
            ))}
          </div>
        </div>
        <InlineNotice
          tone={dataTrustTone(dataTrust.score)}
          title={mode === "simple" ? `Datenbasis ${dataTrust.score}/100` : `Data Trust ${dataTrust.score}/100`}
          text={`${dataTrust.label}. Dieses Profil nutzt ${item.dataQuality}-Daten fuer den Basket und Proxy-Signale fuer Einzelwerte.`}
        />
      </aside>
    </section>
  );
}

function CompareModePage({
  mode,
  results,
  selectedId,
  onOpenProfile,
  onSelect
}: {
  mode: ExperienceMode;
  results: SectorResult[];
  selectedId?: string;
  onOpenProfile: () => void;
  onSelect: (id: string) => void;
}) {
  const [leftId, setLeftId] = useState(selectedId ?? results[0]?.id ?? "");
  const [rightId, setRightId] = useState(results.find((item) => item.id !== (selectedId ?? results[0]?.id))?.id ?? results[1]?.id ?? "");
  const left = results.find((item) => item.id === leftId) ?? results[0];
  const right = results.find((item) => item.id === rightId && item.id !== left?.id) ?? results.find((item) => item.id !== left?.id) ?? results[1] ?? left;
  const metrics = mode === "simple" ? compareMetricRows(left, right).slice(0, 5) : compareMetricRows(left, right);

  if (!left || !right) {
    return <InlineNotice tone="neutral" title="Compare braucht zwei Baskets" text="Nach dem ersten Daten-Update kannst du zwei Sektoren direkt vergleichen." />;
  }

  return (
    <section className="grid gap-5">
      <div className="border-y border-[var(--line)] bg-white/72 p-4">
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          <CompareSelect label="Sektor A" onChange={setLeftId} results={results} value={left.id} />
          <CompareSelect label="Sektor B" onChange={setRightId} results={results.filter((item) => item.id !== left.id)} value={right.id} />
          <button
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-white transition duration-200 active:translate-y-[1px]"
            onClick={() => {
              onSelect(left.id);
              onOpenProfile();
            }}
            type="button"
          >
            Profil A
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <section className="grid gap-5 xl:grid-cols-2">
        <CompareHeroCard item={left} title="Sektor A" />
        <CompareHeroCard item={right} title="Sektor B" />
      </section>

      {mode === "simple" ? <SimpleCompareRead left={left} right={right} /> : null}

      <section className="border-y border-[var(--line)] bg-white/72 p-4">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">{mode === "simple" ? "Vergleichsmatrix" : "Compare Matrix"}</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight">{left.name} vs {right.name}</h2>
          </div>
          <ArrowUpDown className="h-5 w-5 text-[var(--positive)]" aria-hidden="true" />
        </div>
        <div className="grid gap-2">
          {metrics.map((metric) => (
            <CompareMetricRow key={metric.label} metric={metric} />
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <CompareAssetsPanel item={left} />
        <CompareAssetsPanel item={right} />
      </section>
    </section>
  );
}

function WatchlistPage({
  items,
  onOpenDrilldown,
  onOpenProfile,
  onRemove,
  onSelect,
  results
}: {
  items: WatchlistItem[];
  onOpenDrilldown: () => void;
  onOpenProfile: () => void;
  onRemove: (id: string) => void;
  onSelect: (id: string) => void;
  results: SectorResult[];
}) {
  const resolved = items
    .map((item) => resolveWatchlistItem(item, results))
    .filter((item): item is NonNullable<ReturnType<typeof resolveWatchlistItem>> => Boolean(item));
  const quickAdds = [...results]
    .sort((a, b) => sectorRotationCandidateScore(b) - sectorRotationCandidateScore(a))
    .slice(0, 6);

  return (
    <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="border-y border-[var(--line)] bg-white/72 p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Merkliste</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight">Gespeicherte Sektoren und Aktien</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--ink-muted)]">
              Die Merkliste bleibt lokal im Browser gespeichert und aktualisiert sich mit jedem Daten-Update.
            </p>
          </div>
          <span className="number-font border border-[var(--line)] bg-white px-3 py-2 text-sm font-semibold text-[var(--ink-muted)]">{items.length} gespeichert</span>
        </div>

        <div className="mt-4 grid gap-3">
          {resolved.length ? resolved.map((entry, index) => (
            <div className="cascade-in border border-[var(--line)] bg-white p-3" key={entry.item.id} style={{ "--index": index } as React.CSSProperties}>
              <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-start">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--ink-muted)]">{entry.item.kind === "sector" ? "Sektor" : "Asset"}</p>
                  <h3 className="mt-1 truncate text-lg font-semibold tracking-tight">{entry.label}</h3>
                  <p className="mt-1 truncate text-sm text-[var(--ink-muted)]">{entry.sector.name} · gespeichert {formatShortDate(entry.item.addedAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="inline-flex min-h-9 items-center justify-center border border-[var(--line)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition duration-200 hover:border-[var(--ink)] active:translate-y-[1px]"
                    onClick={() => {
                      onSelect(entry.sector.id);
                      entry.item.kind === "asset" ? onOpenDrilldown() : onOpenProfile();
                    }}
                    type="button"
                  >
                    Oeffnen
                  </button>
                  <button
                    className="inline-flex min-h-9 items-center justify-center border border-[var(--negative)]/20 bg-[var(--negative-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--negative)] transition duration-200 active:translate-y-[1px]"
                    onClick={() => onRemove(entry.item.id)}
                    type="button"
                  >
                    Entfernen
                  </button>
                </div>
              </div>
              <div className="mt-3 grid gap-2 md:grid-cols-4">
                <MiniMetric label="Geld" value={`${entry.metrics.flowProxyScore}`} tone={entry.metrics.flowProxyScore >= 60 ? "positive" : "neutral"} />
                <MiniMetric label="Rotation" value={`${entry.metrics.rotationScore}`} tone={entry.metrics.rotationScore >= 60 ? "positive" : "warning"} />
                <MiniMetric label="1M" value={formatPercent(entry.metrics.return1m)} tone={entry.metrics.return1m >= 0 ? "positive" : "negative"} />
                <MiniMetric label="Risiko" value={`${entry.metrics.outflowRisk}`} tone={entry.metrics.outflowRisk >= 58 ? "warning" : "neutral"} />
              </div>
            </div>
          )) : (
            <div className="border border-dashed border-[var(--line)] bg-white p-6">
              <p className="text-sm font-semibold">Noch nichts gespeichert</p>
              <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
                Speichere Sektoren im Sector Profile oder einzelne Aktien im Drilldown.
              </p>
            </div>
          )}
        </div>
      </div>

      <aside className="self-start border-y border-[var(--line)] bg-white p-4 xl:sticky xl:top-32">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Vorschlaege</p>
        <h3 className="mt-1 text-lg font-semibold tracking-tight">Top Rotation-Kandidaten</h3>
        <div className="mt-3 grid gap-2">
          {quickAdds.map((item) => (
            <button
              className="grid min-h-14 grid-cols-[1fr_auto] items-center gap-2 border border-[var(--line)] bg-white px-3 py-2 text-left transition duration-200 hover:border-[var(--ink)] active:translate-y-[1px]"
              key={item.id}
              onClick={() => {
                onSelect(item.id);
                onOpenProfile();
              }}
              type="button"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{item.name}</span>
                <span className="mt-1 block truncate text-xs text-[var(--ink-muted)]">{item.group}</span>
              </span>
              <span className="number-font text-sm font-semibold">{Math.round(sectorRotationCandidateScore(item))}</span>
            </button>
          ))}
        </div>
      </aside>
    </section>
  );
}

function AlertsPage({
  alerts,
  evaluations,
  onAdd,
  onRemove,
  onSelect,
  onUpdate,
  results
}: {
  alerts: ResearchAlert[];
  evaluations: ReturnType<typeof evaluateAlerts>;
  onAdd: (alert: Omit<ResearchAlert, "id" | "createdAt" | "enabled">) => void;
  onRemove: (id: string) => void;
  onSelect: (id: string) => void;
  onUpdate: (id: string, updates: Partial<ResearchAlert>) => void;
  results: SectorResult[];
}) {
  const [sectorId, setSectorId] = useState(results[0]?.id ?? "");
  const [metric, setMetric] = useState<AlertMetric>("rotationScore");
  const [comparator, setComparator] = useState<AlertComparator>(">");
  const [threshold, setThreshold] = useState(70);
  const selected = results.find((item) => item.id === sectorId) ?? results[0];
  const triggered = evaluations.filter((evaluation) => evaluation.triggered && evaluation.alert.enabled);

  return (
    <section className="grid gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
      <aside className="self-start border-y border-[var(--line)] bg-white/72 p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Regeln</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">Neue Regel erstellen</h2>
        <div className="mt-4 grid gap-3">
          <CompareSelect label="Sektor" onChange={setSectorId} results={results} value={selected?.id ?? ""} />
          <label className="grid gap-1.5 text-sm font-semibold">
            <span className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">Metrik</span>
            <select className="min-h-11 border border-[var(--line)] bg-white px-3 outline-none" onChange={(event) => setMetric(event.target.value as AlertMetric)} value={metric}>
              {alertMetricOptions.map((option) => (
                <option key={option.key} value={option.key}>{option.label}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-[120px_1fr] gap-2">
            <label className="grid gap-1.5 text-sm font-semibold">
              <span className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">Wenn</span>
              <select className="min-h-11 border border-[var(--line)] bg-white px-3 outline-none" onChange={(event) => setComparator(event.target.value as AlertComparator)} value={comparator}>
                <option value=">">groesser</option>
                <option value="<">kleiner</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-semibold">
              <span className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">Schwelle</span>
              <input
                className="min-h-11 border border-[var(--line)] bg-white px-3 outline-none"
                max={200}
                min={-100}
                onChange={(event) => setThreshold(Number(event.target.value))}
                type="number"
                value={threshold}
              />
            </label>
          </div>
          <button
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-white transition duration-200 active:translate-y-[1px]"
            disabled={!selected}
            onClick={() => selected && onAdd({ sectorId: selected.id, metric, comparator, threshold })}
            type="button"
          >
            Regel speichern
          </button>
        </div>
        <InlineNotice
          tone="neutral"
          title="Lokale Regeln"
          text="Regeln werden beim Laden und nach jedem Refresh gegen den aktuellen Snapshot geprueft. Push- oder E-Mail-Benachrichtigung waere der naechste Backend-Schritt."
        />
      </aside>

      <div className="grid gap-5">
        <section className="border-y border-[var(--line)] bg-white/72 p-4">
          <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Regel-Monitor</p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight">{triggered.length} aktive Treffer</h2>
            </div>
            <span className="number-font border border-[var(--line)] bg-white px-3 py-2 text-sm font-semibold text-[var(--ink-muted)]">{alerts.length} Regeln</span>
          </div>

          <div className="mt-4 grid gap-3">
            {evaluations.length ? evaluations.map((evaluation, index) => (
              <div className={`cascade-in border p-3 ${evaluation.triggered && evaluation.alert.enabled ? toneClasses.positive : "border-[var(--line)] bg-white"}`} key={evaluation.alert.id} style={{ "--index": index } as React.CSSProperties}>
                <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-start">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{evaluation.sector?.name ?? "Unbekannter Sektor"}</p>
                    <p className="mt-1 text-sm leading-6 opacity-80">{formatAlertEvaluation(evaluation)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className="inline-flex min-h-9 items-center justify-center border border-current/20 bg-white/38 px-3 py-1.5 text-xs font-semibold transition duration-200 active:translate-y-[1px]"
                      onClick={() => onUpdate(evaluation.alert.id, { enabled: !evaluation.alert.enabled })}
                      type="button"
                    >
                      {evaluation.alert.enabled ? "Aktiv" : "Pausiert"}
                    </button>
                    {evaluation.sector ? (
                      <button
                        className="inline-flex min-h-9 items-center justify-center border border-current/20 bg-white/38 px-3 py-1.5 text-xs font-semibold transition duration-200 active:translate-y-[1px]"
                        onClick={() => onSelect(evaluation.sector!.id)}
                        type="button"
                      >
                        Waehlen
                      </button>
                    ) : null}
                    <button
                      className="inline-flex min-h-9 items-center justify-center border border-[var(--negative)]/20 bg-[var(--negative-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--negative)] transition duration-200 active:translate-y-[1px]"
                      onClick={() => onRemove(evaluation.alert.id)}
                      type="button"
                    >
                      Entfernen
                    </button>
                  </div>
                </div>
              </div>
            )) : (
              <div className="border border-dashed border-[var(--line)] bg-white p-6">
                <p className="text-sm font-semibold">Noch keine Alerts</p>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
                  Beispiel: Real Estate, Rotation Score groesser 70 oder Outflow Risk kleiner 40.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </section>
  );
}

function CompareSelect({
  label,
  onChange,
  results,
  value
}: {
  label: string;
  onChange: (value: string) => void;
  results: SectorResult[];
  value: string;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-semibold">
      <span className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">{label}</span>
      <select
        className="min-h-11 min-w-0 border border-[var(--line)] bg-white px-3 py-2 outline-none transition duration-200 focus:border-[var(--ink)]"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {results.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name} · {item.group}
          </option>
        ))}
      </select>
    </label>
  );
}

function CompareHeroCard({ item, title }: { item: SectorResult; title: string }) {
  const profile = createRotationCandidateProfile(item);
  const tone: SignalTone = isOverextendedForNextRotation(item) ? "warning" : profile.score >= 62 ? "positive" : item.outflowRisk >= 58 ? "negative" : "neutral";

  return (
    <div className={`border p-4 ${toneClasses[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.18em]">{title}</p>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-2xl font-semibold tracking-tight">{item.name}</h2>
          <p className="mt-1 truncate text-sm opacity-80">{item.group}</p>
        </div>
        <span className="number-font shrink-0 border border-current/18 bg-white/36 px-3 py-2 text-lg font-semibold">{profile.score}</span>
      </div>
      <p className="mt-3 text-sm leading-6">{createSectorProfileThesis(item, [])}</p>
      <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        <SmallHeatFact label="1M" value={formatPercent(item.return1m)} tone={item.return1m >= 0 ? "positive" : "negative"} />
        <SmallHeatFact label="3M" value={formatPercent(item.return3m)} tone={item.return3m >= 0 ? "positive" : "negative"} />
        <SmallHeatFact label="Rotation" value={`${item.rotationScore}`} tone={item.rotationScore >= 60 ? "positive" : "neutral"} />
        <SmallHeatFact label="Risiko" value={`${item.outflowRisk}`} tone={item.outflowRisk >= 58 ? "warning" : "neutral"} />
      </div>
    </div>
  );
}

function SimpleCompareRead({ left, right }: { left: SectorResult; right: SectorResult }) {
  const leftScore = beginnerCompareScore(left);
  const rightScore = beginnerCompareScore(right);
  const winner = leftScore >= rightScore ? left : right;
  const loser = leftScore >= rightScore ? right : left;

  return (
    <section className="border-y border-[var(--line)] bg-white/72 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Kurzfazit</p>
      <h2 className="mt-1 text-lg font-semibold tracking-tight">{winner.name} wirkt aktuell sauberer als {loser.name}</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ink-muted)]">
        Das Fazit gewichtet Rotation, Geld-Druck, Staerke zum Markt und Risiko. Schau danach in die Matrix, um zu sehen, welcher Punkt den Unterschied macht.
      </p>
    </section>
  );
}

function CompareMetricRow({
  metric
}: {
  metric: {
    label: string;
    left: number;
    right: number;
    format: (value: number) => string;
    higherIsBetter: boolean;
  };
}) {
  const leftWins = metric.higherIsBetter ? metric.left >= metric.right : metric.left <= metric.right;
  const rightWins = metric.higherIsBetter ? metric.right >= metric.left : metric.right <= metric.left;
  const maxValue = Math.max(Math.abs(metric.left), Math.abs(metric.right), 1);

  return (
    <div className="grid gap-2 border border-[var(--line)] bg-white p-3 md:grid-cols-[160px_1fr_1fr] md:items-center">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">{metric.label}</p>
      <CompareBar value={metric.left} maxValue={maxValue} label={metric.format(metric.left)} tone={leftWins ? "positive" : "neutral"} />
      <CompareBar value={metric.right} maxValue={maxValue} label={metric.format(metric.right)} tone={rightWins ? "positive" : "neutral"} />
    </div>
  );
}

function CompareBar({ label, maxValue, tone, value }: { label: string; maxValue: number; tone: SignalTone; value: number }) {
  return (
    <div className={`border px-3 py-2 ${toneClasses[tone]}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="number-font text-sm font-semibold">{label}</span>
        <span className="h-2 flex-1 bg-white/46">
          <span
            className={`block h-full ${tone === "positive" ? "bg-[var(--positive)]" : "bg-[var(--ink-muted)]"}`}
            style={{ width: `${Math.max(4, Math.min(100, (Math.abs(value) / maxValue) * 100))}%` }}
          />
        </span>
      </div>
    </div>
  );
}

function CompareAssetsPanel({ item }: { item: SectorResult }) {
  const rows = getAssetRows(item).slice(0, 8);

  return (
    <div className="border-y border-[var(--line)] bg-white/72 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Interne Leader</p>
      <h3 className="mt-1 text-lg font-semibold tracking-tight">{item.name}</h3>
      <div className="mt-3 grid gap-2">
        {rows.map((asset) => (
          <div className="grid min-h-11 grid-cols-[1fr_auto_auto] items-center gap-2 border border-[var(--line)] bg-white px-3 py-2" key={asset.symbol}>
            <span className="min-w-0">
              <span className="number-font block truncate text-sm font-semibold">{asset.symbol}</span>
              <span className="mt-1 block truncate text-xs text-[var(--ink-muted)]">{asset.role}</span>
            </span>
            <span className={`number-font border px-2 py-1 text-xs font-semibold ${toneClasses[asset.return1m >= 0 ? "positive" : "negative"]}`}>
              {formatPercent(asset.return1m)}
            </span>
            <span className="number-font text-sm font-semibold">{Math.round(assetCandidateScore(asset))}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function IndexFinderPage({ results }: { results: SectorResult[] }) {
  const [selectedIndexId, setSelectedIndexId] = useState(indexDefinitions[0]?.id ?? "qqq");
  const [period, setPeriod] = useState<IndexPeriod>("1W");
  const [query, setQuery] = useState("");
  const indexSnapshots = useMemo(
    () =>
      indexDefinitions.map((definition) => ({
        ...definition,
        constituents: buildIndexConstituents(definition, results)
      })),
    [results]
  );
  const selectedIndex = indexSnapshots.find((index) => index.id === selectedIndexId) ?? indexSnapshots[0];
  const activeRows = useMemo(() => selectedIndex?.constituents ?? [], [selectedIndex]);
  const filteredRows = useMemo(
    () =>
      activeRows.filter((asset) =>
        `${asset.symbol} ${asset.name} ${asset.sourceNames.join(" ")} ${asset.sourceGroups.join(" ")}`.toLowerCase().includes(query.toLowerCase())
      ),
    [activeRows, query]
  );
  const chartRows = useMemo(
    () => [...activeRows].sort((a, b) => getIndexPerformance(b, period) - getIndexPerformance(a, period)).slice(0, 56),
    [activeRows, period]
  );
  const tableRows = useMemo(
    () => [...filteredRows].sort((a, b) => getIndexPerformance(a, period) - getIndexPerformance(b, period)),
    [filteredRows, period]
  );
  const distribution = useMemo(() => createIndexDistribution(activeRows), [activeRows]);
  const topMover = maxBy(activeRows, (asset) => getIndexPerformance(asset, period));
  const weakestMover = minBy(activeRows, (asset) => getIndexPerformance(asset, period));
  const avgMove = average(activeRows.map((asset) => getIndexPerformance(asset, period)));
  const positiveCount = activeRows.filter((asset) => getIndexPerformance(asset, period) >= 0).length;
  const liveCount = activeRows.filter((asset) => asset.dataQuality === "live").length;
  const partialCount = activeRows.filter((asset) => asset.dataQuality === "partial").length;
  const dispersion = topMover && weakestMover ? getIndexPerformance(topMover, period) - getIndexPerformance(weakestMover, period) : 0;
  const liveCoverageRatio = activeRows.length ? liveCount / activeRows.length : 0;
  const dataBasisValue =
    liveCount > 0 || partialCount > 0 ? `${liveCount + partialCount}/${activeRows.length} live/partial` : "Proxy";

  if (!selectedIndex) {
    return <InlineNotice tone="neutral" title="Noch keine Index-Daten" text="Nach dem ersten Refresh kann der Index Finder die Einzelwerte aufbauen." />;
  }

  return (
    <section className="grid min-w-0 gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="min-w-0 self-start border-y border-[var(--line)] bg-white/72 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Index Finder</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight">Indizes oeffnen</h2>
          </div>
          <Activity className="h-5 w-5 text-[var(--positive)]" aria-hidden="true" />
        </div>

        <div className="mt-4 grid gap-2">
          {indexSnapshots.map((index) => {
            const selected = selectedIndex.id === index.id;
            const indexAvg = average(index.constituents.map((asset) => getIndexPerformance(asset, period)));
            return (
              <button
                className={`grid min-h-16 items-center gap-3 border px-3 py-2 text-left transition duration-200 active:translate-y-[1px] ${
                  selected ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--line)] bg-white hover:border-[var(--ink)]"
                }`}
                key={index.id}
                onClick={() => setSelectedIndexId(index.id)}
                style={{ gridTemplateColumns: "minmax(0, 1fr) auto" }}
                type="button"
              >
                <span className="min-w-0">
                  <span className="number-font block truncate text-sm font-semibold">{index.ticker}</span>
                  <span className={`mt-1 block truncate text-xs ${selected ? "text-white/64" : "text-[var(--ink-muted)]"}`}>{index.name}</span>
                </span>
                <span className="grid gap-1 text-right">
                  <span className={`number-font text-sm font-semibold ${selected ? "text-white" : indexAvg >= 0 ? "text-[var(--positive)]" : "text-[var(--negative)]"}`}>
                    {formatPercent(indexAvg)}
                  </span>
                  <span className={`number-font text-[11px] ${selected ? "text-white/58" : "text-[var(--ink-muted)]"}`}>{index.constituents.length} Werte</span>
                </span>
              </button>
            );
          })}
        </div>

        <InlineNotice
          tone="neutral"
          title="Free-Data-Proxy"
          text="Die Seite nutzt repraesentative Einzelwerte aus den vorhandenen Baskets. Das ist nicht die offizielle vollstaendige Index-Holdings-Datei."
        />
      </aside>

      <div className="grid min-w-0 gap-5">
        <section className="min-w-0 border-y border-[var(--line)] bg-[#20252b] p-3 text-white sm:p-4">
          <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-start">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/58">
                <span>{selectedIndex.category}</span>
                <span className="h-1 w-1 rounded-full bg-white/42" />
                <span className="number-font">{selectedIndex.ticker}</span>
              </div>
              <h2 className="mt-2 break-words text-2xl font-semibold tracking-tight">{selectedIndex.name}</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-white/64">{selectedIndex.description}</p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {indexPeriodOptions.map((option) => (
                <button
                  className={`min-h-9 border px-3 py-1.5 text-xs font-semibold transition duration-200 active:translate-y-[1px] ${
                    period === option.key ? "border-white bg-white text-[#20252b]" : "border-white/14 bg-white/5 text-white/72 hover:border-white/40"
                  }`}
                  key={option.key}
                  onClick={() => setPeriod(option.key)}
                  title={option.helper}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-2 md:grid-cols-4">
            <IndexHeroStat label="Durchschnitt" value={formatPercent(avgMove)} tone={avgMove >= 0 ? "positive" : "negative"} />
            <IndexHeroStat label="Breite positiv" value={`${positiveCount}/${activeRows.length}`} tone={positiveCount >= activeRows.length / 2 ? "positive" : "warning"} />
            <IndexHeroStat label="Dispersion" value={formatPercent(dispersion)} tone={dispersion >= 18 ? "warning" : "neutral"} />
            <IndexHeroStat label="Datenbasis" value={dataBasisValue} tone={liveCoverageRatio >= 0.72 ? "positive" : liveCount + partialCount > 0 ? "neutral" : "warning"} />
          </div>

          <IndexPerformanceBars rows={chartRows} period={period} />
        </section>

        <section className="grid min-w-0 gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
          <IndexDistributionPanel distribution={distribution} />
          <IndexConstituentTable query={query} rows={tableRows} onQueryChange={setQuery} period={period} />
        </section>

        <IndexInsightPanel avgMove={avgMove} period={period} topMover={topMover} weakestMover={weakestMover} />
      </div>
    </section>
  );
}

function IndexHeroStat({ label, value, tone }: { label: string; value: string; tone: SignalTone }) {
  return (
    <div className={`border px-3 py-2 ${toneClasses[tone]}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.13em]">{label}</p>
      <p className="number-font mt-1 break-words text-base font-semibold sm:text-lg">{value}</p>
    </div>
  );
}

function IndexPerformanceBars({ rows, period }: { rows: IndexConstituent[]; period: IndexPeriod }) {
  if (!rows.length) {
    return (
      <div className="mt-4 border border-dashed border-white/18 bg-white/5 p-6 text-sm leading-6 text-white/64">
        Noch keine Einzelwerte fuer diesen Index-Proxy. Druecke Daten aktualisieren oder waehle einen anderen Index.
      </div>
    );
  }

  const values = rows.map((asset) => getIndexPerformance(asset, period));
  const maxAbs = Math.max(2, ...values.map((value) => Math.abs(value)));

  return (
    <div className="mt-4 min-w-0 overflow-hidden border border-white/10 bg-[#151a20]">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/54">
        <span>Over-/Underperformer</span>
        <span className="number-font">Skala +/-{formatPercent(maxAbs).replace("+", "")}</span>
      </div>
      <div className="overflow-x-auto">
        <div className="relative h-[330px] min-w-[940px] px-4 pb-16 pt-7">
          <div className="absolute left-4 right-4 top-1/2 border-t border-white/22" />
          <div className="absolute left-4 right-4 top-7 bottom-16 grid grid-rows-4">
            <span className="border-t border-dashed border-white/6" />
            <span className="border-t border-dashed border-white/6" />
            <span className="border-t border-dashed border-white/6" />
            <span className="border-t border-dashed border-white/6" />
          </div>

          <div className="relative flex h-full items-stretch gap-2">
            {rows.map((asset) => {
              const value = getIndexPerformance(asset, period);
              const height = `${Math.max(2, (Math.abs(value) / maxAbs) * 100)}%`;
              return (
                <div className="relative grid h-full w-7 shrink-0 grid-rows-[1fr_1fr]" key={asset.symbol} title={`${asset.symbol} ${formatPercent(value)}`}>
                  <div className="flex items-end justify-center pb-px">
                    {value >= 0 ? <span className="block w-full max-w-6 bg-[#15d98a]" style={{ height }} /> : null}
                  </div>
                  <div className="flex items-start justify-center pt-px">
                    {value < 0 ? <span className="block w-full max-w-6 bg-[#ff636b]" style={{ height }} /> : null}
                  </div>
                  <span className="number-font absolute -bottom-12 left-1/2 w-16 -translate-x-1/2 rotate-[-58deg] truncate text-[10px] text-white/58">
                    {asset.symbol}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function IndexDistributionPanel({ distribution }: { distribution: { label: string; count: number; percent: number }[] }) {
  return (
    <div className="min-w-0 border-y border-[var(--line)] bg-white/72 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Verteilung</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight">Cluster im Index</h2>
        </div>
        <span className="number-font border border-[var(--line)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--ink-muted)]">%</span>
      </div>

      <div className="mt-4 grid gap-3">
        {distribution.map((item) => (
          <div className="grid gap-1.5" key={item.label}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="truncate font-semibold text-[var(--ink-muted)]">{item.label}</span>
              <span className="number-font font-semibold">{item.percent.toFixed(1)}%</span>
            </div>
            <div className="h-2 bg-[var(--neutral-soft)]">
              <div className="h-full bg-[#2aa8f2]" style={{ width: `${Math.max(3, item.percent)}%` }} />
            </div>
            <p className="number-font text-xs text-[var(--ink-muted)]">{item.count} Werte</p>
          </div>
        ))}
        {!distribution.length ? <p className="text-sm leading-6 text-[var(--ink-muted)]">Keine Verteilung verfuegbar.</p> : null}
      </div>
    </div>
  );
}

function IndexConstituentTable({
  query,
  rows,
  onQueryChange,
  period
}: {
  query: string;
  rows: IndexConstituent[];
  onQueryChange: (query: string) => void;
  period: IndexPeriod;
}) {
  return (
    <div className="min-w-0 border-y border-[var(--line)] bg-white/72 p-3 sm:p-4">
      <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Aktien</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight">Schwaechste zuerst</h2>
        </div>
        <label className="flex min-h-10 min-w-0 items-center gap-2 border border-[var(--line)] bg-white px-3 text-sm lg:w-72">
          <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
          <span className="sr-only">Index-Aktie suchen</span>
          <input
            className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-[var(--ink-muted)]"
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Ticker oder Cluster suchen"
            value={query}
          />
        </label>
      </div>

      {rows.length ? (
        <>
          <div className="mt-4 hidden overflow-x-auto lg:block">
            <div className="min-w-[690px]">
              <div className="grid grid-cols-[190px_80px_82px_84px_118px_58px] gap-1 border-b border-[var(--line)] pb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-muted)]">
                <span>Unternehmen</span>
                <span className="text-right">Live</span>
                <span className="text-right">Delta</span>
                <span className="text-right">Delta %</span>
                <span>Trend</span>
                <span className="text-right">Chart</span>
              </div>
              <div className="mt-2 grid gap-1">
                {rows.map((asset, index) => {
                  const move = getIndexPerformance(asset, period);
                  const price = getLatestAssetPrice(asset);
                  const delta = price === null ? null : estimatePriceDelta(price, move);
                  const tradingViewTarget = getIndexTradingViewTarget(asset);
                  return (
                    <div
                      className="cascade-in grid min-h-16 grid-cols-[190px_80px_82px_84px_118px_58px] items-center gap-1"
                      key={asset.symbol}
                      style={{ "--index": index } as React.CSSProperties}
                    >
                      <div className="flex min-w-0 flex-col justify-center border border-[var(--line)] bg-white px-3 py-2">
                        <span className="number-font truncate text-sm font-semibold">{asset.symbol}</span>
                        <span className="mt-1 truncate text-xs text-[var(--ink-muted)]">{asset.sourceGroups[0] ?? asset.sourceNames[0]}</span>
                      </div>
                      <IndexTableCell value={formatPrice(price)} />
                      <IndexTableCell value={formatSignedNumber(delta)} tone={move >= 0 ? "positive" : "negative"} />
                      <IndexTableCell value={formatPercent(move)} tone={move >= 0 ? "positive" : "negative"} />
                      <span className="flex h-full items-center border border-[var(--line)] bg-white px-3">
                        <TinySparkline values={asset.sparkline} tone={move >= 0 ? "positive" : "negative"} />
                      </span>
                      <a
                        className="inline-flex h-full items-center justify-end gap-1 border border-[var(--line)] bg-white px-2 text-xs font-semibold text-[var(--ink)] transition duration-200 hover:border-[var(--ink)] active:translate-y-[1px]"
                        href={tradingViewTarget.chartUrl}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        TV
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-3 grid gap-2 lg:hidden">
            {rows.map((asset, index) => {
              const move = getIndexPerformance(asset, period);
              const price = getLatestAssetPrice(asset);
              const tradingViewTarget = getIndexTradingViewTarget(asset);
              return (
                <div
                  className="cascade-in border border-[var(--line)] bg-white p-3"
                  key={asset.symbol}
                  style={{ "--index": index } as React.CSSProperties}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="number-font truncate text-sm font-semibold">{asset.symbol}</p>
                      <p className="mt-1 truncate text-xs text-[var(--ink-muted)]">{asset.sourceGroups[0] ?? asset.sourceNames[0]}</p>
                    </div>
                    <span className={`number-font border px-2 py-1 text-xs font-semibold ${toneClasses[move >= 0 ? "positive" : "negative"]}`}>{formatPercent(move)}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <MiniMetric label="Live" value={formatPrice(price)} tone="neutral" />
                    <MiniMetric label="Delta" value={formatSignedNumber(price === null ? null : estimatePriceDelta(price, move))} tone={move >= 0 ? "positive" : "negative"} />
                  </div>
                  <div className="mt-3 border-t border-[var(--line)] pt-3">
                    <TinySparkline values={asset.sparkline} tone={move >= 0 ? "positive" : "negative"} />
                  </div>
                  <a
                    className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-3 py-2 text-sm font-semibold text-white transition duration-200 active:translate-y-[1px]"
                    href={tradingViewTarget.chartUrl}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    TradingView oeffnen
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="mt-4 border border-dashed border-[var(--line)] bg-white p-6">
          <p className="text-sm font-semibold">Keine Aktien im Filter</p>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">Suche loeschen oder links einen anderen Index oeffnen.</p>
        </div>
      )}
    </div>
  );
}

function IndexTableCell({ value, tone = "neutral" }: { value: string; tone?: SignalTone }) {
  return <span className={`number-font flex h-full items-center justify-end border px-2 text-sm font-semibold ${toneClasses[tone]}`}>{value}</span>;
}

function IndexInsightPanel({
  avgMove,
  period,
  topMover,
  weakestMover
}: {
  avgMove: number;
  period: IndexPeriod;
  topMover?: IndexConstituent;
  weakestMover?: IndexConstituent;
}) {
  const topMove = topMover ? getIndexPerformance(topMover, period) : 0;
  const weakMove = weakestMover ? getIndexPerformance(weakestMover, period) : 0;
  const tone: SignalTone = avgMove >= 2 ? "positive" : avgMove <= -2 ? "negative" : "neutral";
  const read =
    avgMove >= 2
      ? "Index-Breite ist positiv. Fuer neue Ideen eher nach moderaten Pullbacks bei starken Namen suchen, nicht dem extremsten Balken hinterherlaufen."
      : avgMove <= -2
        ? "Index-Breite ist schwach. Dips sind nur interessant, wenn Underperformer relative Staerke zurueckgewinnen und nicht weiter in Outflow Risk rutschen."
        : "Index-Breite ist gemischt. Die spannendsten Setups liegen meist in Namen, die vom roten Bereich in Richtung Null drehen.";

  return (
    <section className="border-y border-[var(--line)] bg-white/72 p-4">
      <div className="grid gap-4 lg:grid-cols-[0.72fr_1.28fr]">
        <div className={`border p-4 ${toneClasses[tone]}`}>
          <p className="text-xs font-semibold uppercase tracking-[0.18em]">Index Read</p>
          <p className="mt-3 text-sm leading-6">{read}</p>
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          <div className="border border-[var(--line)] bg-white p-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">Overperformer</p>
            <p className="number-font mt-2 text-xl font-semibold">{topMover?.symbol ?? "-"}</p>
            <p className="mt-1 text-sm text-[var(--positive)]">{topMover ? formatPercent(topMove) : "keine Daten"}</p>
          </div>
          <div className="border border-[var(--line)] bg-white p-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">Underperformer</p>
            <p className="number-font mt-2 text-xl font-semibold">{weakestMover?.symbol ?? "-"}</p>
            <p className="mt-1 text-sm text-[var(--negative)]">{weakestMover ? formatPercent(weakMove) : "keine Daten"}</p>
          </div>
        </div>
      </div>
      <InlineNotice
        tone="warning"
        title="Research-Hinweis"
        text="Der Dip Finder zeigt relative Bewegung und Streuung im Index-Proxy. Er ist ein Analysewerkzeug und keine Anlageberatung."
      />
    </section>
  );
}

function DrilldownStat({
  label,
  value,
  helper,
  tone
}: {
  label: string;
  value: string;
  helper: string;
  tone: SignalTone;
}) {
  return (
    <div className={`min-h-24 border p-3 ${toneClasses[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.13em]">{label}</p>
      <p className="number-font mt-2 truncate text-xl font-semibold">{value}</p>
      <p className="mt-1 text-xs leading-5 opacity-80">{helper}</p>
    </div>
  );
}

function SimpleAssetFocusGrid({
  assets,
  onSelect,
  selectedAsset
}: {
  assets: AssetBreakdown[];
  onSelect: (symbol: string) => void;
  selectedAsset?: AssetBreakdown;
}) {
  return (
    <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
      {assets.map((asset, index) => (
        <button
          className={`cascade-in border p-3 text-left transition duration-200 hover:border-[var(--ink)] active:translate-y-[1px] ${
            selectedAsset?.symbol === asset.symbol ? "border-[var(--ink)] bg-white" : "border-[var(--line)] bg-white/76"
          }`}
          key={asset.symbol}
          onClick={() => onSelect(asset.symbol)}
          style={{ "--index": index } as React.CSSProperties}
          type="button"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="number-font truncate text-base font-semibold">{asset.symbol}</p>
              <p className="mt-1 truncate text-xs text-[var(--ink-muted)]">{asset.name}</p>
            </div>
            <span className="number-font shrink-0 text-sm font-semibold">{Math.round(assetCandidateScore(asset))}</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            <SmallHeatFact label="1M" value={formatPercent(asset.return1m)} tone={asset.return1m >= 0 ? "positive" : "negative"} />
            <SmallHeatFact label="3M" value={formatPercent(asset.return3m)} tone={asset.return3m >= 0 ? "positive" : "negative"} />
            <SmallHeatFact label="Risiko" value={`${asset.outflowRisk}`} tone={asset.outflowRisk >= 58 ? "warning" : "neutral"} />
          </div>
        </button>
      ))}
    </div>
  );
}

function StickyAssetRecommendationPanel({
  basket,
  onSelectAsset,
  recommendation
}: {
  basket: SectorResult;
  onSelectAsset: (symbol: string) => void;
  recommendation: AssetRecommendation;
}) {
  if (!recommendation.primary) {
    return (
      <section className="border-y border-[var(--line)] bg-white p-4">
        <InlineNotice tone="neutral" title="Noch kein Kandidat" text="Fuer diesen Basket fehlen genuegend Einzelwerte." />
      </section>
    );
  }

  const asset = recommendation.primary;

  return (
    <section className={`border p-4 ${toneClasses[recommendation.tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.18em]">Beste Watchlist-Idee</p>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="number-font truncate text-2xl font-semibold tracking-tight">{asset.symbol}</h2>
          <p className="mt-1 truncate text-sm opacity-80">{asset.name}</p>
        </div>
        <span className="number-font shrink-0 border border-current/18 bg-white/42 px-3 py-2 text-lg font-semibold">{recommendation.score}</span>
      </div>
      <p className="mt-3 text-sm font-semibold leading-6">{recommendation.stance}</p>
      <div className="mt-3 grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-3">
        <SmallHeatFact label="1M" value={formatPercent(asset.return1m)} tone={asset.return1m >= 0 ? "positive" : "negative"} />
        <SmallHeatFact label="3M" value={formatPercent(asset.return3m)} tone={asset.return3m >= 30 ? "warning" : "neutral"} />
        <SmallHeatFact label="Risk" value={`${asset.outflowRisk}`} tone={asset.outflowRisk >= 58 ? "warning" : "neutral"} />
      </div>
      <button
        className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-3 py-2 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#303842] active:translate-y-[1px]"
        onClick={() => onSelectAsset(asset.symbol)}
        type="button"
      >
        In {basket.name} markieren
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </section>
  );
}

function AssetDetailPanel({ asset, basket }: { asset?: AssetBreakdown; basket: SectorResult }) {
  if (!asset) {
    return (
      <aside className="self-start border-y border-[var(--line)] bg-white p-4">
        <InlineNotice tone="neutral" title="Kein Asset gewaehlt" text="Waehle links einen Basket und in der Tabelle einen Einzelwert." />
      </aside>
    );
  }

  const thesis = createAssetRead(asset, basket);
  const tradingViewTarget = getTradingViewTarget(asset, basket);

  return (
    <aside className="self-start border-y border-[var(--line)] bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Asset Lens</p>
          <h2 className="number-font mt-1 truncate text-xl font-semibold tracking-tight">{asset.symbol}</h2>
          <p className="mt-1 truncate text-sm text-[var(--ink-muted)]">{asset.name}</p>
        </div>
        <span className="border border-[var(--line)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-muted)]">{asset.role}</span>
      </div>

      <Sparkline values={asset.sparkline} tone={asset.outflowRisk > 60 ? "negative" : "positive"} />

      <div className="mt-4 grid grid-cols-2 gap-2">
        <LargeScore label="Flow" value={asset.flowProxyScore} tone={asset.flowProxyScore >= basket.flowProxyScore ? "positive" : "neutral"} />
        <LargeScore label="Rotation" value={asset.rotationScore} tone={asset.rotationScore >= basket.rotationScore ? "positive" : "neutral"} />
        <LargeScore label="Momentum" value={asset.momentumScore} tone={asset.momentumScore >= 60 ? "positive" : "neutral"} />
        <LargeScore label="Risk" value={asset.outflowRisk} tone={asset.outflowRisk >= 58 ? "warning" : "neutral"} />
      </div>

      <div className="mt-4 border-t border-[var(--line)] pt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Performance</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <FactLight label="1W" value={formatPercent(asset.return1w)} />
          <FactLight label="1M" value={formatPercent(asset.return1m)} />
          <FactLight label="3M" value={formatPercent(asset.return3m)} />
          <FactLight label="6M" value={formatPercent(asset.return6m)} />
        </div>
      </div>

      <div className="mt-4 border-t border-[var(--line)] pt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Read</p>
        <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">{thesis}</p>
      </div>

      <div className="mt-4 border-t border-[var(--line)] pt-4">
        <a
          className="inline-flex min-h-10 w-full items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-3 py-2 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#303842] active:translate-y-[1px]"
          href={tradingViewTarget.chartUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          Chart auf TradingView oeffnen
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
        <p className="number-font mt-2 truncate text-xs text-[var(--ink-muted)]">{tradingViewTarget.symbol}</p>
      </div>

      <InlineNotice
        tone="warning"
        title="Drilldown-Hinweis"
        text="Ein starker Einzelwert erklaert den Basket nicht allein. Pruefe Breite, Liquiditaet und Event-Risiko separat."
      />
    </aside>
  );
}

function AssetRecommendationPanel({ recommendation }: { recommendation: AssetRecommendation }) {
  if (!recommendation.primary) {
    return (
      <div className="mt-4 border-y border-[var(--line)] bg-white p-4">
        <InlineNotice
          tone="neutral"
          title="Noch kein Research-Kandidat"
          text="In diesem Basket fehlen genuegend Einzelwerte, um eine robuste Kandidatenliste zu berechnen."
        />
      </div>
    );
  }

  return (
    <section className="mt-4 border-y border-[var(--line)] bg-white p-4">
      <div className="grid gap-4 xl:grid-cols-[0.82fr_1.18fr]">
        <div className="border border-[var(--line)] bg-[var(--surface-muted)] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Smart Research Candidate</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="number-font text-3xl font-semibold tracking-tight">{recommendation.primary.symbol}</h3>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">{recommendation.primary.name}</p>
            </div>
            <span className={`number-font border px-3 py-2 text-lg font-semibold ${toneClasses[recommendation.tone]}`}>
              {recommendation.score}
            </span>
          </div>
          <p className="mt-4 text-sm font-semibold text-[var(--ink)]">{recommendation.stance}</p>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">{recommendation.risk}</p>
        </div>

        <div className="grid gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Warum dieser Kandidat</p>
            <div className="mt-3 grid gap-2 md:grid-cols-3">
              {recommendation.reasons.map((reason) => (
                <div className="border border-[var(--line)] bg-white px-3 py-2 text-sm leading-6 text-[var(--ink-muted)]" key={reason}>
                  {reason}
                </div>
              ))}
            </div>
          </div>

          {recommendation.alternatives.length ? (
            <div className="border-t border-[var(--line)] pt-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Alternativen im Basket</p>
              <div className="mt-3 grid gap-2 md:grid-cols-3">
                {recommendation.alternatives.map((asset) => (
                  <div className="border border-[var(--line)] bg-white p-3" key={asset.symbol}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="number-font truncate text-sm font-semibold">{asset.symbol}</p>
                      <span className="number-font text-xs text-[var(--ink-muted)]">{Math.round(assetCandidateScore(asset))}</span>
                    </div>
                    <div className="mt-3 grid gap-1.5">
                      <AlternativeMetric label="1M" value={formatPercent(asset.return1m)} tone={asset.return1m >= 0 ? "positive" : "negative"} />
                      <AlternativeMetric label="3M" value={formatPercent(asset.return3m)} tone={asset.return3m >= 0 ? "positive" : "negative"} />
                      <AlternativeMetric label="Risk" value={`${asset.outflowRisk}`} tone={asset.outflowRisk >= 58 ? "warning" : "neutral"} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <InlineNotice
        tone="warning"
        title="Kein Kaufbefehl"
        text="Diese Auswahl ist eine regelbasierte Research-Priorisierung aus Flow Proxy, Momentum, Rotation, relativer Staerke und Risiko. Positionierung, Zeithorizont und Stop-Logik musst du separat definieren."
      />
    </section>
  );
}

function TradingViewChartPanel({ asset, basket }: { asset?: AssetBreakdown; basket: SectorResult }) {
  if (!asset) {
    return null;
  }

  const target = getTradingViewTarget(asset, basket);

  return (
    <section className="mt-4 border-y border-[var(--line)] bg-white p-4">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">TradingView Chart</p>
          <h3 className="number-font mt-1 truncate text-xl font-semibold tracking-tight">{target.symbol}</h3>
        </div>
        <a
          className="inline-flex min-h-10 items-center justify-center gap-2 border border-[var(--line)] bg-white px-3 py-2 text-sm font-semibold text-[var(--ink)] transition duration-200 hover:border-[var(--ink)] active:translate-y-[1px]"
          href={target.chartUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          Vollbild oeffnen
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      <div className="h-[420px] min-h-[360px] overflow-hidden border border-[var(--line)] bg-[var(--surface-muted)] sm:h-[520px]">
        <TradingViewAdvancedChart target={target} />
      </div>

      <p className="mt-3 text-xs leading-5 text-[var(--ink-muted)]">
        Externes TradingView-Widget. Falls TradingView ein Symbol anders routet, kannst du es im Widget oder ueber den Link direkt wechseln.
      </p>
    </section>
  );
}

function TradingViewAdvancedChart({ target }: { target: TradingViewTarget }) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    container.innerHTML = "";

    const widget = document.createElement("div");
    widget.className = "tradingview-widget-container__widget";
    widget.style.height = "calc(100% - 32px)";
    widget.style.width = "100%";

    const copyright = document.createElement("div");
    copyright.className = "tradingview-widget-copyright";
    copyright.style.height = "32px";
    copyright.style.display = "flex";
    copyright.style.alignItems = "center";
    copyright.style.gap = "4px";
    copyright.style.padding = "0 10px";
    copyright.style.fontSize = "11px";
    copyright.style.color = "var(--ink-muted)";

    const link = document.createElement("a");
    link.href = target.symbolPageUrl;
    link.rel = "noopener nofollow";
    link.target = "_blank";
    link.textContent = target.label;
    link.style.color = "var(--positive)";
    link.style.fontWeight = "700";

    const suffix = document.createElement("span");
    suffix.textContent = "by TradingView";

    copyright.append(link, suffix);
    container.append(widget, copyright);

    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: target.symbol,
      interval: "D",
      timezone: "exchange",
      theme: "light",
      style: "1",
      locale: "en",
      backgroundColor: "rgba(255, 255, 255, 1)",
      withdateranges: true,
      hide_side_toolbar: false,
      allow_symbol_change: true,
      save_image: false,
      show_popup_button: true,
      popup_width: "1000",
      popup_height: "650",
      support_host: "https://www.tradingview.com"
    });

    container.appendChild(script);

    return () => {
      container.innerHTML = "";
    };
  }, [target.chartUrl, target.label, target.symbol, target.symbolPageUrl]);

  return <div className="tradingview-widget-container h-full w-full" ref={containerRef} />;
}

function AssetPercentCell({ value }: { value: number }) {
  const tone = value >= 0 ? "positive" : "negative";
  return (
    <span className={`number-font flex h-full items-center justify-end border px-2 text-sm font-semibold ${toneClasses[tone]}`}>
      {formatPercent(value)}
    </span>
  );
}

function AssetScoreCell({ value, inverse = false }: { value: number; inverse?: boolean }) {
  const toneValue = inverse ? 100 - value : value;
  const tone: SignalTone = toneValue >= 60 ? "positive" : toneValue <= 42 ? "negative" : "neutral";

  return (
    <span className={`flex h-full items-center gap-2 border px-2 ${toneClasses[tone]}`}>
      <span className="h-1.5 flex-1 bg-white/50">
        <span
          className={`block h-full ${toneValue >= 60 ? "bg-[var(--positive)]" : toneValue <= 42 ? "bg-[var(--negative)]" : "bg-[var(--warning)]"}`}
          style={{ width: `${Math.max(4, Math.min(100, value))}%` }}
        />
      </span>
      <span className="number-font w-8 text-right text-sm font-semibold">{value}</span>
    </span>
  );
}

function MiniMetric({ label, value, tone }: { label: string; value: string; tone: SignalTone }) {
  return (
    <span className={`border px-2.5 py-2 ${toneClasses[tone]}`}>
      <span className="block text-xs font-semibold uppercase tracking-[0.12em]">{label}</span>
      <span className="number-font mt-1 block text-sm font-semibold">{value}</span>
    </span>
  );
}

function AlternativeMetric({ label, value, tone }: { label: string; value: string; tone: SignalTone }) {
  return (
    <div className={`grid min-h-9 grid-cols-[3rem_minmax(0,1fr)] items-center gap-2 border px-2 py-1.5 ${toneClasses[tone]}`}>
      <span className="text-[10px] font-semibold uppercase tracking-[0.08em]">{label}</span>
      <span className="number-font min-w-0 whitespace-nowrap text-right text-sm font-semibold">{value}</span>
    </div>
  );
}

function FactLight({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-[var(--line)] bg-[var(--surface-muted)] p-2">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">{label}</p>
      <p className="number-font mt-1 font-semibold">{value}</p>
    </div>
  );
}

function MobileHeatmapValue({
  label,
  mode,
  value
}: {
  label: string;
  mode: "positive" | "risk";
  value: number;
}) {
  return (
    <span className="flex min-h-12 min-w-0 flex-col justify-center border px-2 py-1.5" style={heatCellStyle(value, mode)}>
      <span className="truncate text-[11px] font-semibold uppercase tracking-[0.12em]">{label}</span>
      <span className="number-font mt-1 text-sm font-semibold">{value}</span>
    </span>
  );
}

function HeatmapValueCell({
  label,
  mode,
  value
}: {
  label: string;
  mode: "positive" | "risk";
  value: number;
}) {
  return (
    <span
      aria-label={`${label}: ${value}/100`}
      className="number-font flex items-center justify-center border px-2 text-sm font-semibold"
      style={heatCellStyle(value, mode)}
    >
      {value}
    </span>
  );
}

function OwnerDataQualityDashboard({
  dataTrust,
  notes,
  results
}: {
  dataTrust: DashboardResponse["dataTrust"];
  notes: string[];
  results: SectorResult[];
}) {
  const ownerView = createOwnerDataQualityView(results, dataTrust, notes);

  return (
    <section className="border-y border-[var(--line)] bg-[#20252b] p-4 text-white">
      <div className="grid gap-5 xl:grid-cols-[0.82fr_1.18fr] xl:items-start">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/54">Owner Datenqualitaet</p>
          <h2 className="mt-2 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
            Wie realistisch sind die Signale gerade?
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/68">{ownerView.readout}</p>

          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <OwnerQualityStat label="Realismus" value={`${ownerView.realismScore}/100`} tone={ownerView.tone} />
            <OwnerQualityStat label="Coverage" value={`${dataTrust.coveragePct}%`} tone={dataTrustTone(dataTrust.score)} />
            <OwnerQualityStat label="Live Baskets" value={`${dataTrust.live}/${ownerView.total}`} tone={dataTrust.live ? "positive" : "neutral"} />
            <OwnerQualityStat label="Problemzonen" value={`${ownerView.problemCount}`} tone={ownerView.problemCount ? "warning" : "positive"} />
          </div>

          <div className="mt-4 border border-white/12 bg-white/8 p-3">
            <div className="flex items-center justify-between gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-white/58">
              <span>{ownerView.label}</span>
              <span className="number-font text-white">{dataTrust.live} live · {dataTrust.partial} partial · {dataTrust.fallback} fallback</span>
            </div>
            <div className="mt-3 grid h-3 grid-cols-[var(--live)_var(--partial)_var(--fallback)] overflow-hidden bg-white/10" style={ownerView.mixStyle}>
              <span className="bg-[var(--positive)]" />
              <span className="bg-[var(--warning)]" />
              <span className="bg-[var(--negative)]" />
            </div>
          </div>
        </div>

        <div className="grid gap-3">
          <div className="grid gap-2 md:grid-cols-3">
            {ownerView.actions.map((action) => (
              <div className={`min-h-36 border p-3 ${toneClassesDark[action.tone]}`} key={action.title}>
                <p className="text-[11px] font-semibold uppercase tracking-normal opacity-70">{action.priority}</p>
                <h3 className="mt-2 text-base font-semibold tracking-tight">{action.title}</h3>
                <p className="mt-2 text-sm leading-6 opacity-80">{action.text}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
            <div className="border border-white/12 bg-white/8 p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/54">Schwaechste Bereiche</p>
              <div className="mt-3 grid gap-2">
                {ownerView.weakGroups.map((group) => (
                  <div className="grid grid-cols-[1fr_auto] gap-3 border-t border-white/10 pt-2 text-sm" key={group.group}>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{group.group}</span>
                      <span className="mt-1 block h-1.5 bg-white/12">
                        <span className={`block h-full ${group.score >= 74 ? "bg-[var(--positive)]" : group.score >= 52 ? "bg-[var(--warning)]" : "bg-[var(--negative)]"}`} style={{ width: `${Math.max(4, group.score)}%` }} />
                      </span>
                    </span>
                    <span className="number-font self-center text-white/70">{group.score}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-white/12 bg-white/8 p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/54">{ownerView.fragileTitle}</p>
              <div className="mt-3 grid gap-2">
                {ownerView.fragileBaskets.map((item) => (
                  <div className="grid grid-cols-[1fr_auto] gap-3 border-t border-white/10 pt-2 text-sm" key={item.id}>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{item.name}</span>
                      <span className="text-xs text-white/52">{item.group}</span>
                    </span>
                    <span className={`self-center border px-2 py-1 text-xs font-semibold ${toneClassesDark[item.dataQuality === "live" ? "positive" : item.dataQuality === "partial" ? "warning" : "negative"]}`}>
                      {item.dataQuality}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function OwnerQualityStat({ label, tone, value }: { label: string; tone: SignalTone; value: string }) {
  return (
    <div className={`border p-3 ${toneClassesDark[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-normal opacity-70">{label}</p>
      <p className="number-font mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function DataCoveragePanel({ results, dataTrust }: { results: SectorResult[]; dataTrust?: DashboardResponse["dataTrust"] }) {
  const trust = dataTrust ?? createClientDataTrust(results);
  const live = results.filter((result) => result.dataQuality === "live").length;
  const partial = results.filter((result) => result.dataQuality === "partial").length;
  const fallback = results.filter((result) => result.dataQuality === "fallback").length;
  const groups = Array.from(new Set(results.map((result) => result.group))).sort();

  return (
    <div className="border-y border-[var(--line)] bg-white/72 p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Coverage</p>
          <h2 className="text-lg font-semibold tracking-tight">Universum und Provider-Status</h2>
        </div>
        <Activity className="h-5 w-5 text-[var(--positive)]" aria-hidden="true" />
      </div>

      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <LargeScore label="Trust" value={trust.score} tone={dataTrustTone(trust.score)} />
        <LargeScore label="Cover" value={trust.coveragePct} tone={dataTrustTone(trust.score)} />
        <LargeScore label="Live" value={live} tone={live ? "positive" : "neutral"} />
        <LargeScore label="Partial" value={partial} tone={partial ? "warning" : "neutral"} />
      </div>

      <div className="mt-4 border border-[var(--line)] bg-white p-3">
        <div className="flex items-center justify-between gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
          <span>{trust.label}</span>
          <span className="number-font text-[var(--ink)]">{fallback} fallback</span>
        </div>
        <div className="mt-3 h-2 bg-[var(--neutral-soft)]">
          <div
            className={`h-full ${trust.score >= 78 ? "bg-[var(--positive)]" : trust.score >= 55 ? "bg-[var(--warning)]" : "bg-[var(--negative)]"}`}
            style={{ width: `${Math.max(4, Math.min(100, trust.score))}%` }}
          />
        </div>
      </div>

      <div className="mt-4 border-t border-[var(--line)] pt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Baskets</p>
        <div className="mt-3 grid gap-2">
          {groups.map((group) => {
            const groupResults = results.filter((result) => result.group === group);
            const count = groupResults.length;
            const liveish = groupResults.filter((result) => result.dataQuality === "live" || result.dataQuality === "partial").length;
            const health = roundDisplay((liveish / Math.max(count, 1)) * 100);
            return (
              <div className="grid min-h-12 grid-cols-[1fr_auto] gap-3 border border-[var(--line)] bg-white px-3 py-2 text-sm" key={group}>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{group}</span>
                  <span className="mt-1 block h-1.5 bg-[var(--neutral-soft)]">
                    <span
                      className={`block h-full ${health >= 75 ? "bg-[var(--positive)]" : health >= 45 ? "bg-[var(--warning)]" : "bg-[var(--negative)]"}`}
                      style={{ width: `${Math.max(4, Math.min(100, health))}%` }}
                    />
                  </span>
                </span>
                <span className="number-font self-center text-right text-[var(--ink-muted)]">{count} · {health}%</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RotationPathways({
  pathways,
  onSelect
}: {
  pathways: RotationPathway[];
  onSelect: (id: string) => void;
}) {
  return (
    <div className="border-y border-[var(--line)] bg-white/72 p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Rotation Paths</p>
          <h2 className="text-lg font-semibold tracking-tight">Von Abfluss zu Kandidat</h2>
        </div>
        <Route className="h-5 w-5 text-[var(--positive)]" aria-hidden="true" />
      </div>

      <div className="grid gap-3">
        {pathways.map((pathway, index) => (
          <div className="cascade-in border border-[var(--line)] bg-white p-3" key={`${pathway.from.id}-${pathway.to.id}`} style={{ "--index": index } as React.CSSProperties}>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
              <button className="text-left" onClick={() => onSelect(pathway.from.id)} type="button">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--negative)]">Druck raus</p>
                <p className="mt-1 truncate text-sm font-semibold">{pathway.from.name}</p>
                <p className="number-font mt-1 text-xs text-[var(--ink-muted)]">Risk {pathway.from.outflowRisk}/100</p>
              </button>
              <ArrowDownRight className="hidden h-5 w-5 text-[var(--ink-muted)] sm:block" aria-hidden="true" />
              <button className="text-left" onClick={() => onSelect(pathway.to.id)} type="button">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--positive)]">Kandidat</p>
                <p className="mt-1 truncate text-sm font-semibold">{pathway.to.name}</p>
                <p className="number-font mt-1 text-xs text-[var(--ink-muted)]">Rotation {pathway.to.rotationScore}/100</p>
              </button>
            </div>
            <p className="mt-3 border-t border-[var(--line)] pt-3 text-sm leading-6 text-[var(--ink-muted)]">{pathway.reason}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function DataQualityPanel({ notes, dataTrust, mode }: { notes: string[]; dataTrust?: DashboardResponse["dataTrust"]; mode: ExperienceMode }) {
  const visibleNotes = Array.from(new Set([...(dataTrust?.notes ?? []), ...notes]));
  const primaryNotes = mode === "simple" ? visibleNotes.slice(0, 3) : visibleNotes;
  const hiddenNotes = mode === "simple" ? visibleNotes.slice(3) : [];

  return (
    <div className="border-y border-[var(--line)] bg-white/72 p-4">
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[var(--warning)]" aria-hidden="true" />
          <h2 className="text-lg font-semibold tracking-tight">Datenqualitaet & Hinweis</h2>
        </div>
        {dataTrust ? (
          <span className={`inline-flex items-center justify-center border px-3 py-2 text-sm font-semibold ${toneClasses[dataTrustTone(dataTrust.score)]}`}>
            {mode === "simple" ? "Datenbasis" : "Trust"} {dataTrust.score}/100 · {dataTrust.label}
          </span>
        ) : null}
      </div>
      <div className="grid gap-3">
        {primaryNotes.map((note, index) => (
          <div className="flex gap-3 border-t border-[var(--line)] pt-3 text-sm leading-6 text-[var(--ink-muted)]" key={`${index}-${note}`}>
            <span className="number-font text-xs text-[var(--ink)]">{String(index + 1).padStart(2, "0")}</span>
            <p>{note}</p>
          </div>
        ))}
        {hiddenNotes.length ? (
          <details className="border-t border-[var(--line)] pt-3 text-sm leading-6 text-[var(--ink-muted)]">
            <summary className="cursor-pointer font-semibold text-[var(--ink)]">{hiddenNotes.length} technische Hinweise anzeigen</summary>
            <div className="mt-3 grid gap-3">
              {hiddenNotes.map((note, index) => (
                <div className="flex gap-3" key={`${index}-${note}`}>
                  <span className="number-font text-xs text-[var(--ink)]">{String(index + 4).padStart(2, "0")}</span>
                  <p>{note}</p>
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </div>
    </div>
  );
}

function ResearchChecklist({ item }: { item: SectorResult }) {
  const checklist = createResearchChecklist(item);

  return (
    <div className="mt-4 border-t border-[var(--line)] pt-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">Research Checklist</p>
      <div className="mt-3 grid gap-2">
        {checklist.map((check) => (
          <div className="flex gap-2 text-sm leading-6 text-[var(--ink-muted)]" key={check}>
            <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--positive)]" aria-hidden="true" />
            <p>{check}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function InlineNotice({ tone, title, text }: { tone: SignalTone; title: string; text: string }) {
  return (
    <div className={`flex gap-3 border p-3 ${toneClasses[tone]}`}>
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-1 text-sm leading-6">{text}</p>
      </div>
    </div>
  );
}

function LoadingOverlay() {
  return (
    <div className="fixed inset-x-4 bottom-4 z-40 border border-[var(--line)] bg-white p-3 shadow-[0_18px_60px_-36px_rgba(32,37,43,0.6)] sm:left-auto sm:w-[360px]">
      <div className="flex items-center gap-3">
        <div className="skeleton h-10 w-10 border border-[var(--line)]" />
        <div className="flex-1">
          <div className="skeleton h-3 w-3/5" />
          <div className="skeleton mt-2 h-3 w-4/5" />
        </div>
      </div>
    </div>
  );
}

function StatusPill({ mode = "advanced", status }: { mode?: ExperienceMode; status: SectorResult["status"] }) {
  const tone: SignalTone =
    status === "Inflow Proxy" ? "positive" : status === "Outflow Proxy" ? "negative" : status === "Rotation Watch" ? "warning" : "neutral";

  return (
    <span className={`max-w-24 whitespace-normal border px-2 py-1 text-[11px] font-semibold leading-tight sm:max-w-none sm:whitespace-nowrap sm:text-xs ${toneClasses[tone]}`}>
      {statusLabel(status, mode)}
    </span>
  );
}

function MiniScore({ label, value, inverse = false }: { label: string; value: number; inverse?: boolean }) {
  const tone = inverse ? 100 - value : value;
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
        <span>{label}</span>
        <span className="number-font">{value}</span>
      </div>
      <div className="mt-1 h-1.5 bg-[var(--neutral-soft)]">
        <div
          className={`h-full ${tone >= 60 ? "bg-[var(--positive)]" : tone <= 42 ? "bg-[var(--negative)]" : "bg-[var(--warning)]"}`}
          style={{ width: `${Math.max(4, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

function LargeScore({ label, value, tone }: { label: string; value: number; tone: SignalTone }) {
  return (
    <div className={`border p-3 ${toneClasses[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.13em]">{label}</p>
      <p className="number-font mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function RotationStabilityMetric({ label, value, tone, help }: { label: string; value: string; tone: SignalTone; help?: string }) {
  const accessibleLabel = help ? `${label}: ${value}. ${help}` : undefined;

  return (
    <span aria-label={accessibleLabel} className={`border px-2.5 py-2 ${toneClasses[tone]}`} title={accessibleLabel}>
      <span className="block text-[10px] font-semibold uppercase leading-4 tracking-normal">{label}</span>
      <span className="mt-1 block break-words text-sm font-semibold leading-5">{value}</span>
    </span>
  );
}

function EvidenceChip({ evidence }: { evidence: ScoreEvidence }) {
  return (
    <span className={`inline-flex items-center gap-2 border px-2.5 py-1 text-xs font-semibold ${toneClasses[evidence.tone]}`}>
      <span>{evidence.label}</span>
      <span className="number-font">{evidence.value}</span>
    </span>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-white/10 pt-2">
      <p className="text-xs uppercase tracking-[0.16em] text-white/48">{label}</p>
      <p className="number-font mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

function Sparkline({ values, tone }: { values: number[]; tone: "positive" | "negative" }) {
  if (values.length < 2) {
    return <div className="mt-4 h-8 border-t border-dashed border-[var(--line)]" />;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 0.01);
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 26 - ((value - min) / range) * 24;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  return (
    <svg aria-hidden="true" className="mt-4 h-8 w-full overflow-visible" viewBox="0 0 100 30" preserveAspectRatio="none">
      <polyline
        fill="none"
        points={points}
        stroke={tone === "positive" ? "var(--positive)" : "var(--negative)"}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function TinySparkline({ values, tone }: { values: number[]; tone: "positive" | "negative" }) {
  if (values.length < 2) {
    return <span className="block h-8 w-full border-t border-dashed border-[var(--line)]" />;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 0.01);
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 26 - ((value - min) / range) * 24;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  return (
    <svg aria-hidden="true" className="h-8 w-full overflow-visible" viewBox="0 0 100 30" preserveAspectRatio="none">
      <polyline
        fill="none"
        points={points}
        stroke={tone === "positive" ? "var(--positive)" : "var(--negative)"}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function radarData(item?: SectorResult) {
  if (!item) {
    return [];
  }

  return [
    { label: "Flow", value: item.flowProxyScore },
    { label: "Momentum", value: item.momentumScore },
    { label: "Relative", value: item.relativeStrengthScore },
    { label: "Rotation", value: item.rotationScore },
    { label: "Safety", value: 100 - item.outflowRisk }
  ];
}

function filterResults(results: SectorResult[], filter: UniverseFilter) {
  switch (filter) {
    case "core":
      return results.filter((result) => result.kind === "sector");
    case "tech-ai":
    case "healthcare-cluster":
    case "future":
    case "energy-metals":
    case "consumer":
    case "finance":
    case "defensive":
    case "regions":
      return results.filter((result) => clusterFilterIds[filter].includes(result.id));
    case "crypto":
      return results.filter((result) => result.assetClass === "crypto");
    case "rotation":
      return results.filter((result) => result.rotationScore >= 58 || result.status === "Rotation Watch");
    case "all":
    default:
      return results;
  }
}

function countFilters(results: SectorResult[]): Record<UniverseFilter, number> {
  return {
    all: results.length,
    core: filterResults(results, "core").length,
    "tech-ai": filterResults(results, "tech-ai").length,
    "healthcare-cluster": filterResults(results, "healthcare-cluster").length,
    future: filterResults(results, "future").length,
    "energy-metals": filterResults(results, "energy-metals").length,
    consumer: filterResults(results, "consumer").length,
    finance: filterResults(results, "finance").length,
    defensive: filterResults(results, "defensive").length,
    regions: filterResults(results, "regions").length,
    crypto: filterResults(results, "crypto").length,
    rotation: filterResults(results, "rotation").length
  };
}

function simpleCardLabel(label: string, mode: ExperienceMode) {
  if (mode === "advanced") {
    return label;
  }

  if (label === "Geld sitzt gerade") {
    return "Staerke";
  }

  if (label === "Druck geht raus") {
    return "Schwaeche";
  }

  if (label === "3-6M Rotation") {
    return "Naechste Idee";
  }

  if (label === "Data Trust") {
    return "Datenbasis";
  }

  return label;
}

function statusLabel(status: SectorResult["status"], mode: ExperienceMode) {
  if (mode === "advanced") {
    return status;
  }

  if (status === "Inflow Proxy") {
    return "Staerke";
  }

  if (status === "Outflow Proxy") {
    return "Druck raus";
  }

  if (status === "Rotation Watch") {
    return "Watchlist";
  }

  return "Neutral";
}

function simplifySignalDetail(card: SignalBriefingCard) {
  if (card.label === "Geld sitzt gerade") {
    return "Hier zeigt das Tool aktuell die sichtbarste Staerke.";
  }

  if (card.label === "Druck geht raus") {
    return "Hier ist Vorsicht sinnvoll, weil der Druck eher nach unten zeigt.";
  }

  if (card.label === "3-6M Rotation") {
    return "Das ist die wichtigste Watchlist-Idee, nicht automatisch ein Einstieg.";
  }

  return "Je hoeher der Wert, desto besser ist die Datenbasis fuer diese Ansicht.";
}

function simpleRotationThesis(suggestion: DashboardResponse["rotationSuggestions"][number]) {
  const confidence = suggestion.stability?.confidence ?? 50;

  if (confidence >= 75) {
    return "Gute Watchlist-Idee: Die These wirkt relativ stabil und sollte im Profil weiter geprueft werden.";
  }

  if ((suggestion.stability?.refreshes ?? 1) >= 3) {
    return "Interessant, weil die Idee schon mehrere Daten-Updates sichtbar bleibt. Jetzt Risiko und Einzelwerte pruefen.";
  }

  return "Frische Idee: Beobachten, aber noch nicht zu viel Gewicht geben, bis sie stabiler wird.";
}

function beginnerCompareScore(item: SectorResult) {
  return item.rotationScore * 0.32 + item.flowProxyScore * 0.26 + item.relativeStrengthScore * 0.22 + (100 - item.outflowRisk) * 0.2;
}

function createWatchlistSectorId(sectorId: string) {
  return `sector:${sectorId}`;
}

function createWatchlistAssetId(sectorId: string, symbol: string) {
  return `asset:${sectorId}:${symbol}`;
}

function isSectorWatched(watchlist: WatchlistItem[], sectorId: string) {
  return watchlist.some((item) => item.id === createWatchlistSectorId(sectorId));
}

function isAssetWatched(watchlist: WatchlistItem[], sectorId: string, symbol: string) {
  return watchlist.some((item) => item.id === createWatchlistAssetId(sectorId, symbol));
}

function appendRotationHistorySnapshot(
  current: RotationHistoryMap,
  suggestions: DashboardResponse["rotationSuggestions"],
  updatedAt: string
): RotationHistoryMap {
  if (!suggestions.length) {
    return current;
  }

  let changed = false;
  const next: RotationHistoryMap = { ...current };

  suggestions.forEach((suggestion, index) => {
    const existing = next[suggestion.id] ?? [];
    if (existing[0]?.updatedAt === updatedAt) {
      return;
    }

    next[suggestion.id] = [
      {
        id: suggestion.id,
        name: suggestion.name,
        score: suggestion.score,
        confidence: suggestion.stability?.confidence ?? 50,
        rank: index + 1,
        updatedAt
      },
      ...existing
    ].slice(0, 20);
    changed = true;
  });

  return changed ? next : current;
}

function thesisStabilityScore(points: RotationHistoryPoint[]) {
  if (!points.length) {
    return 0;
  }

  const recent = points.slice(0, 5);
  const avgScore = average(recent.map((point) => point.score));
  const avgConfidence = average(recent.map((point) => point.confidence));
  const rankPenalty = average(recent.map((point) => point.rank)) * 2.2;
  const volatilityPenalty = scoreVolatility(recent.map((point) => point.score)) * 1.4;

  return clampNumber(avgScore * 0.42 + avgConfidence * 0.42 + recent.length * 4 - rankPenalty - volatilityPenalty);
}

function scoreVolatility(values: number[]) {
  if (values.length < 2) {
    return 0;
  }

  const mean = average(values);
  return Math.sqrt(average(values.map((value) => (value - mean) ** 2)));
}

function historyWindowValue(points: RotationHistoryPoint[], windowSize: number) {
  if (points.length < windowSize) {
    return "zu neu";
  }

  return `${Math.round(thesisStabilityScore(points.slice(0, windowSize)))}/100`;
}

function historyWindowHelp(windowSize: number) {
  return `Stabilitaets-Score ueber die letzten ${formatUpdateCount(windowSize)}. Zu neu heisst: Es gibt noch nicht genug gespeicherte Daten-Updates.`;
}

function formatUpdateCount(count: number) {
  const safeCount = Math.max(1, count);
  return safeCount === 1 ? "1 Update" : `${safeCount} Updates`;
}

function historyWindowTone(points: RotationHistoryPoint[], windowSize: number): SignalTone {
  if (points.length < windowSize) {
    return "neutral";
  }

  return dataTrustTone(thesisStabilityScore(points.slice(0, windowSize)));
}

function profileHistoryRead(points: RotationHistoryPoint[]) {
  const latest = points[0];
  const fifth = points[4];

  if (!latest) {
    return "Noch kein Verlauf fuer diese These.";
  }

  if (fifth && latest.score >= fifth.score - 2) {
    return `These haelt sich seit 5 Updates im Radar. Aktueller Score ${latest.score}/100, Rang ${latest.rank}.`;
  }

  if (points.length >= 3) {
    const third = points[2];
    return latest.score >= third.score
      ? `These verbessert sich ueber 3 Updates: ${third.score}/100 auf ${latest.score}/100.`
      : `These kuehlt ueber 3 Updates ab: ${third.score}/100 auf ${latest.score}/100.`;
  }

  return `Erster Verlaufspunkt gespeichert: Score ${latest.score}/100, Confidence ${latest.confidence}/100.`;
}

function createSectorProfileThesis(item: SectorResult, history: RotationHistoryPoint[]) {
  const profile = createRotationCandidateProfile(item);

  if (isOverextendedForNextRotation(item)) {
    return `${item.name} ist aktuell eher ein Leader/Overextended-Profil als eine frische Rotation. 1M/3M/6M sind stark genug, dass Pullback, Base und Breite wichtiger sind als Hinterherlaufen.`;
  }

  if (profile.score >= 62 && profile.stabilityScore >= 55) {
    return `${item.name} hat ein konstruktives 3-6M-Rotationsprofil: Score ${profile.score}/100, kontrolliertes Risiko und brauchbare Stabilitaet. ${history.length >= 3 ? profileHistoryRead(history) : "Mehrere Daten-Updates bestaetigen die These noch staerker."}`;
  }

  if (item.outflowRisk >= 58) {
    return `${item.name} hat noch zu viel Abflussdruck. Spannend wird es erst, wenn Relative Strength und Rotation Score steigen, waehrend Outflow Risk faellt.`;
  }

  return `${item.name} ist ein neutrales bis selektives Profil. Fuer eine starke These braucht es mehr Basket-Breite, besseren Flow Proxy oder mehrere stabile Daten-Updates.`;
}

function createRotationCandidateProfileEvidence(item: SectorResult): ScoreEvidence[] {
  const profile = createRotationCandidateProfile(item);

  return [
    { label: "3-6M Score", value: `${profile.score}/100`, tone: dataTrustTone(profile.score) },
    { label: "Participation", value: `${profile.participationScore}/100`, tone: dataTrustTone(profile.participationScore) },
    { label: "Stabilitaet", value: `${profile.stabilityScore}/100`, tone: dataTrustTone(profile.stabilityScore) }
  ];
}

function compareMetricRows(left: SectorResult, right: SectorResult) {
  return [
    { label: "Geld-Druck", left: left.flowProxyScore, right: right.flowProxyScore, format: (value: number) => `${value}/100`, higherIsBetter: true },
    { label: "Rotation", left: left.rotationScore, right: right.rotationScore, format: (value: number) => `${value}/100`, higherIsBetter: true },
    { label: "Staerke zum Markt", left: left.relativeStrengthScore, right: right.relativeStrengthScore, format: (value: number) => `${value}/100`, higherIsBetter: true },
    { label: "Risiko", left: left.outflowRisk, right: right.outflowRisk, format: (value: number) => `${value}/100`, higherIsBetter: false },
    { label: "1M Performance", left: left.return1m, right: right.return1m, format: formatPercent, higherIsBetter: true },
    { label: "3M Performance", left: left.return3m, right: right.return3m, format: formatPercent, higherIsBetter: true },
    { label: "6M Performance", left: left.return6m, right: right.return6m, format: formatPercent, higherIsBetter: true },
    { label: "Volumen-Trend", left: left.volumeTrend, right: right.volumeTrend, format: formatPercent, higherIsBetter: true }
  ];
}

function resolveWatchlistItem(item: WatchlistItem, results: SectorResult[]) {
  const sector = results.find((result) => result.id === item.sectorId);
  if (!sector) {
    return null;
  }

  if (item.kind === "asset" && item.assetSymbol) {
    const asset = getAssetRows(sector).find((row) => row.symbol === item.assetSymbol);
    if (!asset) {
      return null;
    }

    return {
      item,
      sector,
      label: `${asset.symbol} · ${asset.name}`,
      metrics: asset
    };
  }

  return {
    item,
    sector,
    label: sector.name,
    metrics: sector
  };
}

function evaluateAlerts(alerts: ResearchAlert[], results: SectorResult[]) {
  return alerts.map((alert) => {
    const sector = results.find((result) => result.id === alert.sectorId);
    const value = sector ? getAlertMetricValue(sector, alert.metric) : null;
    const triggered =
      value === null
        ? false
        : alert.comparator === ">"
          ? value > alert.threshold
          : value < alert.threshold;

    return {
      alert,
      sector,
      value,
      triggered
    };
  });
}

function getAlertMetricValue(item: SectorResult, metric: AlertMetric) {
  return item[metric];
}

function formatAlertEvaluation(evaluation: ReturnType<typeof evaluateAlerts>[number]) {
  const label = alertMetricLabel(evaluation.alert.metric);
  const current = evaluation.value === null ? "n/a" : formatAlertMetricValue(evaluation.alert.metric, evaluation.value);
  const threshold = formatAlertMetricValue(evaluation.alert.metric, evaluation.alert.threshold);
  const status = evaluation.triggered && evaluation.alert.enabled ? "trifft" : evaluation.alert.enabled ? "wartet" : "pausiert";

  return `${evaluation.sector?.name ?? "Unbekannt"}: ${label} ist ${current}, Regel ${evaluation.alert.comparator} ${threshold} (${status}).`;
}

function alertMetricLabel(metric: AlertMetric) {
  return alertMetricOptions.find((option) => option.key === metric)?.label ?? metric;
}

function formatAlertMetricValue(metric: AlertMetric, value: number) {
  return metric === "return1m" || metric === "return3m" ? formatPercent(value) : `${value}/100`;
}

function formatShortDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
}

const lensFilterOptions: { id: UniverseFilter; label: string; shortLabel?: string }[] = [
  { id: "all", label: "Alles" },
  { id: "core", label: "Kernsektoren", shortLabel: "Kern" },
  { id: "tech-ai", label: "Tech & AI", shortLabel: "Tech" },
  { id: "healthcare-cluster", label: "Healthcare", shortLabel: "Health" },
  { id: "future", label: "Zukunft", shortLabel: "Future" },
  { id: "energy-metals", label: "Energie & Metalle", shortLabel: "Energy" },
  { id: "consumer", label: "Consumer", shortLabel: "Consumer" },
  { id: "finance", label: "Finance", shortLabel: "Finance" },
  { id: "defensive", label: "Defensive", shortLabel: "Def" },
  { id: "regions", label: "Regionen", shortLabel: "Region" },
  { id: "crypto", label: "Crypto" },
  { id: "rotation", label: "Rotation" }
];

const clusterFilterIds: Record<Exclude<UniverseFilter, "all" | "core" | "crypto" | "rotation">, string[]> = {
  "tech-ai": [
    "technology",
    "communications",
    "semiconductors",
    "ai-infrastructure",
    "cloud-software",
    "cybersecurity",
    "robotics-automation",
    "data-centers-power",
    "mega-cap-growth",
    "innovation-high-beta"
  ],
  "healthcare-cluster": ["healthcare", "peptides", "biotech", "genomics", "medtech-devices"],
  future: [
    "quantum-computing",
    "space",
    "clean-energy",
    "lithium-batteries",
    "uranium",
    "water",
    "infrastructure",
    "cannabis",
    "robotics-automation"
  ],
  "energy-metals": [
    "energy",
    "materials",
    "natural-gas-lng",
    "broad-commodities",
    "copper-miners",
    "uranium",
    "gold-silver-miners",
    "agribusiness",
    "clean-energy"
  ],
  consumer: [
    "consumer-discretionary",
    "consumer-staples",
    "homebuilders",
    "travel-leisure",
    "gaming-esports",
    "ecommerce-retail",
    "shipping-logistics"
  ],
  finance: ["financials", "fintech-payments", "regional-banks", "insurance", "blockchain-equities", "credit-markets"],
  defensive: ["utilities", "real-estate", "quality-low-vol", "value-dividend", "long-duration-bonds", "consumer-staples"],
  regions: ["emerging-markets", "india", "china", "japan", "europe", "latin-america"]
};

const assetSortOptions: { key: AssetSortKey; label: string }[] = [
  { key: "rank", label: "Signal-Rank" },
  { key: "return1m", label: "1M" },
  { key: "return3m", label: "3M" },
  { key: "flowProxyScore", label: "Flow" },
  { key: "rotationScore", label: "Rotation" },
  { key: "outflowRisk", label: "Risk" }
];

function simpleAssetSortLabel(key: AssetSortKey) {
  switch (key) {
    case "rank":
      return "Beste zuerst";
    case "flowProxyScore":
      return "Geld";
    case "outflowRisk":
      return "Risiko";
    case "return1m":
      return "1M";
    case "return3m":
      return "3M";
    case "rotationScore":
    default:
      return "Rotation";
  }
}

const alertMetricOptions: { key: AlertMetric; label: string }[] = [
  { key: "rotationScore", label: "Rotation" },
  { key: "flowProxyScore", label: "Geld-Druck" },
  { key: "outflowRisk", label: "Risiko" },
  { key: "return1m", label: "1M Performance" },
  { key: "return3m", label: "3M Performance" }
];

const heatRankOptions: { key: HeatRankPeriod; label: string; helper: string }[] = [
  { key: "1M", label: "1M", helper: "Letzter Monat" },
  { key: "3M", label: "3M", helper: "Letzte drei Monate" },
  { key: "6M", label: "6M", helper: "Letzte sechs Monate" },
  { key: "rotation", label: "Rotation", helper: "Fruehe Rotation statt reine Performance" }
];

const indexPeriodOptions: { key: IndexPeriod; label: string; helper: string }[] = [
  { key: "1D", label: "1D", helper: "Sparkline-Proxy" },
  { key: "1W", label: "1W", helper: "1 Woche" },
  { key: "1M", label: "1M", helper: "1 Monat" },
  { key: "3M", label: "3M", helper: "3 Monate" },
  { key: "6M", label: "6M", helper: "6 Monate" }
];

const indexDefinitions: IndexDefinition[] = [
  {
    id: "qqq",
    ticker: "QQQ",
    name: "Nasdaq 100 Proxy",
    category: "Major Index",
    description: "Tech-lastiger Index-Blick aus vorhandenen Free-Data-Baskets.",
    sourceBasketIds: [
      "technology",
      "communications",
      "semiconductors",
      "ai-infrastructure",
      "cloud-software",
      "cybersecurity",
      "mega-cap-growth",
      "innovation-high-beta",
      "ecommerce-retail",
      "gaming-esports"
    ]
  },
  {
    id: "spy",
    ticker: "SPY",
    name: "S&P 500 Proxy",
    category: "Major Index",
    description: "Breiter US-Markt-Proxy mit sektoruebergreifenden Einzeltiteln.",
    sourceBasketIds: [
      "technology",
      "healthcare",
      "financials",
      "industrials",
      "energy",
      "consumer-discretionary",
      "consumer-staples",
      "materials",
      "communications",
      "real-estate",
      "utilities",
      "semiconductors",
      "peptides",
      "biotech",
      "medtech-devices",
      "fintech-payments",
      "insurance",
      "infrastructure",
      "data-centers-power",
      "quality-low-vol",
      "value-dividend"
    ]
  },
  {
    id: "iwm",
    ticker: "IWM",
    name: "Russell 2000 Proxy",
    category: "Major Index",
    description: "Small-/mid-cap Beta, Regionalbanken, Biotech und High-Beta-Themen.",
    sourceBasketIds: ["small-caps", "regional-banks", "biotech", "cannabis", "homebuilders", "innovation-high-beta"]
  },
  {
    id: "xlk",
    ticker: "XLK",
    name: "Technology Sector",
    category: "Sector Index",
    description: "Software, Hardware, Halbleiter und AI-Infrastruktur.",
    sourceBasketIds: ["technology", "semiconductors", "ai-infrastructure", "cloud-software", "cybersecurity", "data-centers-power"]
  },
  {
    id: "xlv",
    ticker: "XLV",
    name: "Healthcare Sector",
    category: "Sector Index",
    description: "Pharma, Biotech, Peptides, Genomics und MedTech.",
    sourceBasketIds: ["healthcare", "peptides", "biotech", "genomics", "medtech-devices"]
  },
  {
    id: "xlf",
    ticker: "XLF",
    name: "Financials Sector",
    category: "Sector Index",
    description: "Banken, Payments, Versicherungen und Blockchain-nahe Equities.",
    sourceBasketIds: ["financials", "fintech-payments", "regional-banks", "insurance", "blockchain-equities"]
  },
  {
    id: "xli",
    ticker: "XLI",
    name: "Industrials Sector",
    category: "Sector Index",
    description: "Industrials, Defense, Infrastruktur, Logistics und Automation.",
    sourceBasketIds: ["industrials", "defense-aerospace", "infrastructure", "shipping-logistics", "robotics-automation"]
  },
  {
    id: "xle",
    ticker: "XLE",
    name: "Energy Sector",
    category: "Sector Index",
    description: "Oil, Gas, LNG, Services und commodity-nahe Energie.",
    sourceBasketIds: ["energy", "natural-gas-lng", "broad-commodities", "uranium"]
  },
  {
    id: "xly",
    ticker: "XLY",
    name: "Consumer Discretionary",
    category: "Sector Index",
    description: "E-Commerce, Autos, Housing, Travel und zyklischer Konsum.",
    sourceBasketIds: ["consumer-discretionary", "ecommerce-retail", "homebuilders", "travel-leisure", "gaming-esports"]
  },
  {
    id: "xlp",
    ticker: "XLP",
    name: "Consumer Staples",
    category: "Sector Index",
    description: "Defensiver Konsum, Retail-Plattformen und Agribusiness-Proxies.",
    sourceBasketIds: ["consumer-staples", "agribusiness", "ecommerce-retail"]
  },
  {
    id: "xlb",
    ticker: "XLB",
    name: "Materials Sector",
    category: "Sector Index",
    description: "Materials, Copper, Lithium, Gold/Silver Miners und Metalle.",
    sourceBasketIds: ["materials", "copper-miners", "lithium-batteries", "gold-silver-miners"]
  },
  {
    id: "xlc",
    ticker: "XLC",
    name: "Communication Services",
    category: "Sector Index",
    description: "Platforms, Media, Telecom und digitale Unterhaltung.",
    sourceBasketIds: ["communications", "gaming-esports", "ecommerce-retail"]
  },
  {
    id: "xlre",
    ticker: "XLRE",
    name: "Real Estate Sector",
    category: "Sector Index",
    description: "REITs, Data Centers, Housing und zinssensitive Real Assets.",
    sourceBasketIds: ["real-estate", "data-centers-power", "homebuilders"]
  },
  {
    id: "xlu",
    ticker: "XLU",
    name: "Utilities Sector",
    category: "Sector Index",
    description: "Utilities, Grid, Power Load, Water und defensive Infrastruktur.",
    sourceBasketIds: ["utilities", "data-centers-power", "clean-energy", "water"]
  }
];

const tradingViewEtfSymbols = new Set([
  "AIQ",
  "AMLP",
  "ARKF",
  "ARKG",
  "ARKK",
  "ARKW",
  "ASHR",
  "AWAY",
  "BATT",
  "BCI",
  "BKCH",
  "BKLN",
  "BLOK",
  "BOTZ",
  "BUG",
  "CARZ",
  "CIBR",
  "CGW",
  "CLOU",
  "COMT",
  "COPX",
  "CPER",
  "DBA",
  "DBC",
  "DVY",
  "DXJ",
  "EDV",
  "EEM",
  "EPI",
  "ESPO",
  "EWG",
  "EWJ",
  "EWQ",
  "EWW",
  "EWU",
  "EWZ",
  "EZU",
  "FCOM",
  "FDIS",
  "FEZ",
  "FHLC",
  "FINX",
  "FIW",
  "FLIN",
  "FLJP",
  "FSTA",
  "FTEC",
  "FUTY",
  "FXI",
  "GDX",
  "GDXJ",
  "GLD",
  "GOVT",
  "GRID",
  "GSG",
  "HACK",
  "HERO",
  "HYG",
  "IAK",
  "IAT",
  "IBB",
  "IBUY",
  "ICLN",
  "IDNA",
  "IDU",
  "IEMG",
  "IEF",
  "IFRA",
  "IGV",
  "IHI",
  "IJS",
  "IJR",
  "ILF",
  "INDA",
  "INDY",
  "IPO",
  "IPAY",
  "IRBO",
  "ITA",
  "ITB",
  "IWD",
  "IWF",
  "IWM",
  "IYF",
  "IYH",
  "IYK",
  "IYM",
  "IYR",
  "IYT",
  "IYW",
  "IYZ",
  "JETS",
  "JNK",
  "KBE",
  "KIE",
  "KRE",
  "KWEB",
  "LIT",
  "LQD",
  "MGK",
  "MCHI",
  "MOAT",
  "MOO",
  "MSOS",
  "NERD",
  "NLR",
  "OIH",
  "PAVE",
  "PBJ",
  "PDBC",
  "PEJ",
  "PHO",
  "PICK",
  "PIO",
  "PPA",
  "PSI",
  "PTH",
  "QCLN",
  "QQQ",
  "QQQJ",
  "QUAL",
  "QTUM",
  "REZ",
  "ROBO",
  "ROKT",
  "RYU",
  "SCHA",
  "SCHD",
  "SCHE",
  "SCHG",
  "SCHH",
  "SIL",
  "SLV",
  "SMH",
  "SKYY",
  "SOCL",
  "SOXX",
  "SPHB",
  "SPLV",
  "SPEM",
  "SPY",
  "SPSM",
  "TAN",
  "TLT",
  "UFO",
  "UNG",
  "URA",
  "URNM",
  "USMV",
  "VAW",
  "VB",
  "VCIT",
  "VCR",
  "VDC",
  "VDE",
  "VEGI",
  "VFH",
  "VGK",
  "VGT",
  "VHT",
  "VIS",
  "VNQ",
  "VOX",
  "VPU",
  "VIG",
  "VTV",
  "VUG",
  "VWO",
  "VYM",
  "WCLD",
  "XAR",
  "XBI",
  "XHB",
  "XHE",
  "XLB",
  "XLC",
  "XLE",
  "XLF",
  "XLI",
  "XLK",
  "XLP",
  "XLRE",
  "XLU",
  "XLV",
  "XLY",
  "XOP",
  "XRT",
  "XTN",
  "YOLO",
  "ZROZ"
]);

const tradingViewExchangeBySymbol: Record<string, string> = {
  AEM: "NYSE",
  ADM: "NYSE",
  ALB: "NYSE",
  AMGN: "NASDAQ",
  AMZN: "NASDAQ",
  ANET: "NYSE",
  AON: "NYSE",
  ASML: "NASDAQ",
  ASTS: "NASDAQ",
  AVGO: "NASDAQ",
  AWK: "NYSE",
  BABA: "NYSE",
  BE: "NYSE",
  BEAM: "NASDAQ",
  BG: "NYSE",
  BHP: "NYSE",
  BKNG: "NASDAQ",
  BSX: "NYSE",
  CAT: "NYSE",
  CCL: "NYSE",
  CEG: "NASDAQ",
  CF: "NYSE",
  CFG: "NYSE",
  CGC: "NASDAQ",
  CLSK: "NASDAQ",
  COIN: "NASDAQ",
  COST: "NASDAQ",
  CRON: "NASDAQ",
  CRM: "NYSE",
  CRSP: "NASDAQ",
  CRWD: "NASDAQ",
  CTRA: "NYSE",
  DDOG: "NASDAQ",
  DE: "NYSE",
  DELL: "NYSE",
  DHI: "NYSE",
  DHR: "NYSE",
  DLR: "NYSE",
  DNN: "AMEX",
  DXCM: "NASDAQ",
  EA: "NASDAQ",
  EDIT: "NASDAQ",
  ENPH: "NASDAQ",
  EQIX: "NASDAQ",
  EQT: "NYSE",
  ET: "NYSE",
  ETN: "NYSE",
  FCX: "NYSE",
  FDX: "NYSE",
  FITB: "NASDAQ",
  FLNC: "NASDAQ",
  FSLR: "NASDAQ",
  FTNT: "NASDAQ",
  GD: "NYSE",
  GPCR: "NASDAQ",
  HBAN: "NASDAQ",
  HDB: "NYSE",
  HII: "NYSE",
  HLT: "NYSE",
  HON: "NASDAQ",
  HOOD: "NASDAQ",
  IBM: "NYSE",
  ILMN: "NASDAQ",
  INFY: "NYSE",
  IONQ: "NYSE",
  IRDM: "NASDAQ",
  IREN: "NASDAQ",
  ISRG: "NASDAQ",
  JD: "NASDAQ",
  KMI: "NYSE",
  LAC: "NYSE",
  LEU: "AMEX",
  LLY: "NYSE",
  LMT: "NYSE",
  LNG: "NYSE",
  LUNR: "NASDAQ",
  MA: "NYSE",
  MAR: "NASDAQ",
  MARA: "NASDAQ",
  MATX: "NYSE",
  MELI: "NASDAQ",
  MLM: "NYSE",
  MMC: "NYSE",
  MOS: "NYSE",
  MRNA: "NASDAQ",
  MSTR: "NASDAQ",
  MU: "NASDAQ",
  MUFG: "NYSE",
  NEE: "NYSE",
  NEM: "NYSE",
  NOC: "NYSE",
  NTDOY: "OTC",
  NTLA: "NASDAQ",
  NVDA: "NASDAQ",
  NVO: "NYSE",
  NVR: "NYSE",
  NXE: "NYSE",
  NXT: "NASDAQ",
  ODFL: "NASDAQ",
  OKTA: "NASDAQ",
  PANW: "NASDAQ",
  PATH: "NYSE",
  PDD: "NASDAQ",
  PGR: "NYSE",
  PHM: "NYSE",
  PL: "NYSE",
  PLTR: "NASDAQ",
  PLUG: "NASDAQ",
  PWR: "NYSE",
  PYPL: "NASDAQ",
  QBTS: "NYSE",
  QS: "NYSE",
  QUBT: "NASDAQ",
  REGN: "NASDAQ",
  RF: "NYSE",
  RGTI: "NASDAQ",
  RIO: "NYSE",
  RIOT: "NASDAQ",
  RKLB: "NASDAQ",
  ROK: "NYSE",
  RTX: "NYSE",
  SCCO: "NYSE",
  SHOP: "NYSE",
  SNDL: "NASDAQ",
  SNOW: "NYSE",
  SONY: "NYSE",
  SQ: "NYSE",
  SYK: "NYSE",
  SYM: "NASDAQ",
  TECK: "NYSE",
  TENB: "NASDAQ",
  TER: "NASDAQ",
  TLRY: "NASDAQ",
  TM: "NYSE",
  TMO: "NYSE",
  TOL: "NYSE",
  TRV: "NYSE",
  TSLA: "NASDAQ",
  TSM: "NYSE",
  TTWO: "NASDAQ",
  TWST: "NASDAQ",
  UEC: "AMEX",
  UUUU: "AMEX",
  UPS: "NYSE",
  URI: "NYSE",
  V: "NYSE",
  VKTX: "NASDAQ",
  VMC: "NYSE",
  VRT: "NYSE",
  VRTX: "NASDAQ",
  WMB: "NYSE",
  WMT: "NYSE",
  WPM: "NYSE",
  XYL: "NYSE",
  ZIM: "NYSE",
  ZS: "NASDAQ"
};

function createHeatRankedResults(results: SectorResult[], period: HeatRankPeriod) {
  const sorted = [...results].sort((a, b) => getHeatRankValue(b, period) - getHeatRankValue(a, period));

  if (period === "rotation" || sorted.length <= 20) {
    return sorted.slice(0, 20);
  }

  const strongest = sorted.slice(0, 12);
  const weakest = sorted.slice(-8);
  return [...strongest, ...weakest];
}

function createSectorRotationCandidates(results: SectorResult[]) {
  const equityResults = results.filter((result) => result.assetClass === "equity");
  const cleanCandidates = equityResults
    .filter((result) => isConfirmedNextRotationCandidate(result))
    .sort((a, b) => sectorRotationCandidateScore(b) - sectorRotationCandidateScore(a));

  if (cleanCandidates.length >= 3) {
    return cleanCandidates.slice(0, 3);
  }

  return equityResults.sort((a, b) => sectorRotationCandidateScore(b) - sectorRotationCandidateScore(a)).slice(0, 3);
}

function getHeatRankValue(item: SectorResult, period: HeatRankPeriod) {
  switch (period) {
    case "1M":
      return item.return1m;
    case "6M":
      return item.return6m;
    case "rotation":
      return sectorRotationCandidateScore(item);
    case "3M":
    default:
      return item.return3m;
  }
}

function sectorRotationCandidateScore(item: SectorResult) {
  return nextRotationCandidateScore(item);
}

function heatRankTone(item: SectorResult, period: HeatRankPeriod): SignalTone {
  const value = getHeatRankValue(item, period);

  if (period === "rotation") {
    return value >= 66 ? "positive" : value >= 54 ? "warning" : "negative";
  }

  if (value >= 10) {
    return "positive";
  }

  if (value >= 0) {
    return "neutral";
  }

  return "negative";
}

function heatRankCardStyle(tone: SignalTone): React.CSSProperties {
  if (tone === "positive") {
    return {
      background: "linear-gradient(135deg, #def4ed 0%, #effaf6 100%)",
      borderColor: "rgba(25, 116, 94, 0.2)"
    };
  }

  if (tone === "negative") {
    return {
      background: "linear-gradient(135deg, #f8e5e5 0%, #fff4f4 100%)",
      borderColor: "rgba(168, 68, 72, 0.2)"
    };
  }

  if (tone === "warning") {
    return {
      background: "linear-gradient(135deg, #f7edd6 0%, #fff8ea 100%)",
      borderColor: "rgba(154, 104, 28, 0.22)"
    };
  }

  return {
    background: "linear-gradient(135deg, #eef3f1 0%, #fbfdfc 100%)",
    borderColor: "rgba(105, 113, 123, 0.18)"
  };
}

function buildIndexConstituents(definition: IndexDefinition, results: SectorResult[]) {
  const bySymbol = new Map<string, IndexConstituent>();

  definition.sourceBasketIds
    .map((id) => results.find((result) => result.id === id))
    .filter((basket): basket is SectorResult => {
      return basket !== undefined && basket.assetClass === "equity";
    })
    .forEach((basket) => {
      const sourceGroup = indexClusterLabel(basket);
      getAssetRows(basket)
        .filter(isIndexStockAsset)
        .forEach((asset) => {
          const symbol = normalizeIndexSymbol(asset.symbol);
          if (!symbol) {
            return;
          }

          const candidate: IndexConstituent = {
            ...asset,
            symbol,
            sourceNames: [basket.name],
            sourceGroups: [sourceGroup]
          };
          const existing = bySymbol.get(symbol);

          if (!existing) {
            bySymbol.set(symbol, candidate);
            return;
          }

          const sourceNames = Array.from(new Set([...existing.sourceNames, basket.name]));
          const sourceGroups = Array.from(new Set([...existing.sourceGroups, sourceGroup]));
          const strongerAsset = assetRankScore(candidate) > assetRankScore(existing) ? candidate : existing;
          bySymbol.set(symbol, {
            ...strongerAsset,
            sourceNames,
            sourceGroups
          });
        });
    });

  return Array.from(bySymbol.values()).sort((a, b) => assetRankScore(b) - assetRankScore(a));
}

function isIndexStockAsset(asset: AssetBreakdown) {
  const symbol = normalizeIndexSymbol(asset.symbol);
  return Boolean(symbol) && asset.role === "Stock" && !symbol.endsWith("USDT") && !tradingViewEtfSymbols.has(symbol);
}

function normalizeIndexSymbol(symbol: string) {
  return symbol.toUpperCase().replace(/[^A-Z0-9.]/g, "").replace(/USDT$/, "");
}

function indexClusterLabel(basket: SectorResult) {
  if (clusterFilterIds["tech-ai"].includes(basket.id)) {
    return "Technology";
  }

  if (clusterFilterIds["healthcare-cluster"].includes(basket.id)) {
    return "Healthcare";
  }

  if (clusterFilterIds.finance.includes(basket.id)) {
    return "Financials";
  }

  if (clusterFilterIds.consumer.includes(basket.id)) {
    return "Consumer";
  }

  if (clusterFilterIds["energy-metals"].includes(basket.id)) {
    return "Energy & Materials";
  }

  if (clusterFilterIds.defensive.includes(basket.id)) {
    return "Defensive";
  }

  if (clusterFilterIds.future.includes(basket.id)) {
    return "Future Themes";
  }

  return basket.kind === "sector" ? basket.name : basket.group;
}

function getIndexPerformance(asset: AssetBreakdown, period: IndexPeriod) {
  switch (period) {
    case "1D":
      return estimateOneDayReturn(asset);
    case "1M":
      return asset.return1m;
    case "3M":
      return asset.return3m;
    case "6M":
      return asset.return6m;
    case "1W":
    default:
      return asset.return1w;
  }
}

function estimateOneDayReturn(asset: AssetBreakdown) {
  const last = asset.sparkline.at(-1);
  const previous = asset.sparkline.at(-2);
  if (typeof last === "number" && typeof previous === "number" && previous > 0) {
    return roundDisplay((last / previous - 1) * 100);
  }

  return roundDisplay(asset.return1w / 5);
}

function createIndexDistribution(rows: IndexConstituent[]) {
  const buckets = new Map<string, number>();
  rows.forEach((asset) => {
    const label = asset.sourceGroups[0] ?? "Other";
    buckets.set(label, (buckets.get(label) ?? 0) + 1);
  });
  const total = Math.max(1, rows.length);

  return Array.from(buckets.entries())
    .map(([label, count]) => ({
      label,
      count,
      percent: (count / total) * 100
    }))
    .sort((a, b) => b.percent - a.percent);
}

function getLatestAssetPrice(asset: AssetBreakdown) {
  const last = asset.sparkline.at(-1);
  return typeof last === "number" && Number.isFinite(last) && last > 0 ? last : null;
}

function estimatePriceDelta(price: number, percentMove: number) {
  const previous = price / Math.max(0.01, 1 + percentMove / 100);
  return price - previous;
}

function getIndexTradingViewTarget(asset: IndexConstituent): TradingViewTarget {
  const rawSymbol = normalizeIndexSymbol(asset.symbol);
  const exchange = tradingViewExchangeBySymbol[rawSymbol] ?? (tradingViewEtfSymbols.has(rawSymbol) ? "AMEX" : "NASDAQ");
  const symbol = `${exchange}:${rawSymbol}`;
  const urlSymbol = rawSymbol.replaceAll(".", "");

  return {
    symbol,
    chartUrl: `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(symbol)}`,
    symbolPageUrl: `https://www.tradingview.com/symbols/${exchange}-${urlSymbol}/`,
    label: `${rawSymbol} chart`
  };
}

function getAssetRows(basket: SectorResult): AssetBreakdown[] {
  if (basket.assetBreakdown?.length) {
    return basket.assetBreakdown;
  }

  return basket.representativeAssets.map((asset, index) => ({
    symbol: asset.replace(/USDT$/, ""),
    name: asset.replace(/USDT$/, ""),
    role: basket.assetClass === "crypto" ? "Token" : "Stock",
    dataQuality: basket.dataQuality,
    flowProxyScore: offsetScore(basket.flowProxyScore, index),
    momentumScore: offsetScore(basket.momentumScore, index + 1),
    relativeStrengthScore: offsetScore(basket.relativeStrengthScore, index + 2),
    outflowRisk: offsetScore(basket.outflowRisk, index + 3),
    rotationScore: offsetScore(basket.rotationScore, index + 4),
    return1w: roundDisplay(basket.return1w + ((index % 3) - 1) * 0.3),
    return1m: roundDisplay(basket.return1m + ((index % 5) - 2) * 0.8),
    return3m: roundDisplay(basket.return3m + ((index % 5) - 2) * 1.3),
    return6m: roundDisplay(basket.return6m + ((index % 5) - 2) * 1.9),
    volumeTrend: roundDisplay(basket.volumeTrend + ((index % 4) - 1.5) * 1.1),
    sparkline: basket.sparkline
  }));
}

function getTradingViewTarget(asset: AssetBreakdown, basket: SectorResult): TradingViewTarget {
  const rawSymbol = asset.symbol.toUpperCase().replace(/[^A-Z0-9.]/g, "");
  const isCrypto = basket.assetClass === "crypto" || asset.role === "Pair" || asset.role === "Coin" || asset.role === "Token";

  if (isCrypto) {
    const base = rawSymbol.replace(/USDT$/, "");
    const pair = `${base}USDT`;
    const symbol = `BINANCE:${pair}`;

    return {
      symbol,
      chartUrl: `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(symbol)}`,
      symbolPageUrl: `https://www.tradingview.com/symbols/BINANCE-${pair}/`,
      label: `${base} chart`
    };
  }

  const exchange = tradingViewExchangeBySymbol[rawSymbol] ?? (tradingViewEtfSymbols.has(rawSymbol) ? "AMEX" : "NASDAQ");
  const symbol = `${exchange}:${rawSymbol}`;
  const urlSymbol = rawSymbol.replaceAll(".", "");

  return {
    symbol,
    chartUrl: `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(symbol)}`,
    symbolPageUrl: `https://www.tradingview.com/symbols/${exchange}-${urlSymbol}/`,
    label: `${rawSymbol} chart`
  };
}

function compareAssets(left: AssetBreakdown, right: AssetBreakdown, sortKey: AssetSortKey) {
  if (sortKey === "rank") {
    return assetRankScore(right) - assetRankScore(left);
  }

  return right[sortKey] - left[sortKey];
}

function assetRankScore(asset: AssetBreakdown) {
  return (
    asset.flowProxyScore * 0.24 +
    asset.momentumScore * 0.24 +
    asset.relativeStrengthScore * 0.2 +
    asset.rotationScore * 0.2 +
    (100 - asset.outflowRisk) * 0.12
  );
}

function createEmptyAssetRecommendation(): AssetRecommendation {
  return {
    alternatives: [],
    score: 0,
    stance: "Noch kein sauberer Kandidat",
    reasons: [],
    risk: "Es fehlen genuegend Einzelwerte fuer eine robuste Research-Priorisierung.",
    tone: "neutral"
  };
}

function createAssetRecommendation(basket: SectorResult, assets: AssetBreakdown[]): AssetRecommendation {
  const scored = assets
    .map((asset) => ({
      asset,
      score: assetCandidateScore(asset, basket)
    }))
    .sort((a, b) => b.score - a.score);
  const cleanCandidate = scored.find(({ asset }) => isCleanResearchCandidate(asset));
  const primary = cleanCandidate?.asset ?? scored[0]?.asset;

  if (!primary) {
    return createEmptyAssetRecommendation();
  }

  const score = Math.round(assetCandidateScore(primary, basket));
  const alternatives = scored
    .map((item) => item.asset)
    .filter((asset) => asset.symbol !== primary.symbol)
    .slice(0, 3);

  return {
    primary,
    alternatives,
    score,
    stance: createRecommendationStance(primary, basket, score),
    reasons: createRecommendationReasons(primary, basket),
    risk: createRecommendationRisk(primary),
    tone: score >= 70 && primary.outflowRisk < 50 ? "positive" : primary.outflowRisk >= 58 ? "warning" : "neutral"
  };
}

function assetCandidateScore(asset: AssetBreakdown, basket?: SectorResult) {
  const relativeBonus = basket
    ? (asset.return1m - basket.return1m) * 0.7 +
      (asset.flowProxyScore - basket.flowProxyScore) * 0.12 +
      (asset.rotationScore - basket.rotationScore) * 0.18
    : 0;
  const earlySetupBonus =
    Math.max(0, asset.return1m) * 0.55 +
    Math.max(0, 24 - Math.max(0, asset.return3m)) * 0.16 +
    Math.max(0, asset.volumeTrend) * 0.16;
  const extensionPenalty =
    Math.max(0, asset.return1m - 18) * 1.35 +
    Math.max(0, asset.return3m - 30) * 1.15 +
    Math.max(0, asset.return6m - 55) * 0.55;
  const riskPenalty = Math.max(0, asset.outflowRisk - 52) * 0.9;

  return clampNumber(
    asset.flowProxyScore * 0.18 +
      asset.momentumScore * 0.17 +
      asset.relativeStrengthScore * 0.17 +
      asset.rotationScore * 0.25 +
      (100 - asset.outflowRisk) * 0.13 +
      earlySetupBonus +
      relativeBonus -
      extensionPenalty -
      riskPenalty
  );
}

function isCleanResearchCandidate(asset: AssetBreakdown) {
  return asset.outflowRisk < 58 && asset.flowProxyScore > 42 && asset.return3m < 32 && asset.return6m < 58;
}

function createRecommendationStance(asset: AssetBreakdown, basket: SectorResult, score: number) {
  if (asset.return3m >= 32 || asset.return6m >= 58) {
    return `${asset.symbol} ist der staerkste Leader im Basket, aber nicht der sauberste strategische Einstieg. Erst Abkuehlung/Base abwarten.`;
  }

  if (asset.outflowRisk >= 58) {
    return `${asset.symbol} ist nur ein spekulativer Reversal-Kandidat. Fuer die Watchlist braucht es erst fallendes Risiko.`;
  }

  if (score >= 70) {
    return `${asset.symbol} ist aktuell der schlauste Watchlist-Kandidat in ${basket.name}: stark genug, aber noch nicht komplett ueberdehnt.`;
  }

  return `${asset.symbol} ist der sauberste Vergleichswert im Basket, aber die These braucht noch Follow-through.`;
}

function createRecommendationReasons(asset: AssetBreakdown, basket: SectorResult) {
  const reasons: string[] = [];

  if (asset.rotationScore >= basket.rotationScore) {
    reasons.push(`Rotation ${asset.rotationScore}/100 liegt mindestens auf Basket-Niveau.`);
  }

  if (asset.flowProxyScore >= basket.flowProxyScore) {
    reasons.push(`Flow Proxy ${asset.flowProxyScore}/100 ist staerker als der Basket-Durchschnitt.`);
  }

  if (asset.return1m > 0 && asset.return3m < 32) {
    reasons.push(`1M ${formatPercent(asset.return1m)}, ohne dass 3M bereits extrem ueberhitzt ist.`);
  }

  if (asset.outflowRisk < basket.outflowRisk) {
    reasons.push(`Risk ${asset.outflowRisk}/100 liegt unter dem Basket-Risiko.`);
  }

  if (asset.volumeTrend > 5) {
    reasons.push(`Volumen-Trend ${formatPercent(asset.volumeTrend)} bestaetigt mehr Aktivitaet.`);
  }

  if (!reasons.length) {
    reasons.push("Bester relativer Score aus Flow, Momentum, Rotation und Risiko.");
  }

  while (reasons.length < 3) {
    reasons.push("Als Research-Kandidat priorisieren und mit News, Earnings und Liquiditaet gegenpruefen.");
  }

  return reasons.slice(0, 3);
}

function createRecommendationRisk(asset: AssetBreakdown) {
  if (asset.return3m >= 32 || asset.return6m >= 58) {
    return "Hauptrisiko: Der Move koennte schon crowded sein. Ein Pullback waere gesuender als Hinterherlaufen.";
  }

  if (asset.outflowRisk >= 58) {
    return "Hauptrisiko: Der Einzelwert zeigt noch Abflussdruck. Erst Stabilisierung bestaetigen lassen.";
  }

  if (asset.return1m < 0) {
    return "Hauptrisiko: Noch kein positives 1M-Momentum. Das ist eher Watchlist als Action.";
  }

  return "Hauptrisiko: Das Signal kann ohne Follow-through kippen. Preislevel, News und Positionsgroesse separat pruefen.";
}

function createAssetRead(asset: AssetBreakdown, basket: SectorResult) {
  if (asset.return3m >= 32 || asset.return6m >= 58) {
    return `${asset.symbol} ist innerhalb von ${basket.name} eher ein bereits gelaufener Leader. Fuer Next-Rotation waere Abkuehlung oder eine neue Base wichtiger als reines Hinterherlaufen.`;
  }

  if (asset.outflowRisk >= 58) {
    return `${asset.symbol} hat aktuell hoeheres Rueckschlagrisiko. Interessant wird es erst, wenn Relative Strength und Flow Proxy gegen den Basket wieder drehen.`;
  }

  if (asset.return1m > basket.return1m + 4 && asset.flowProxyScore >= basket.flowProxyScore) {
    return `${asset.symbol} fuehrt den Basket kurzfristig an: 1M-Performance und Flow Proxy liegen ueber dem Basket-Durchschnitt.`;
  }

  if (asset.rotationScore >= basket.rotationScore + 5 && asset.return3m < 24) {
    return `${asset.symbol} liest sich als interner 3-6M-Rotationskandidat, weil Rotation Score staerker ist, ohne dass 3M bereits ueberhitzt wirkt.`;
  }

  return `${asset.symbol} bewegt sich nahe am Basket-Profil. Nutze den Wert als Vergleichspunkt, ob die Basket-These breit getragen wird oder nur von wenigen Namen kommt.`;
}

function offsetScore(value: number, index: number) {
  return Math.max(0, Math.min(100, Number((value + ((index % 5) - 2) * 2.1).toFixed(1))));
}

function clampNumber(value: number) {
  return Math.max(0, Math.min(100, value));
}

function roundDisplay(value: number) {
  return Number(value.toFixed(1));
}

function getDashboardDataTrust(dashboard: DashboardResponse, results: SectorResult[]): DashboardResponse["dataTrust"] {
  return dashboard.dataTrust ?? createClientDataTrust(results);
}

function createOwnerDataQualityView(results: SectorResult[], dataTrust: DashboardResponse["dataTrust"], notes: string[]) {
  const total = Math.max(results.length, 1);
  const providerIssueCount = notes.filter(isActionableDataQualityNote).length;
  const fallbackPct = (dataTrust.fallback / total) * 100;
  const partialPct = (dataTrust.partial / total) * 100;
  const realismScore = Math.round(clampNumber(dataTrust.score - fallbackPct * 0.18 - Math.min(providerIssueCount, 8) * 1.2));
  const tone = dataTrustTone(realismScore);
  const label =
    realismScore >= 82
      ? "Produktionsnah lesbar"
      : realismScore >= 66
        ? "Gut fuer Research-Priorisierung"
        : realismScore >= 48
          ? "Vorsichtig interpretieren"
          : "Demo-nahe Signale";
  const readout =
    realismScore >= 82
      ? "Die aktuelle Datenbasis ist breit genug, um Rankings und Rotationsthesen produktionsnah zu lesen. Einzelne Trades trotzdem im Profil und mit externer Quelle gegenpruefen."
      : realismScore >= 66
        ? "Die Signale sind brauchbar fuer Research und Watchlist-Priorisierung. Bereiche mit partial oder fallback Daten sollten vor Entscheidungen separat validiert werden."
        : realismScore >= 48
          ? "Die Ergebnisse zeigen eine Richtung, sind aber noch nicht belastbar genug fuer harte Schlussfolgerungen. Nutze sie als Screening, nicht als Entscheidung."
          : "Der Snapshot ist stark demo- oder fallback-gepraegt. Rankings koennen visuell helfen, sollten aber nicht als realistische Marktaussage gelesen werden.";

  const weakGroups = Array.from(new Set(results.map((result) => result.group)))
    .map((group) => {
      const groupResults = results.filter((result) => result.group === group);
      const live = groupResults.filter((result) => result.dataQuality === "live").length;
      const partial = groupResults.filter((result) => result.dataQuality === "partial").length;
      const score = roundDisplay(((live + partial * 0.65) / Math.max(groupResults.length, 1)) * 100);

      return { group, score };
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, 5);

  const qualityRank: Record<SectorResult["dataQuality"], number> = { fallback: 0, partial: 1, live: 2 };
  const nonLiveBaskets = results.filter((result) => result.dataQuality !== "live");
  const fragileBaskets = [...(nonLiveBaskets.length ? nonLiveBaskets : results)]
    .sort((a, b) => qualityRank[a.dataQuality] - qualityRank[b.dataQuality] || b.outflowRisk - a.outflowRisk)
    .slice(0, 6);

  const actions = createOwnerDataQualityActions({
    dataTrust,
    fallbackPct,
    partialPct,
    providerIssueCount,
    fragileBaskets,
    weakGroups
  });

  return {
    actions,
    fragileTitle: nonLiveBaskets.length ? "Baskets zum Gegencheck" : "Live-Stichproben",
    fragileBaskets,
    label,
    mixStyle: {
      "--live": `${Math.max(dataTrust.live, 0.01)}fr`,
      "--partial": `${Math.max(dataTrust.partial, 0.01)}fr`,
      "--fallback": `${Math.max(dataTrust.fallback, 0.01)}fr`
    } as React.CSSProperties,
    problemCount: dataTrust.fallback + dataTrust.partial + providerIssueCount,
    readout,
    realismScore,
    tone,
    total,
    weakGroups
  };
}

function isActionableDataQualityNote(note: string) {
  const normalized = note.toLowerCase();

  if (normalized.includes("keine ") || normalized.includes("optimal")) {
    return false;
  }

  return (
    normalized.includes("fehlgeschlagen") ||
    normalized.includes("fallback") ||
    normalized.includes("rate limit") ||
    normalized.includes("nicht verfugbar") ||
    normalized.includes("provider-hinweise beeinflussen") ||
    normalized.includes("teilweise")
  );
}

function createOwnerDataQualityActions({
  dataTrust,
  fallbackPct,
  fragileBaskets,
  partialPct,
  providerIssueCount,
  weakGroups
}: {
  dataTrust: DashboardResponse["dataTrust"];
  fallbackPct: number;
  fragileBaskets: SectorResult[];
  partialPct: number;
  providerIssueCount: number;
  weakGroups: Array<{ group: string; score: number }>;
}) {
  const weakestBasketNames = fragileBaskets
    .filter((item) => item.dataQuality !== "live")
    .slice(0, 3)
    .map((item) => item.name)
    .join(", ");
  const weakestGroup = weakGroups[0]?.group;
  const actions: Array<{ priority: string; title: string; text: string; tone: SignalTone }> = [];

  if (dataTrust.fallback > 0) {
    actions.push({
      priority: "Prioritaet 1",
      title: "Fallbacks ersetzen",
      text: `${dataTrust.fallback} Baskets fallen auf Fallback-Daten zurueck. Starte mit ${weakestBasketNames || weakestGroup || "den groessten Watchlist-Bereichen"} und pruefe Symbolmapping, Provider-Limits oder eine zweite Datenquelle.`,
      tone: fallbackPct >= 25 ? "negative" : "warning"
    });
  } else {
    actions.push({
      priority: "Prioritaet 1",
      title: "Live-Abdeckung halten",
      text: "Aktuell gibt es keine Basket-Fallbacks. Behalte Provider-Hinweise und Rate Limits im Blick, damit die Qualitaet nicht unbemerkt kippt.",
      tone: "positive"
    });
  }

  if (dataTrust.partial > 0) {
    actions.push({
      priority: "Prioritaet 2",
      title: "Partial-Daten aufwerten",
      text: `${dataTrust.partial} Baskets sind nur teilweise abgedeckt. Fuer diese Bereiche helfen mehr liquide Representative Assets, alternative Ticker und ein Backup-Provider.`,
      tone: partialPct >= 30 ? "warning" : "neutral"
    });
  } else {
    actions.push({
      priority: "Prioritaet 2",
      title: "Coverage-Breite pruefen",
      text: "Partial-Abdeckung ist sauber. Der naechste Hebel ist Tiefe: mehr Einzelwerte pro Basket und klarere Benchmark-Zuordnung.",
      tone: "positive"
    });
  }

  actions.push({
    priority: "Prioritaet 3",
    title: providerIssueCount ? "Provider-Fehler reduzieren" : "Qualitaetslog beobachten",
    text: providerIssueCount
      ? `${providerIssueCount} Hinweise deuten auf Provider-, Coverage- oder Fallback-Themen. Logge diese nach Refresh und entschaerfe wiederkehrende Fehler zuerst.`
      : "Keine akuten Provider-Hinweise. Nutze diesen Stand als Referenz und vergleiche, ob Trust Score und Coverage nach Updates stabil bleiben.",
    tone: providerIssueCount >= 4 ? "warning" : "neutral"
  });

  return actions.slice(0, 3);
}

function createClientDataTrust(results: SectorResult[]): DashboardResponse["dataTrust"] {
  const total = Math.max(results.length, 1);
  const live = results.filter((result) => result.dataQuality === "live").length;
  const partial = results.filter((result) => result.dataQuality === "partial").length;
  const fallback = results.filter((result) => result.dataQuality === "fallback").length;
  const coveragePct = roundDisplay(((live + partial * 0.65) / total) * 100);
  const score = Math.round(clampNumber(coveragePct * 0.78 + 18 - (fallback / total) * 28));
  const label = score >= 88 ? "Research Grade" : score >= 74 ? "Starke Free-Data-Basis" : score >= 58 ? "Solider Proxy Mode" : "Demo/Fallback";

  return {
    score,
    label,
    coveragePct,
    live,
    partial,
    fallback,
    notes: [`${coveragePct}% gewichtete Coverage aus ${live} live, ${partial} partial und ${fallback} fallback Baskets.`]
  };
}

function dataTrustTone(score: number): SignalTone {
  if (score >= 78) {
    return "positive";
  }

  if (score >= 55) {
    return "warning";
  }

  return score >= 35 ? "neutral" : "negative";
}

function rotationTrendLabel(trend?: RotationSuggestionTrend) {
  switch (trend) {
    case "improving":
      return "besser";
    case "stable":
      return "stabil";
    case "cooling":
      return "kuehlt ab";
    case "new":
    default:
      return "neu";
  }
}

function rotationTrendTone(trend?: RotationSuggestionTrend): SignalTone {
  if (trend === "improving" || trend === "stable") {
    return "positive";
  }

  if (trend === "cooling") {
    return "warning";
  }

  return "neutral";
}

function createSignalBriefing(results: SectorResult[], dashboard: DashboardResponse): SignalBriefingCard[] {
  const inflow = maxBy(results, (result) => currentLeadershipScore(result));
  const outflow = maxBy(results, (result) => result.outflowRisk);
  const rotation = dashboard.rotationSuggestions[0]
    ? results.find((result) => result.id === dashboard.rotationSuggestions[0]?.id)
    : maxBy(results.filter((result) => !isOverextendedForNextRotation(result)), (result) => nextRotationCandidateScore(result));
  const rotationProfile = rotation ? createRotationCandidateProfile(rotation) : undefined;
  const dataTrust = getDashboardDataTrust(dashboard, results);

  return [
    {
      label: "Geld sitzt gerade",
      value: inflow?.name ?? "Noch leer",
      detail: inflow ? `Leader-Score aus Flow, Momentum und Relative Strength. 3M: ${formatPercent(inflow.return3m)}.` : "Daten aktualisieren, um den ersten Live-Snapshot zu ziehen.",
      tone: inflow && inflow.flowProxyScore >= 60 ? "positive" : "neutral",
      targetId: inflow?.id,
      icon: <TrendingUp className="h-4 w-4" aria-hidden="true" />
    },
    {
      label: "Druck geht raus",
      value: outflow?.name ?? "Noch leer",
      detail: outflow ? `Outflow Risk ${outflow.outflowRisk}/100, Relative Strength ${outflow.relativeStrengthScore}/100.` : "Noch keine Abfluss-Kandidaten berechnet.",
      tone: outflow && outflow.outflowRisk >= 58 ? "negative" : "neutral",
      targetId: outflow?.id,
      icon: <TrendingDown className="h-4 w-4" aria-hidden="true" />
    },
    {
      label: "3-6M Rotation",
      value: rotation?.name ?? "Warten",
      detail: rotation
        ? `Strategisch ${rotationProfile?.score ?? rotation.rotationScore}/100, 3-6M ${rotationProfile?.strategicTrendScore ?? "-"}, Stabilitaet ${rotationProfile?.stabilityScore ?? "-"}.`
        : "Nach dem Refresh priorisiert das Tool stabile 3-6M-Setups statt 1W-Spikes.",
      tone: rotationProfile && rotationProfile.score >= 60 ? "warning" : "neutral",
      targetId: rotation?.id,
      icon: <Target className="h-4 w-4" aria-hidden="true" />
    },
    {
      label: "Data Trust",
      value: `${dataTrust.score}/100`,
      detail: `${dataTrust.label}; ${dataTrust.coveragePct}% gewichtete Coverage. Provider-Notes liegen im Datenbereich.`,
      tone: dataTrustTone(dataTrust.score),
      icon: <Database className="h-4 w-4" aria-hidden="true" />
    }
  ];
}

function currentLeadershipScore(result: SectorResult) {
  return result.flowProxyScore * 0.4 + result.momentumScore * 0.32 + result.relativeStrengthScore * 0.28;
}

function preserveDashboardSelection(currentId: string | null, dashboard: DashboardResponse) {
  const results = [...dashboard.sectors, ...dashboard.themes];
  if (currentId && results.some((result) => result.id === currentId)) {
    return currentId;
  }

  return dashboard.rotationSuggestions[0]?.id ?? dashboard.sectors[0]?.id ?? null;
}

function createRotationPathways(results: SectorResult[], suggestions: DashboardResponse["rotationSuggestions"]): RotationPathway[] {
  const sources = [...results]
    .filter((result) => result.outflowRisk >= 48)
    .sort((a, b) => b.outflowRisk - a.outflowRisk)
    .slice(0, 3);
  const targets = suggestions
    .map((suggestion) => results.find((result) => result.id === suggestion.id))
    .filter((result): result is SectorResult => Boolean(result))
    .filter((result) => result.outflowRisk < 58)
    .slice(0, 3);

  if (!sources.length || !targets.length) {
    const bestSource = maxBy(results, (result) => result.outflowRisk);
    const bestTarget = maxBy(results, (result) => result.rotationScore);
    if (!bestSource || !bestTarget) {
      return [];
    }

    return [
      {
        from: bestSource,
        to: bestTarget,
        reason: "Noch wenig klare Rotation-Breite. Beobachte, ob der Kandidat weiter relative Staerke aufbaut, waehrend der Abflussbereich schwach bleibt."
      }
    ];
  }

  return targets.map((target, index) => {
    const source = sources[index % sources.length];
    return {
      from: source,
      to: target,
      reason: `${source.name} zeigt hoeheres Abflussrisiko, waehrend ${target.name} bei Rotation und Momentum besser liest. Das ist eine Watchlist-These, kein Handelssignal.`
    };
  });
}

function createRotationBuckets(results: SectorResult[]): RotationBucket[] {
  const equityResults = results.filter((result) => result.assetClass === "equity");
  const overextended = equityResults
    .filter(isOverextendedForNextRotation)
    .sort((a, b) => rotationStageScore(b, "overextended") - rotationStageScore(a, "overextended"))
    .slice(0, 4);
  const blocked = new Set(overextended.map((item) => item.id));
  const early = equityResults
    .filter((result) => !blocked.has(result.id))
    .filter((result) => isConfirmedNextRotationCandidate(result))
    .sort((a, b) => rotationStageScore(b, "early") - rotationStageScore(a, "early"))
    .slice(0, 4);

  early.forEach((item) => blocked.add(item.id));

  const confirmed = equityResults
    .filter((result) => !blocked.has(result.id))
    .filter((result) => result.flowProxyScore >= 56 && result.relativeStrengthScore >= 55 && result.return3m >= 4)
    .sort((a, b) => rotationStageScore(b, "confirmed") - rotationStageScore(a, "confirmed"))
    .slice(0, 4);

  return [
    {
      id: "early",
      label: "Frische Rotation",
      helper: "Kandidaten, die noch nicht extrem gelaufen sind und trotzdem neue Staerke zeigen.",
      tone: "positive",
      items: early
    },
    {
      id: "confirmed",
      label: "Bestaetigter Trend",
      helper: "Der Trend ist sichtbar, aber nicht mehr ganz am Anfang.",
      tone: "warning",
      items: confirmed
    },
    {
      id: "overextended",
      label: "Heiss gelaufen",
      helper: "Sehr starke Gewinner. Hier ist Abkuehlung meist wichtiger als Hinterherlaufen.",
      tone: "negative",
      items: overextended
    }
  ];
}

function rotationStageScore(item: SectorResult, stage: RotationBucketKind) {
  if (stage === "early") {
    return sectorRotationCandidateScore(item);
  }

  if (stage === "confirmed") {
    return clampNumber(currentLeadershipScore(item) * 0.66 + item.rotationScore * 0.22 + (100 - item.outflowRisk) * 0.12);
  }

  return clampNumber(
    Math.max(0, item.return1m - 10) * 1.2 +
      Math.max(0, item.return3m - 18) * 1.5 +
      Math.max(0, item.return6m - 42) * 0.72 +
      item.momentumScore * 0.18
  );
}

function createResearchChecklist(item: SectorResult) {
  const checks = [
    `Vergleiche ${item.representativeAssets.slice(0, 3).join(" / ")} mit dem passenden Benchmark.`,
    "Pruefe, ob der Flow Proxy nach dem naechsten Refresh bestaetigt wird.",
    "Achte auf News- oder Earnings-Risiko, bevor du die These ernst nimmst."
  ];

  if (item.rotationScore >= 65) {
    checks.unshift("Nicht blind jagen: erst Pullback oder Follow-through definieren.");
  }

  if (item.return1m >= 18 || item.return3m >= 32 || item.return6m >= 58) {
    checks.unshift("Als aktuellen Leader behandeln, nicht als neue 3-6M-Rotation: erst Abkuehlung oder neue Base abwarten.");
  }

  if (item.outflowRisk >= 58) {
    checks.unshift("Nur als Reversal-Idee betrachten, wenn Relative Strength wieder dreht.");
  }

  if (item.dataQuality !== "live") {
    checks.push("Datenqualitaet ist partial/fallback; Signal mit alternativer Quelle gegenpruefen.");
  }

  return checks.slice(0, 4);
}

function pageLabel(page: ActivePage) {
  switch (page) {
    case "tutorial":
      return "Einfuehrung";
    case "heatmap":
      return "Heatmap";
    case "rotation":
      return "Rotation";
    case "profile":
      return "Sektorprofil";
    case "compare":
      return "Vergleich";
    case "watchlist":
      return "Merkliste";
    case "alerts":
      return "Regeln";
    case "drilldown":
      return "Einzelwerte";
    case "index-finder":
      return "Index Finder";
    case "data":
      return "Datenqualitaet";
    case "dashboard":
    default:
      return "Dashboard";
  }
}

function pageHeadline(page: ActivePage) {
  switch (page) {
    case "tutorial":
      return "Einfuehrung";
    case "heatmap":
      return "Sektor-Heatmap";
    case "rotation":
      return "Rotations-Board";
    case "profile":
      return "Sektorprofil";
    case "compare":
      return "Sektoren vergleichen";
    case "watchlist":
      return "Merkliste";
    case "alerts":
      return "Regel-Monitor";
    case "drilldown":
      return "Einzelwerte im Basket";
    case "index-finder":
      return "Index Dip Finder";
    case "data":
      return "Datenqualitaet";
    case "dashboard":
    default:
      return "Marktbriefing";
  }
}

function pageSubcopy(page: ActivePage) {
  switch (page) {
    case "tutorial":
      return "Visueller Rundgang: von Marktbild ueber Rotation bis Merkliste.";
    case "heatmap":
      return "Welche Sektoren heiss laufen, abkuehlen oder neu drehen.";
    case "rotation":
      return "Stabile 3-6M-Rotation, bestaetigte Trends und ueberdehnte Leader getrennt lesen.";
    case "profile":
      return "Eine saubere Detailseite pro Sektor mit These, Einzelwerten, Risiken und Datenqualitaet.";
    case "compare":
      return "Zwei Sektoren direkt gegeneinander lesen: Struktur, Momentum, Risiko und interne Leader.";
    case "watchlist":
      return "Interessante Sektoren und Aktien speichern und mit jedem Daten-Update verfolgen.";
    case "alerts":
      return "Einfache lokale Regeln, damit du wichtige Schwellen nicht dauernd selbst pruefen musst.";
    case "drilldown":
      return "Eine Ebene tiefer: Einzelwerte, Kandidaten und Chart-Kontext.";
    case "index-finder":
      return "Over- und Underperformer in QQQ, SPY und Sektor-Proxies.";
    case "data":
      return "Provider-Abdeckung, Fallbacks und Qualitaets-Hinweise.";
    case "dashboard":
    default:
      return "Kapitaldruck, Abfluesse und Rotation in einem Blick.";
  }
}

function parsePageHash(hash: string): ActivePage | null {
  const value = hash.replace("#", "");
  if (
    value === "dashboard" ||
    value === "tutorial" ||
    value === "heatmap" ||
    value === "rotation" ||
    value === "profile" ||
    value === "compare" ||
    value === "watchlist" ||
    value === "alerts" ||
    value === "drilldown" ||
    value === "index-finder" ||
    value === "data"
  ) {
    return value;
  }

  return null;
}

function heatCellStyle(value: number, mode: "positive" | "risk"): React.CSSProperties {
  const bounded = Math.max(0, Math.min(100, value));
  const quality = mode === "risk" ? 100 - bounded : bounded;

  if (quality >= 72) {
    return {
      backgroundColor: "#19745e",
      borderColor: "rgba(25, 116, 94, 0.28)",
      color: "#ffffff"
    };
  }

  if (quality >= 58) {
    return {
      backgroundColor: "#dceee8",
      borderColor: "rgba(25, 116, 94, 0.24)",
      color: "#145f4e"
    };
  }

  if (quality >= 44) {
    return {
      backgroundColor: "#f2e5c9",
      borderColor: "rgba(154, 104, 28, 0.24)",
      color: "#6f4b13"
    };
  }

  if (quality >= 30) {
    return {
      backgroundColor: "#f3dede",
      borderColor: "rgba(168, 68, 72, 0.22)",
      color: "#7c3034"
    };
  }

  return {
    backgroundColor: "#a84448",
    borderColor: "rgba(168, 68, 72, 0.3)",
    color: "#ffffff"
  };
}

function maxBy<T>(items: T[], getter: (item: T) => number) {
  return items.reduce<T | undefined>((best, item) => {
    if (!best || getter(item) > getter(best)) {
      return item;
    }

    return best;
  }, undefined);
}

function minBy<T>(items: T[], getter: (item: T) => number) {
  return items.reduce<T | undefined>((best, item) => {
    if (!best || getter(item) < getter(best)) {
      return item;
    }

    return best;
  }, undefined);
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function formatPrice(value: number | null) {
  if (value === null || !Number.isFinite(value)) {
    return "-";
  }

  return value.toLocaleString("de-DE", {
    minimumFractionDigits: value >= 100 ? 2 : 2,
    maximumFractionDigits: value >= 100 ? 2 : 3
  });
}

function formatSignedNumber(value: number | null) {
  if (value === null || !Number.isFinite(value)) {
    return "-";
  }

  return `${value > 0 ? "+" : ""}${value.toLocaleString("de-DE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function formatPercent(value: number) {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function average(values: number[]) {
  if (!values.length) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
