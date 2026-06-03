import { ALL_BASKETS, CRYPTO_BASKETS, EQUITY_BASKETS } from "@/lib/baskets";
import { getDashboardCacheSnapshot, setDashboardCache } from "@/lib/cache";
import {
  fetchCryptoBasketMetrics,
  fetchCryptoBenchmarkMetrics,
  fetchEquityBasketMetrics,
  fetchEquityBenchmarkMetrics
} from "@/lib/data-sources";
import {
  createRotationCandidateProfile,
  isConfirmedNextRotationCandidate,
  isStrategicRotationHoldCandidate,
  makeRotationProfileEvidence
} from "@/lib/rotation-logic";
import { calculateCompositeScores, classifyStatus, makeEvidence, type RawAssetMetrics } from "@/lib/scoring";
import type { AssetBreakdown, DashboardResponse, RotationSuggestion, SectorResult } from "@/lib/types";
import { average, round } from "@/lib/math";

type RawBasketAssetMetrics = {
  symbol: string;
  name: string;
  role: AssetBreakdown["role"];
  metrics: RawAssetMetrics;
};

export async function refreshDashboard() {
  const previousDashboard = getDashboardCacheSnapshot();
  const notes: string[] = [
    "Flow Proxy basiert auf Preis, Volumen und Money-Flow-Formeln aus kostenlosen Quellen.",
    "Strategische Rotation ist als 3-6M-Ausblick geglaettet; stuendliche Refreshes sollen Heatmap und Drilldown aktualisieren, nicht die Kernthese staendig drehen.",
    "Das ist kein Ersatz fur echte ETF-NAV-Flows oder institutionelle Fund-Flow-Daten.",
    "Analyse-Tool, keine Anlageberatung."
  ];
  const providerWarnings: string[] = [];

  const equityBenchmarks = new Map<string, Awaited<ReturnType<typeof fetchEquityBenchmarkMetrics>>>();
  const benchmarkSymbolSets = new Set(
    EQUITY_BASKETS.map((basket) => (basket.benchmarkSymbols ?? ["SPY"]).join(","))
  );

  await Promise.all(
    Array.from(benchmarkSymbolSets).map(async (key) => {
      equityBenchmarks.set(key, await fetchEquityBenchmarkMetrics(key.split(",")));
    })
  );

  let cryptoBenchmark: Awaited<ReturnType<typeof fetchCryptoBenchmarkMetrics>> | undefined;
  try {
    cryptoBenchmark = await fetchCryptoBenchmarkMetrics();
  } catch (error) {
    providerWarnings.push(`Crypto Benchmark teilweise nicht verfugbar: ${readError(error)}`);
  }

  const results = await Promise.all(
    ALL_BASKETS.map(async (basket) => {
      try {
        const live =
          basket.assetClass === "crypto"
            ? await fetchCryptoBasketMetrics(basket)
            : await fetchEquityBasketMetrics(basket);
        const benchmark =
          basket.assetClass === "crypto"
            ? cryptoBenchmark
            : equityBenchmarks.get((basket.benchmarkSymbols ?? ["SPY"]).join(","));
        const scores = calculateCompositeScores(live.metrics, benchmark);
        const result: SectorResult = {
          id: basket.id,
          name: basket.name,
          kind: basket.kind,
          assetClass: basket.assetClass,
          group: basket.group,
          description: basket.description,
          status: classifyStatus(scores),
          representativeAssets: live.representativeAssets,
          assetBreakdown: buildAssetBreakdown(live.assetMetrics, benchmark, live.dataQuality),
          evidence: makeEvidence(scores),
          sparkline: live.metrics.sparkline,
          dataQuality: live.dataQuality,
          ...scores
        };

        if (live.warning) {
          providerWarnings.push(live.warning);
        }

        return result;
      } catch (error) {
        providerWarnings.push(`${basket.name}: Free-API-Refresh fehlgeschlagen (${readError(error)}).`);
        return makeFallbackResultForBasket(basket.id);
      }
    })
  );

  const validResults = results.filter((result): result is SectorResult => Boolean(result));
  const sectors = validResults.filter((result) => result.kind === "sector");
  const themes = validResults.filter((result) => result.kind === "theme");
  const liveCount = validResults.filter((result) => result.dataQuality === "live").length;
  const partialCount = validResults.filter((result) => result.dataQuality === "partial").length;
  const fallbackCount = validResults.filter((result) => result.dataQuality === "fallback").length;
  const source = liveCount + partialCount === 0 ? "fallback" : partialCount > 0 || liveCount < validResults.length ? "partial" : "live";
  const dataTrust = createDataTrustSummary(validResults, liveCount, partialCount, fallbackCount, providerWarnings);
  notes.unshift(
    fallbackCount === 0 && partialCount === 0
      ? `Coverage optimal: ${liveCount}/${validResults.length} Baskets live aus Free-API-Daten.`
      : `Coverage: ${liveCount}/${validResults.length} Baskets live, ${partialCount} partial, ${fallbackCount} fallback.`
  );

  if (providerWarnings.length) {
    notes.push(...providerWarnings.slice(0, 6));
    if (providerWarnings.length > 6) {
      notes.push(`${providerWarnings.length - 6} weitere Provider-Hinweise wurden zusammengefasst.`);
    }
  }

  const dashboard: DashboardResponse = {
    lastUpdated: new Date().toISOString(),
    source,
    sectors,
    themes,
    rotationSuggestions: createRotationSuggestions(validResults, previousDashboard?.rotationSuggestions),
    marketRegime: createMarketRegime(validResults),
    dataTrust,
    dataQualityNotes: notes
  };

  return setDashboardCache(dashboard);
}

function createRotationSuggestions(results: SectorResult[], previousSuggestions: RotationSuggestion[] = []): RotationSuggestion[] {
  const previousById = new Map(previousSuggestions.map((suggestion, index) => [suggestion.id, { suggestion, index }]));

  return results
    .map((result) => ({
      result,
      profile: createRotationCandidateProfile(result),
      previous: previousById.get(result.id)
    }))
    .filter(({ result, previous }) =>
      isConfirmedNextRotationCandidate(result) || (previous !== undefined && isStrategicRotationHoldCandidate(result))
    )
    .sort((a, b) => stableRotationScore(b.profile.score, b.previous?.index) - stableRotationScore(a.profile.score, a.previous?.index))
    .slice(0, 6)
    .map(({ result, profile, previous }) => {
      const stability = createSuggestionStability(result, profile, previous?.suggestion, previous?.index);

      return {
        id: result.id,
        name: result.name,
        score: profile.score,
        thesis: rotationThesis(result, profile, previous?.index),
        risk: rotationRiskText(result, profile),
        evidence: [...result.evidence, ...makeRotationProfileEvidence(result)],
        representativeAssets: result.representativeAssets,
        stability
      };
    });
}

function rotationThesis(result: SectorResult, profile: ReturnType<typeof createRotationCandidateProfile>, previousIndex?: number) {
  const improvingAfterWeakness = result.return1m > 0 && result.return3m < Math.max(result.return1m * 2, 12);

  if (previousIndex !== undefined && !isConfirmedNextRotationCandidate(result)) {
    return "Bestehende 3-6M-Rotationsthese bleibt auf Watch, weil das Setup noch intakt ist und nicht nur wegen eines stuendlichen Snapshots herausfaellt.";
  }

  if (profile.stabilityScore >= 64) {
    return "Strategisches Rotations-Setup: 3M/6M-Struktur, Relative Strength und Basket-Breite passen besser zusammen als ein reiner Kurzfrist-Spike.";
  }

  if (profile.participationScore >= 62) {
    return "Rotations-Setup mit breiterer Participation: mehrere Werte im Basket ziehen mit, nicht nur ein einzelner Leader.";
  }

  if (improvingAfterWeakness) {
    return "3-6M-Setup mit frischer 1M-Bestaetigung, aber ohne extreme 3M-/6M-Ueberhitzung.";
  }

  return "Setup liest konstruktiv, weil mittlere Timeframes und Risiko zusammenpassen, nicht nur die letzte Woche.";
}

function stableRotationScore(score: number, previousIndex?: number) {
  if (previousIndex === undefined) {
    return score;
  }

  return score + Math.max(0, 5 - previousIndex);
}

function createSuggestionStability(
  result: SectorResult,
  profile: ReturnType<typeof createRotationCandidateProfile>,
  previous?: RotationSuggestion,
  previousIndex?: number
): RotationSuggestion["stability"] {
  const previousScore = previous?.score ?? profile.score;
  const scoreDelta = round(profile.score - previousScore);
  const refreshes = previous ? Math.min((previous.stability?.refreshes ?? 1) + 1, 20) : 1;
  const trend =
    previous === undefined
      ? "new"
      : scoreDelta >= 2
        ? "improving"
        : scoreDelta <= -2
          ? "cooling"
          : "stable";
  const confidence = clampScore(
    profile.stabilityScore * 0.35 +
      profile.participationScore * 0.22 +
      profile.confirmationScore * 0.16 +
      (100 - result.outflowRisk) * 0.13 +
      Math.min(refreshes, 8) * 2.2 -
      profile.qualityPenalty * 1.2 -
      Math.max(0, result.return1m - 18) * 0.28
  );

  return {
    refreshes,
    previousRank: previousIndex === undefined ? undefined : previousIndex + 1,
    trend,
    confidence,
    scoreDelta
  };
}

function createDataTrustSummary(
  results: SectorResult[],
  live: number,
  partial: number,
  fallback: number,
  providerWarnings: string[]
): DashboardResponse["dataTrust"] {
  const total = Math.max(results.length, 1);
  const coveragePct = round(((live + partial * 0.65) / total) * 100);
  const fallbackDrag = (fallback / total) * 28;
  const warningDrag = Math.min(providerWarnings.length, 8) * 2.2;
  const universeBonus = Math.min(results.length, 80) * 0.08;
  const score = clampScore(coveragePct * 0.78 + universeBonus + 18 - fallbackDrag - warningDrag);
  const label =
    score >= 88
      ? "Research Grade"
      : score >= 74
        ? "Starke Free-Data-Basis"
        : score >= 58
          ? "Solider Proxy Mode"
          : score >= 38
            ? "Gemischte Abdeckung"
            : "Demo/Fallback";
  const notes = [
    `${coveragePct}% gewichtete Coverage aus ${live} live, ${partial} partial und ${fallback} fallback Baskets.`,
    fallback === 0
      ? "Keine Basket-Fallbacks im aktuellen Snapshot."
      : `${fallback} Baskets nutzen Fallbacks und sollten im Drilldown gegengeprueft werden.`,
    providerWarnings.length
      ? `${providerWarnings.length} Provider-Hinweise beeinflussen den Trust Score.`
      : "Keine Provider-Hinweise im aktuellen Refresh."
  ];

  return {
    score,
    label,
    coveragePct,
    live,
    partial,
    fallback,
    notes
  };
}

function rotationRiskText(result: SectorResult, profile: ReturnType<typeof createRotationCandidateProfile>) {
  if (profile.stabilityScore < 50) {
    return "Signal ist noch instabil. Fuer eine 3-6M-These sollte es mehrere Refreshes halten und nicht nur von 1W/24h-Bewegung kommen.";
  }

  if (profile.narrowingRisk >= 58) {
    return "Leadership ist noch eng. Besser wird das Signal, wenn mehr Einzelwerte im Basket 1M-Staerke und Relative Strength zeigen.";
  }

  if (result.outflowRisk > 48) {
    return "Noch erhoehtes Rueckschlagrisiko; Signal braucht Follow-through im Volumen und keinen Rueckfall unter die kurze Staerke.";
  }

  return "Hauptrisiko ist, dass die Rotation nicht bestaetigt wird und der Basket in seine alte Range zurueckfaellt.";
}

function createMarketRegime(results: SectorResult[]) {
  const flow = average(results.map((result) => result.flowProxyScore));
  const momentum = average(results.map((result) => result.momentumScore));
  const outflow = average(results.map((result) => result.outflowRisk));
  const rotationBreadth = results.filter((result) => result.rotationScore >= 60).length / Math.max(results.length, 1);

  if (flow >= 58 && momentum >= 58 && rotationBreadth > 0.38) {
    return {
      label: "Risk-On Rotation",
      confidence: round((flow + momentum) / 2),
      summary: "Breite Flow-Proxies und Momentum lesen konstruktiv; mehrere Themes zeigen Follow-through."
    };
  }

  if (outflow >= 57) {
    return {
      label: "Defensiver Abfluss",
      confidence: round(outflow),
      summary: "Outflow-Risiko ist breit genug, dass Cash/Defensives gegenueber Beta priorisiert werden koennte."
    };
  }

  return {
    label: "Selektive Rotation",
    confidence: round(52 + rotationBreadth * 35),
    summary: "Kein eindeutiger All-in-Regimewechsel; das Dashboard priorisiert einzelne Sektoren mit frischem Flow Proxy."
  };
}

function makeFallbackResultForBasket(id: string) {
  const basket = [...EQUITY_BASKETS, ...CRYPTO_BASKETS].find((item) => item.id === id);
  if (!basket) {
    return null;
  }

  const metrics: RawAssetMetrics = {
    flowProxy: 50,
    return1w: 0,
    return1m: 0,
    return3m: 0,
    return6m: 0,
    volumeTrend: 0,
    sparkline: []
  };
  const scores = calculateCompositeScores(metrics);

  return {
    id: basket.id,
    name: basket.name,
    kind: basket.kind,
    assetClass: basket.assetClass,
    group: basket.group,
    description: basket.description,
    status: classifyStatus(scores),
    representativeAssets: basket.symbols ?? basket.coingeckoHints ?? [],
    assetBreakdown: createFallbackAssetBreakdown(basket.symbols ?? basket.coingeckoCoinIds ?? basket.coingeckoHints ?? [], scores),
    evidence: makeEvidence(scores),
    sparkline: [],
    dataQuality: "fallback" as const,
    ...scores
  };
}

function buildAssetBreakdown(
  assets: RawBasketAssetMetrics[] | undefined,
  benchmark: Pick<RawAssetMetrics, "return1w" | "return1m" | "return3m" | "return6m"> | undefined,
  dataQuality: SectorResult["dataQuality"]
): AssetBreakdown[] {
  return (assets ?? [])
    .map((asset) => ({
      symbol: asset.symbol,
      name: asset.name,
      role: asset.role,
      sparkline: asset.metrics.sparkline,
      dataQuality,
      ...calculateCompositeScores(asset.metrics, benchmark)
    }))
    .sort((a, b) => assetDrilldownRank(b) - assetDrilldownRank(a));
}

function createFallbackAssetBreakdown(symbols: string[], basketScores: SectorResult | ReturnType<typeof calculateCompositeScores>): AssetBreakdown[] {
  return symbols.slice(0, 40).map((symbol, index) => {
    const bias = ((index % 5) - 2) * 2.4;
    const trendBias = ((index % 4) - 1.5) * 1.8;

    return {
      symbol,
      name: symbol,
      role: symbol.endsWith("USDT") ? "Pair" : "Stock",
      dataQuality: "fallback",
      flowProxyScore: clampScore(basketScores.flowProxyScore + bias),
      momentumScore: clampScore(basketScores.momentumScore + bias + trendBias),
      relativeStrengthScore: clampScore(basketScores.relativeStrengthScore + bias),
      outflowRisk: clampScore(basketScores.outflowRisk - bias),
      rotationScore: clampScore(basketScores.rotationScore + trendBias),
      return1w: round(basketScores.return1w + trendBias * 0.12),
      return1m: round(basketScores.return1m + trendBias * 0.42),
      return3m: round(basketScores.return3m + bias * 0.7),
      return6m: round(basketScores.return6m + bias * 1.1),
      volumeTrend: round(basketScores.volumeTrend + trendBias),
      sparkline: []
    };
  });
}

function assetDrilldownRank(asset: Pick<AssetBreakdown, "flowProxyScore" | "momentumScore" | "relativeStrengthScore" | "rotationScore" | "outflowRisk">) {
  return (
    asset.flowProxyScore * 0.24 +
    asset.momentumScore * 0.24 +
    asset.relativeStrengthScore * 0.2 +
    asset.rotationScore * 0.2 +
    (100 - asset.outflowRisk) * 0.12
  );
}

function clampScore(value: number) {
  return round(Math.max(0, Math.min(100, value)));
}

function readError(error: unknown) {
  return error instanceof Error ? error.message : "Unbekannter Fehler";
}
