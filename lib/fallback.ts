import { ALL_BASKETS } from "@/lib/baskets";
import {
  createRotationCandidateProfile,
  isConfirmedNextRotationCandidate,
  makeRotationProfileEvidence
} from "@/lib/rotation-logic";
import type { AssetBreakdown, DashboardResponse, SectorResult, SignalTone } from "@/lib/types";

type FallbackSectorResult = Omit<SectorResult, "assetBreakdown">;

const baseResults: FallbackSectorResult[] = [
  {
    id: "technology",
    name: "Technology",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Large-cap software, platforms, hardware und broad tech exposure.",
    status: "Inflow Proxy",
    representativeAssets: ["XLK", "VGT", "QQQ"],
    dataQuality: "fallback",
    flowProxyScore: 68.4,
    momentumScore: 72.1,
    relativeStrengthScore: 63.8,
    outflowRisk: 31.6,
    rotationScore: 67.5,
    return1w: 1.8,
    return1m: 5.4,
    return3m: 12.7,
    return6m: 19.4,
    volumeTrend: 9.6,
    sparkline: [0, 1.1, 0.7, 1.9, 2.8, 3.1, 4.4, 4.1, 5.8, 6.2],
    evidence: [
      { label: "Flow Proxy", value: "68.4/100", tone: "positive" },
      { label: "1M Relative", value: "63.8/100", tone: "positive" },
      { label: "Momentum", value: "72.1/100", tone: "positive" },
      { label: "Volumen-Trend", value: "+9.6%", tone: "positive" }
    ]
  },
  {
    id: "healthcare",
    name: "Healthcare",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Healthcare services, pharma, medical devices und defensive growth.",
    status: "Rotation Watch",
    representativeAssets: ["XLV", "VHT", "IYH"],
    dataQuality: "fallback",
    flowProxyScore: 61.2,
    momentumScore: 55.8,
    relativeStrengthScore: 59.9,
    outflowRisk: 40.8,
    rotationScore: 63.2,
    return1w: 1.1,
    return1m: 2.2,
    return3m: -1.4,
    return6m: 4.6,
    volumeTrend: 14.1,
    sparkline: [0, -0.6, -1.1, -0.7, 0.2, 0.5, 1.1, 1.6, 2.4, 3.2],
    evidence: [
      { label: "Flow Proxy", value: "61.2/100", tone: "neutral" },
      { label: "1M Relative", value: "59.9/100", tone: "neutral" },
      { label: "Momentum", value: "55.8/100", tone: "neutral" },
      { label: "Volumen-Trend", value: "+14.1%", tone: "positive" }
    ]
  },
  {
    id: "energy",
    name: "Energy",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Oil, gas, services und commodity-linked cash flow.",
    status: "Outflow Proxy",
    representativeAssets: ["XLE", "VDE", "OIH"],
    dataQuality: "fallback",
    flowProxyScore: 37.9,
    momentumScore: 41.8,
    relativeStrengthScore: 39.2,
    outflowRisk: 60.8,
    rotationScore: 42.4,
    return1w: -1.4,
    return1m: -3.8,
    return3m: -7.3,
    return6m: 2.2,
    volumeTrend: -11.7,
    sparkline: [0, -0.8, -1.6, -1.2, -2.9, -3.6, -4.1, -4.7, -5.8, -6.4],
    evidence: [
      { label: "Flow Proxy", value: "37.9/100", tone: "negative" },
      { label: "1M Relative", value: "39.2/100", tone: "negative" },
      { label: "Momentum", value: "41.8/100", tone: "negative" },
      { label: "Volumen-Trend", value: "-11.7%", tone: "negative" }
    ]
  }
];

const themeResults: FallbackSectorResult[] = [
  {
    id: "peptides",
    name: "Peptides & Metabolic Health",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "GLP-1, metabolic disease, peptide platforms und obesity therapeutics.",
    status: "Inflow Proxy",
    representativeAssets: ["LLY", "NVO", "VKTX", "GPCR", "ALT"],
    dataQuality: "fallback",
    flowProxyScore: 73.6,
    momentumScore: 76.4,
    relativeStrengthScore: 69.3,
    outflowRisk: 27.5,
    rotationScore: 71.9,
    return1w: 2.6,
    return1m: 7.9,
    return3m: 14.6,
    return6m: 27.4,
    volumeTrend: 18.2,
    sparkline: [0, 0.8, 2.1, 2.8, 4.3, 5.1, 6.8, 8.6, 9.2, 10.1],
    evidence: [
      { label: "Flow Proxy", value: "73.6/100", tone: "positive" },
      { label: "1M Relative", value: "69.3/100", tone: "positive" },
      { label: "Momentum", value: "76.4/100", tone: "positive" },
      { label: "Volumen-Trend", value: "+18.2%", tone: "positive" }
    ]
  },
  {
    id: "space",
    name: "Space Economy",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Satellites, launch, defense aerospace und orbital infrastructure.",
    status: "Rotation Watch",
    representativeAssets: ["UFO", "ROKT", "ITA"],
    dataQuality: "fallback",
    flowProxyScore: 64.9,
    momentumScore: 53.7,
    relativeStrengthScore: 61.6,
    outflowRisk: 39.3,
    rotationScore: 64.4,
    return1w: 2.2,
    return1m: 3.4,
    return3m: -2.8,
    return6m: 3.1,
    volumeTrend: 22.8,
    sparkline: [0, -1.2, -2.4, -1.8, -0.9, -0.1, 0.8, 2.2, 3.6, 4.8],
    evidence: [
      { label: "Flow Proxy", value: "64.9/100", tone: "positive" },
      { label: "1M Relative", value: "61.6/100", tone: "positive" },
      { label: "Momentum", value: "53.7/100", tone: "neutral" },
      { label: "Volumen-Trend", value: "+22.8%", tone: "positive" }
    ]
  },
  {
    id: "clean-energy",
    name: "Clean Energy",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Solar, wind, grid hardware und energy transition beta.",
    status: "Outflow Proxy",
    representativeAssets: ["ICLN", "TAN", "QCLN"],
    dataQuality: "fallback",
    flowProxyScore: 34.5,
    momentumScore: 36.9,
    relativeStrengthScore: 33.7,
    outflowRisk: 65.1,
    rotationScore: 37.8,
    return1w: -2.5,
    return1m: -7.6,
    return3m: -13.1,
    return6m: -21.4,
    volumeTrend: -15.4,
    sparkline: [0, -1.3, -2.8, -3.4, -4.7, -5.1, -6.9, -8.4, -9.8, -11.5],
    evidence: [
      { label: "Flow Proxy", value: "34.5/100", tone: "negative" },
      { label: "1M Relative", value: "33.7/100", tone: "negative" },
      { label: "Momentum", value: "36.9/100", tone: "negative" },
      { label: "Volumen-Trend", value: "-15.4%", tone: "negative" }
    ]
  }
];

type FallbackProfile = Pick<
  SectorResult,
  | "flowProxyScore"
  | "momentumScore"
  | "relativeStrengthScore"
  | "outflowRisk"
  | "rotationScore"
  | "return1w"
  | "return1m"
  | "return3m"
  | "return6m"
  | "volumeTrend"
>;

const fallbackProfiles: Record<string, FallbackProfile> = {
  financials: {
    flowProxyScore: 52.8,
    momentumScore: 49.7,
    relativeStrengthScore: 48.9,
    outflowRisk: 51.6,
    rotationScore: 50.4,
    return1w: -0.3,
    return1m: 0.6,
    return3m: 2.8,
    return6m: 7.1,
    volumeTrend: 2.6
  },
  industrials: {
    flowProxyScore: 58.4,
    momentumScore: 61.6,
    relativeStrengthScore: 56.9,
    outflowRisk: 42.1,
    rotationScore: 59.7,
    return1w: 0.9,
    return1m: 3.1,
    return3m: 6.8,
    return6m: 11.9,
    volumeTrend: 7.4
  },
  "consumer-discretionary": {
    flowProxyScore: 44.6,
    momentumScore: 47.2,
    relativeStrengthScore: 43.8,
    outflowRisk: 56.3,
    rotationScore: 45.8,
    return1w: -0.9,
    return1m: -1.8,
    return3m: 1.3,
    return6m: 5.2,
    volumeTrend: -4.8
  },
  utilities: {
    flowProxyScore: 57.1,
    momentumScore: 50.8,
    relativeStrengthScore: 54.2,
    outflowRisk: 43.7,
    rotationScore: 55.6,
    return1w: 0.4,
    return1m: 1.7,
    return3m: 3.9,
    return6m: 6.4,
    volumeTrend: 5.2
  },
  semiconductors: {
    flowProxyScore: 68.4,
    momentumScore: 96.5,
    relativeStrengthScore: 82.7,
    outflowRisk: 35.8,
    rotationScore: 55.2,
    return1w: 5.6,
    return1m: 31.8,
    return3m: 56.4,
    return6m: 88.9,
    volumeTrend: 14.1
  },
  biotech: {
    flowProxyScore: 55.2,
    momentumScore: 45.9,
    relativeStrengthScore: 51.4,
    outflowRisk: 49.8,
    rotationScore: 58.8,
    return1w: 1.4,
    return1m: 1.9,
    return3m: -4.6,
    return6m: -2.1,
    volumeTrend: 16.6
  },
  cybersecurity: {
    flowProxyScore: 62.3,
    momentumScore: 65.7,
    relativeStrengthScore: 60.9,
    outflowRisk: 38.2,
    rotationScore: 63.9,
    return1w: 1.2,
    return1m: 4.1,
    return3m: 9.7,
    return6m: 15.5,
    volumeTrend: 8.8
  },
  uranium: {
    flowProxyScore: 59.8,
    momentumScore: 68.3,
    relativeStrengthScore: 57.6,
    outflowRisk: 46.9,
    rotationScore: 62.1,
    return1w: 3.6,
    return1m: 5.7,
    return3m: 8.4,
    return6m: 18.8,
    volumeTrend: 11.5
  },
  "ai-infrastructure": {
    flowProxyScore: 65.5,
    momentumScore: 70.8,
    relativeStrengthScore: 66.1,
    outflowRisk: 34.2,
    rotationScore: 68.4,
    return1w: 1.9,
    return1m: 6.1,
    return3m: 13.2,
    return6m: 22.7,
    volumeTrend: 10.7
  },
  "crypto-layer-1": {
    flowProxyScore: 54.9,
    momentumScore: 59.5,
    relativeStrengthScore: 55.6,
    outflowRisk: 47.4,
    rotationScore: 57.9,
    return1w: 2.8,
    return1m: 4.6,
    return3m: 11.2,
    return6m: 31.7,
    volumeTrend: 6.9
  },
  "crypto-defi": {
    flowProxyScore: 48.1,
    momentumScore: 52.4,
    relativeStrengthScore: 47.3,
    outflowRisk: 54.6,
    rotationScore: 50.9,
    return1w: -1.1,
    return1m: 2.4,
    return3m: 6.7,
    return6m: 19.4,
    volumeTrend: 3.8
  },
  "crypto-ai": {
    flowProxyScore: 63.1,
    momentumScore: 72.8,
    relativeStrengthScore: 64.4,
    outflowRisk: 40.7,
    rotationScore: 66.2,
    return1w: 4.3,
    return1m: 9.8,
    return3m: 18.7,
    return6m: 46.5,
    volumeTrend: 19.1
  }
};

export function createFallbackDashboard(): DashboardResponse {
  const curatedResults = [...baseResults, ...themeResults];
  const curatedById = new Map(curatedResults.map((result) => [result.id, result]));
  const allResults = ALL_BASKETS.map((basket) => {
    const curated = curatedById.get(basket.id);
    return curated ? withFallbackAssetBreakdown(curated) : createGeneratedFallbackResult(basket.id);
  });
  const sectors = allResults.filter((result) => result.kind === "sector");
  const themes = allResults.filter((result) => result.kind === "theme");

  return {
    lastUpdated: new Date().toISOString(),
    source: "fallback",
    sectors,
    themes,
    rotationSuggestions: [...sectors, ...themes]
      .map((item) => ({
        item,
        profile: createRotationCandidateProfile(item)
      }))
      .filter(({ item }) => isConfirmedNextRotationCandidate(item))
      .sort((a, b) => b.profile.score - a.profile.score)
      .slice(0, 4)
      .map(({ item, profile }) => ({
        id: item.id,
        name: item.name,
        score: profile.score,
        thesis:
          profile.participationScore >= 62
            ? "Demo-Setup mit breiterer Basket-Participation: mehrere Werte ziehen mit, nicht nur ein einzelner Leader."
            : "Demo-Setup mit stabilerer 3-6M-Struktur, ohne als ueberdehnter Leader markiert zu werden.",
        risk:
          profile.narrowingRisk >= 58
            ? "Fallback-Daten dienen nur als Demo; zusaetzlich ist die Leadership im Basket noch eng."
            : "Fallback-Daten dienen nur als Demo, bis der Refresh echte Free-API-Daten zieht.",
        evidence: [...item.evidence, ...makeRotationProfileEvidence(item)],
        representativeAssets: item.representativeAssets,
        stability: {
          refreshes: 1,
          trend: "new" as const,
          confidence: Math.max(25, Math.min(68, profile.stabilityScore - 8)),
          scoreDelta: 0
        }
      })),
    marketRegime: {
      label: "Demo-Modus",
      confidence: 52,
      summary: "Druecke Daten aktualisieren, um kostenlose Live-Quellen zu ziehen und die Proxy-Scores neu zu berechnen."
    },
    dataTrust: {
      score: 24,
      label: "Demo/Fallback",
      coveragePct: 0,
      live: 0,
      partial: 0,
      fallback: allResults.length,
      notes: [
        "Noch kein Live-Refresh in dieser Server-Session.",
        "Alle Baskets nutzen Demo-Fallbacks, bis die Free-API-Provider erfolgreich geholt wurden.",
        "Refresh ist die Recovery-Aktion fuer echte Proxy-Signale."
      ]
    },
    dataQualityNotes: [
      "Noch kein Live-Refresh in dieser Server-Session.",
      "Kostenlose Quellen liefern Flow-Proxies, keine institutionellen ETF-NAV-Flows.",
      "Provider-Kette: Yahoo-kompatible Charts, Nasdaq/Stooq, Binance-OHLCV und CoinGecko-Fallback koennen durch Rate Limits oder einzelne Symbolausfaelle teilweise fehlen."
    ]
  };
}

function createGeneratedFallbackResult(id: string): SectorResult {
  const basket = ALL_BASKETS.find((item) => item.id === id);

  if (!basket) {
    throw new Error(`Missing fallback basket for ${id}`);
  }

  const profile = fallbackProfiles[id] ?? createSyntheticFallbackProfile(id);
  const status = getStatus(profile);

  return {
    id: basket.id,
    name: basket.name,
    kind: basket.kind,
    assetClass: basket.assetClass,
    group: basket.group,
    description: basket.description,
    status,
    representativeAssets: basket.symbols ?? basket.coingeckoCoinIds ?? basket.coingeckoHints ?? [],
    assetBreakdown: createFallbackAssetBreakdown(
      basket.symbols ?? basket.coingeckoCoinIds ?? basket.coingeckoHints ?? [],
      profile
    ),
    dataQuality: "fallback",
    ...profile,
    sparkline: makeSparkline(profile.return1m, profile.return3m),
    evidence: [
      { label: "Flow Proxy", value: `${profile.flowProxyScore}/100`, tone: scoreTone(profile.flowProxyScore) },
      { label: "1M Relative", value: `${profile.relativeStrengthScore}/100`, tone: scoreTone(profile.relativeStrengthScore) },
      { label: "Momentum", value: `${profile.momentumScore}/100`, tone: scoreTone(profile.momentumScore) },
      { label: "Volumen-Trend", value: `${profile.volumeTrend > 0 ? "+" : ""}${profile.volumeTrend}%`, tone: trendTone(profile.volumeTrend) }
    ]
  };
}

function withFallbackAssetBreakdown(result: FallbackSectorResult): SectorResult {
  const basket = ALL_BASKETS.find((item) => item.id === result.id);
  const representativeAssets = basket?.symbols ?? basket?.coingeckoCoinIds ?? basket?.coingeckoHints ?? result.representativeAssets;

  return {
    ...result,
    representativeAssets,
    assetBreakdown: createFallbackAssetBreakdown(representativeAssets, result)
  };
}

function createFallbackAssetBreakdown(symbols: string[], profile: FallbackProfile): AssetBreakdown[] {
  return symbols.slice(0, 40).map((symbol, index) => {
    const bias = ((index % 5) - 2) * 2.2;
    const trendBias = ((index % 4) - 1.5) * 1.6;

    return {
      symbol: formatFallbackSymbol(symbol),
      name: formatFallbackSymbol(symbol),
      role: fallbackAssetRole(symbol),
      dataQuality: "fallback",
      flowProxyScore: clampFallback(profile.flowProxyScore + bias),
      momentumScore: clampFallback(profile.momentumScore + bias + trendBias),
      relativeStrengthScore: clampFallback(profile.relativeStrengthScore + bias),
      outflowRisk: clampFallback(profile.outflowRisk - bias),
      rotationScore: clampFallback(profile.rotationScore + trendBias),
      return1w: Number((profile.return1w + trendBias * 0.12).toFixed(1)),
      return1m: Number((profile.return1m + trendBias * 0.42).toFixed(1)),
      return3m: Number((profile.return3m + bias * 0.7).toFixed(1)),
      return6m: Number((profile.return6m + bias * 1.1).toFixed(1)),
      volumeTrend: Number((profile.volumeTrend + trendBias).toFixed(1)),
      sparkline: []
    };
  });
}

function createSyntheticFallbackProfile(id: string): FallbackProfile {
  const hash = Array.from(id).reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 3), 0);
  const wave = (offset: number, range: number) => ((hash + offset * 97) % (range * 10)) / 10;
  const return1w = Number((wave(1, 42) / 10 - 1.8).toFixed(1));
  const return1m = Number((wave(2, 92) / 10 - 4.2).toFixed(1));
  const return3m = Number((return1m * 1.7 + wave(3, 70) / 10 - 3.2).toFixed(1));
  const return6m = Number((return3m * 1.45 + wave(4, 110) / 10 - 4.8).toFixed(1));
  const volumeTrend = Number((wave(5, 180) / 10 - 8.5).toFixed(1));
  const flowProxyScore = clampFallback(50 + return1m * 1.8 + volumeTrend * 0.65);
  const momentumScore = clampFallback(50 + return1w * 2 + return1m * 1.15 + return3m * 0.35 + return6m * 0.12);
  const relativeStrengthScore = clampFallback(50 + return1m * 1.9 + return3m * 0.45);
  const rotationScore = clampFallback(flowProxyScore * 0.36 + momentumScore * 0.2 + relativeStrengthScore * 0.28 + (50 + volumeTrend) * 0.16);
  const outflowRisk = clampFallback((100 - flowProxyScore) * 0.44 + (100 - relativeStrengthScore) * 0.31 + (100 - momentumScore) * 0.25);

  return {
    flowProxyScore,
    momentumScore,
    relativeStrengthScore,
    outflowRisk,
    rotationScore,
    return1w,
    return1m,
    return3m,
    return6m,
    volumeTrend
  };
}

function clampFallback(value: number) {
  return Number(Math.max(0, Math.min(100, value)).toFixed(1));
}

function getStatus(profile: FallbackProfile): SectorResult["status"] {
  if (profile.outflowRisk >= 58 || profile.flowProxyScore <= 42) {
    return "Outflow Proxy";
  }

  if (profile.flowProxyScore >= 62 && profile.outflowRisk <= 45) {
    return "Inflow Proxy";
  }

  if (profile.rotationScore >= 58) {
    return "Rotation Watch";
  }

  return "Neutral";
}

function makeSparkline(return1m: number, return3m: number) {
  return Array.from({ length: 10 }, (_, index) => {
    const progress = index / 9;
    const drift = return1m * progress;
    const curve = Math.sin(progress * Math.PI) * (return3m / 12);
    return Number((drift + curve).toFixed(1));
  });
}

function scoreTone(value: number): SignalTone {
  if (value >= 60) {
    return "positive";
  }

  if (value <= 45) {
    return "negative";
  }

  return "neutral";
}

function trendTone(value: number): SignalTone {
  if (value >= 6) {
    return "positive";
  }

  if (value <= -6) {
    return "negative";
  }

  return "neutral";
}

function formatFallbackSymbol(symbol: string) {
  return symbol.endsWith("USDT") ? symbol.replace(/USDT$/, "") : symbol.toUpperCase();
}

function fallbackAssetRole(symbol: string): AssetBreakdown["role"] {
  if (symbol.endsWith("USDT")) {
    return "Pair";
  }

  return symbol === symbol.toUpperCase() && symbol.length <= 5 ? "Stock" : "Token";
}
