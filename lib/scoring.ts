import type { PricePoint, ScoreEvidence, ScoreMetrics } from "@/lib/types";
import { average, clamp, pctChange, round } from "@/lib/math";

export interface RawAssetMetrics {
  flowProxy: number;
  return1w: number;
  return1m: number;
  return3m: number;
  return6m: number;
  volumeTrend: number;
  sparkline: number[];
}

export function calculateAssetMetrics(points: PricePoint[]): RawAssetMetrics {
  const ordered = points
    .filter((point) => point.close > 0 && point.high >= point.low)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (ordered.length < 30) {
    return {
      flowProxy: 50,
      return1w: 0,
      return1m: 0,
      return3m: 0,
      return6m: 0,
      volumeTrend: 0,
      sparkline: ordered.slice(-30).map((point) => point.close)
    };
  }

  const last = ordered.at(-1);
  if (!last) {
    throw new Error("Missing latest price point.");
  }

  const closeAt = (daysBack: number) => ordered[Math.max(0, ordered.length - 1 - daysBack)]?.close ?? last.close;
  const return1w = pctChange(last.close, closeAt(5));
  const return1m = pctChange(last.close, closeAt(21));
  const return3m = pctChange(last.close, closeAt(63));
  const return6m = pctChange(last.close, closeAt(126));

  const recent = ordered.slice(-21);
  const moneyFlowVolume = recent.reduce((sum, point) => {
    const range = point.high - point.low;
    if (range <= 0 || point.volume <= 0) {
      return sum;
    }

    const multiplier = ((point.close - point.low) - (point.high - point.close)) / range;
    return sum + multiplier * point.volume;
  }, 0);
  const volumeSum = recent.reduce((sum, point) => sum + Math.max(0, point.volume), 0);
  const chaikin = volumeSum > 0 ? moneyFlowVolume / volumeSum : 0;

  const last10Volume = average(ordered.slice(-10).map((point) => point.volume));
  const prior40Volume = average(ordered.slice(-50, -10).map((point) => point.volume));
  const volumeTrend = prior40Volume > 0 ? ((last10Volume / prior40Volume) - 1) * 100 : 0;

  return {
    flowProxy: clamp(50 + chaikin * 92 + volumeTrend * 0.18),
    return1w,
    return1m,
    return3m,
    return6m,
    volumeTrend,
    sparkline: ordered.slice(-34).map((point) => point.close)
  };
}

export function calculateCompositeScores(
  metrics: RawAssetMetrics,
  benchmark?: Pick<RawAssetMetrics, "return1w" | "return1m" | "return3m" | "return6m">
): ScoreMetrics {
  const relative1w = metrics.return1w - (benchmark?.return1w ?? 0);
  const relative1m = metrics.return1m - (benchmark?.return1m ?? 0);
  const relative3m = metrics.return3m - (benchmark?.return3m ?? 0);
  const relative6m = metrics.return6m - (benchmark?.return6m ?? 0);
  const relativeStrengthScore = clamp(50 + relative1w * 1.15 + relative1m * 2.25 + relative3m * 0.75);
  const momentumScore = clamp(
    50 + metrics.return1w * 1.9 + metrics.return1m * 1.25 + metrics.return3m * 0.45 + metrics.return6m * 0.18
  );
  const freshInflectionScore = clamp(50 + (metrics.return1m - metrics.return3m / 3) * 2.35 + metrics.volumeTrend * 0.5);
  const timeframeShiftScore = clamp(
    50 +
      (metrics.return1m - metrics.return3m / 3) * 2.2 +
      (metrics.return1w - metrics.return1m / 4) * 1.35 +
      relative1w * 1.35 +
      relative1m * 1.25 -
      Math.max(0, relative3m) * 0.24 -
      Math.max(0, relative6m) * 0.08
  );
  const recoveryScore = clamp(
    50 +
      Math.max(0, metrics.return1m) * 1.7 +
      Math.max(0, -metrics.return3m) * 0.85 +
      metrics.volumeTrend * 0.45 -
      Math.max(0, metrics.return6m) * 0.08
  );
  const shortTermConfirmationScore = clamp(50 + metrics.return1w * 2 + metrics.return1m * 0.85 + metrics.volumeTrend * 0.35);

  const flowProxyScore = clamp(metrics.flowProxy);
  const extensionPenalty = calculateExtensionPenalty(metrics, momentumScore);
  const confirmationPenalty = calculateConfirmationPenalty(metrics, timeframeShiftScore);
  const rawRotationScore = clamp(
    flowProxyScore * 0.22 +
      relativeStrengthScore * 0.18 +
      freshInflectionScore * 0.19 +
      timeframeShiftScore * 0.17 +
      recoveryScore * 0.18 +
      shortTermConfirmationScore * 0.13 -
      extensionPenalty -
      confirmationPenalty
  );
  const rotationScore = Math.min(rawRotationScore, calculateRotationCap(metrics, momentumScore));
  const leaderWeakeningRisk = calculateLeaderWeakeningRisk(metrics, relativeStrengthScore);
  const outflowRisk = clamp(
    (100 - flowProxyScore) * 0.4 +
      (100 - relativeStrengthScore) * 0.28 +
      (100 - momentumScore) * 0.22 +
      leaderWeakeningRisk
  );

  return {
    flowProxyScore: round(flowProxyScore),
    momentumScore: round(momentumScore),
    relativeStrengthScore: round(relativeStrengthScore),
    outflowRisk: round(outflowRisk),
    rotationScore: round(rotationScore),
    return1w: round(metrics.return1w),
    return1m: round(metrics.return1m),
    return3m: round(metrics.return3m),
    return6m: round(metrics.return6m),
    volumeTrend: round(metrics.volumeTrend)
  };
}

export function calculateExtensionPenalty(metrics: RawAssetMetrics, momentumScore: number) {
  const oneMonthPenalty = Math.max(0, metrics.return1m - 14) * 1.45;
  const threeMonthPenalty = Math.max(0, metrics.return3m - 24) * 1.25;
  const sixMonthPenalty = Math.max(0, metrics.return6m - 42) * 0.55;
  const momentumPenalty = Math.max(0, momentumScore - 80) * 0.7;
  const crowdedLeadershipPenalty =
    metrics.return3m > 32 && metrics.return1m > 8 && momentumScore > 76
      ? Math.min(16, (metrics.return3m - 32) * 0.55 + (momentumScore - 76) * 0.35)
      : 0;

  return clamp(oneMonthPenalty + threeMonthPenalty + sixMonthPenalty + momentumPenalty + crowdedLeadershipPenalty, 0, 34);
}

function calculateConfirmationPenalty(metrics: RawAssetMetrics, timeframeShiftScore: number) {
  const noWeeklyFollowThrough = metrics.return1w < -1 ? Math.min(10, Math.abs(metrics.return1w) * 2.1) : 0;
  const noMonthlyFollowThrough = metrics.return1m <= 0 ? Math.min(12, Math.abs(metrics.return1m) * 1.4 + 4) : 0;
  const weakVolume = metrics.volumeTrend < -6 ? Math.min(8, Math.abs(metrics.volumeTrend) * 0.35) : 0;
  const earlyWithoutShift = timeframeShiftScore < 48 ? (48 - timeframeShiftScore) * 0.45 : 0;

  return clamp(noWeeklyFollowThrough + noMonthlyFollowThrough + weakVolume + earlyWithoutShift, 0, 22);
}

function calculateLeaderWeakeningRisk(metrics: RawAssetMetrics, relativeStrengthScore: number) {
  const wasLeader = Math.max(0, metrics.return3m - 22) * 0.5 + Math.max(0, metrics.return6m - 42) * 0.22;
  const shortTermFading = Math.max(0, -metrics.return1w) * 2.2 + Math.max(0, metrics.return3m / 3 - metrics.return1m) * 0.55;
  const flowFading = Math.max(0, -metrics.volumeTrend) * 0.18 + Math.max(0, 50 - relativeStrengthScore) * 0.2;

  return clamp(wasLeader + shortTermFading + flowFading, 0, 24);
}

function calculateRotationCap(metrics: RawAssetMetrics, momentumScore: number) {
  let cap = 100;

  if (metrics.return1m > 18 && metrics.return3m > 24) {
    cap = Math.min(cap, 62);
  }

  if (metrics.return1m > 28 || metrics.return3m > 38 || metrics.return6m > 55 || momentumScore >= 92) {
    cap = Math.min(cap, 56);
  }

  if (metrics.return1m > 38 && metrics.return3m > 45) {
    cap = Math.min(cap, 52);
  }

  return cap;
}

export function makeEvidence(metrics: ScoreMetrics): ScoreEvidence[] {
  const evidence: ScoreEvidence[] = [
    {
      label: "Flow Proxy",
      value: `${metrics.flowProxyScore}/100`,
      tone: metrics.flowProxyScore >= 62 ? "positive" : metrics.flowProxyScore <= 42 ? "negative" : "neutral"
    },
    {
      label: "1M Relative",
      value: `${metrics.relativeStrengthScore}/100`,
      tone: metrics.relativeStrengthScore >= 60 ? "positive" : metrics.relativeStrengthScore <= 42 ? "negative" : "neutral"
    },
    {
      label: "Momentum",
      value: `${metrics.momentumScore}/100`,
      tone: metrics.momentumScore >= 60 ? "positive" : metrics.momentumScore <= 42 ? "negative" : "neutral"
    },
    {
      label: "Volumen-Trend",
      value: `${metrics.volumeTrend > 0 ? "+" : ""}${metrics.volumeTrend}%`,
      tone: metrics.volumeTrend >= 8 ? "positive" : metrics.volumeTrend <= -8 ? "negative" : "neutral"
    }
  ];

  if (metrics.return1m >= 18 || metrics.return3m >= 32 || metrics.return6m >= 58) {
    evidence.push({
      label: "Extension",
      value: `3M ${metrics.return3m > 0 ? "+" : ""}${metrics.return3m}%`,
      tone: "warning"
    });
  }

  return evidence;
}

export function classifyStatus(metrics: ScoreMetrics) {
  if (metrics.outflowRisk >= 62) {
    return "Outflow Proxy" as const;
  }

  if (metrics.rotationScore >= 64 && metrics.momentumScore < 82) {
    return "Rotation Watch" as const;
  }

  if (metrics.flowProxyScore >= 61 && metrics.relativeStrengthScore >= 55) {
    return "Inflow Proxy" as const;
  }

  return "Neutral" as const;
}
