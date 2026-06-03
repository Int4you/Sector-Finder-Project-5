export type AssetClass = "equity" | "crypto";
export type BasketKind = "sector" | "theme";
export type SignalTone = "positive" | "negative" | "neutral" | "warning";
export type DataQuality = "live" | "partial" | "fallback";
export type AssetDrilldownRole = "ETF" | "Stock" | "Pair" | "Coin" | "Token";

export interface BasketDefinition {
  id: string;
  name: string;
  kind: BasketKind;
  assetClass: AssetClass;
  group: string;
  description: string;
  symbols?: string[];
  benchmarkSymbols?: string[];
  coingeckoHints?: string[];
  coingeckoCategoryIds?: string[];
  coingeckoCoinIds?: string[];
}

export interface PricePoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ScoreEvidence {
  label: string;
  value: string;
  tone: SignalTone;
}

export interface ScoreMetrics {
  flowProxyScore: number;
  momentumScore: number;
  relativeStrengthScore: number;
  outflowRisk: number;
  rotationScore: number;
  return1w: number;
  return1m: number;
  return3m: number;
  return6m: number;
  volumeTrend: number;
}

export interface AssetBreakdown extends ScoreMetrics {
  symbol: string;
  name: string;
  role: AssetDrilldownRole;
  sparkline: number[];
  dataQuality: DataQuality;
}

export interface SectorResult extends ScoreMetrics {
  id: string;
  name: string;
  kind: BasketKind;
  assetClass: AssetClass;
  group: string;
  description: string;
  status: "Inflow Proxy" | "Outflow Proxy" | "Rotation Watch" | "Neutral";
  representativeAssets: string[];
  assetBreakdown: AssetBreakdown[];
  evidence: ScoreEvidence[];
  sparkline: number[];
  dataQuality: DataQuality;
}

export interface RotationSuggestion {
  id: string;
  name: string;
  score: number;
  thesis: string;
  risk: string;
  evidence: ScoreEvidence[];
  representativeAssets: string[];
  stability: {
    refreshes: number;
    previousRank?: number;
    trend: "new" | "stable" | "improving" | "cooling";
    confidence: number;
    scoreDelta: number;
  };
}

export interface MarketRegime {
  label: string;
  confidence: number;
  summary: string;
}

export interface DataTrustSummary {
  score: number;
  label: string;
  coveragePct: number;
  live: number;
  partial: number;
  fallback: number;
  notes: string[];
}

export interface DashboardResponse {
  lastUpdated: string;
  source: "fallback" | "live" | "partial";
  sectors: SectorResult[];
  themes: SectorResult[];
  rotationSuggestions: RotationSuggestion[];
  marketRegime: MarketRegime;
  dataTrust: DataTrustSummary;
  dataQualityNotes: string[];
}
