import { average, clamp, round } from "@/lib/math";
import type { ScoreEvidence, SectorResult, SignalTone } from "@/lib/types";

export interface RotationCandidateProfile {
  score: number;
  strategicTrendScore: number;
  timeframeShiftScore: number;
  participationScore: number;
  confirmationScore: number;
  stabilityScore: number;
  positiveBreadthPct: number;
  rotationBreadthPct: number;
  narrowingRisk: number;
  overextensionPenalty: number;
  qualityPenalty: number;
}

export function createRotationCandidateProfile(item: SectorResult): RotationCandidateProfile {
  const strategicTrendScore = rotationStrategicTrendScore(item);
  const timeframeShiftScore = rotationTimeframeShiftScore(item);
  const participation = rotationParticipationProfile(item);
  const confirmationScore = rotationConfirmationScore(item);
  const stabilityScore = rotationStabilityScore(item, strategicTrendScore, participation.score);
  const overextensionPenalty = rotationOverextensionPenalty(item);
  const qualityPenalty = rotationQualityPenalty(item);
  const riskPenalty = Math.max(0, item.outflowRisk - 54) * 0.85;

  const score = clamp(
    strategicTrendScore * 0.25 +
      item.rotationScore * 0.16 +
      stabilityScore * 0.16 +
      participation.score * 0.18 +
      confirmationScore * 0.12 +
      timeframeShiftScore * 0.09 +
      item.flowProxyScore * 0.08 +
      (100 - item.outflowRisk) * 0.06 -
      overextensionPenalty -
      riskPenalty -
      qualityPenalty
  );

  return {
    score: round(score),
    strategicTrendScore: round(strategicTrendScore),
    timeframeShiftScore: round(timeframeShiftScore),
    participationScore: round(participation.score),
    confirmationScore: round(confirmationScore),
    stabilityScore: round(stabilityScore),
    positiveBreadthPct: round(participation.positiveBreadthPct),
    rotationBreadthPct: round(participation.rotationBreadthPct),
    narrowingRisk: round(participation.narrowingRisk),
    overextensionPenalty: round(overextensionPenalty),
    qualityPenalty: round(qualityPenalty)
  };
}

export function nextRotationCandidateScore(item: SectorResult) {
  return createRotationCandidateProfile(item).score;
}

export function isConfirmedNextRotationCandidate(item: SectorResult) {
  const profile = createRotationCandidateProfile(item);

  return (
    profile.score >= 60 &&
    profile.strategicTrendScore >= 52 &&
    profile.stabilityScore >= 50 &&
    profile.confirmationScore >= 48 &&
    profile.participationScore >= 44 &&
    item.outflowRisk < 58 &&
    !isOverextendedForNextRotation(item)
  );
}

export function isStrategicRotationHoldCandidate(item: SectorResult) {
  const profile = createRotationCandidateProfile(item);

  return (
    profile.score >= 54 &&
    profile.strategicTrendScore >= 48 &&
    profile.stabilityScore >= 46 &&
    item.outflowRisk < 62 &&
    !isOverextendedForNextRotation(item)
  );
}

export function isOverextendedForNextRotation(item: SectorResult) {
  return item.return1m >= 18 || item.return3m >= 32 || item.return6m >= 58 || item.momentumScore >= 88;
}

export function makeRotationProfileEvidence(item: SectorResult): ScoreEvidence[] {
  const profile = createRotationCandidateProfile(item);

  return [
    {
      label: "3-6M Setup",
      value: `${profile.strategicTrendScore}/100`,
      tone: scoreTone(profile.strategicTrendScore, 62, 48)
    },
    {
      label: "Stabilitaet",
      value: `${profile.stabilityScore}/100`,
      tone: scoreTone(profile.stabilityScore, 62, 46)
    },
    {
      label: "Basket-Breite",
      value: `${profile.positiveBreadthPct}% 1M+`,
      tone: profile.participationScore >= 58 ? "positive" : profile.participationScore <= 42 ? "warning" : "neutral"
    },
    {
      label: "Leader-Risiko",
      value: profile.overextensionPenalty >= 14 || profile.narrowingRisk >= 58 ? "hoch" : "kontrolliert",
      tone: profile.overextensionPenalty >= 14 || profile.narrowingRisk >= 58 ? "warning" : "neutral"
    }
  ];
}

function rotationStrategicTrendScore(
  item: Pick<
    SectorResult,
    "return1w" | "return1m" | "return3m" | "return6m" | "relativeStrengthScore" | "flowProxyScore" | "volumeTrend" | "outflowRisk"
  >
) {
  const intermediateTrend =
    idealRangeScore(item.return3m, -4, 8, 24, 34) * 0.44 +
    idealRangeScore(item.return6m, -8, 10, 42, 56) * 0.3 +
    idealRangeScore(item.return1m, -2, 2, 13, 20) * 0.14 +
    idealRangeScore(item.return1w, -4, -1, 7, 12) * 0.04;
  const relative = (item.relativeStrengthScore - 50) * 0.2;
  const flow = (item.flowProxyScore - 50) * 0.12;
  const volume = Math.max(-8, Math.min(item.volumeTrend, 18)) * 0.12;
  const riskDrag = Math.max(0, item.outflowRisk - 48) * 0.28;

  return clamp(intermediateTrend + relative + flow + volume - riskDrag);
}

export function rotationTimeframeShiftScore(item: Pick<SectorResult, "return1w" | "return1m" | "return3m" | "return6m" | "relativeStrengthScore" | "volumeTrend">) {
  const oneMonthVsQuarterPace = item.return1m - item.return3m / 3;
  const weekVsMonthPace = item.return1w - item.return1m / 4;
  const priorWeaknessBoost = Math.max(0, 16 - item.return3m) * 0.34 + Math.max(0, 28 - item.return6m) * 0.12;
  const overrunDrag = Math.max(0, item.return3m - 24) * 0.65 + Math.max(0, item.return6m - 48) * 0.22;

  return clamp(
    50 +
      oneMonthVsQuarterPace * 1.45 +
      weekVsMonthPace * 0.45 +
      (item.relativeStrengthScore - 50) * 0.22 +
      item.volumeTrend * 0.1 +
      priorWeaknessBoost -
      overrunDrag
  );
}

function rotationConfirmationScore(item: Pick<SectorResult, "return1w" | "return1m" | "flowProxyScore" | "relativeStrengthScore" | "volumeTrend" | "outflowRisk">) {
  return clamp(
    50 +
      Math.max(0, item.return1w) * 0.65 +
      Math.max(0, item.return1m) * 0.95 +
      (item.relativeStrengthScore - 50) * 0.22 +
      (item.flowProxyScore - 50) * 0.18 +
      Math.max(0, item.volumeTrend) * 0.16 -
      Math.max(0, -item.return1w) * 0.95 -
      Math.max(0, -item.return1m) * 1.35 -
      Math.max(0, item.outflowRisk - 54) * 0.35
  );
}

function rotationParticipationProfile(item: SectorResult) {
  const assets = item.assetBreakdown;

  if (assets.length < 4) {
    return {
      score: 50,
      positiveBreadthPct: 0,
      rotationBreadthPct: 0,
      narrowingRisk: 35
    };
  }

  const positiveBreadth = assets.filter((asset) => asset.return1m > 0).length / assets.length;
  const relativeBreadth = assets.filter((asset) => asset.relativeStrengthScore >= 52).length / assets.length;
  const rotationBreadth = assets.filter((asset) => asset.rotationScore >= 55 && asset.outflowRisk < 60).length / assets.length;
  const sortedByOneMonth = [...assets].sort((a, b) => b.return1m - a.return1m);
  const topTwoReturn = average(sortedByOneMonth.slice(0, 2).map((asset) => asset.return1m));
  const restReturn = average(sortedByOneMonth.slice(2).map((asset) => asset.return1m));
  const concentrationGap = Math.max(0, topTwoReturn - restReturn - 8);
  const score = clamp(30 + positiveBreadth * 28 + relativeBreadth * 18 + rotationBreadth * 24 - concentrationGap * 1.2);

  return {
    score,
    positiveBreadthPct: positiveBreadth * 100,
    rotationBreadthPct: rotationBreadth * 100,
    narrowingRisk: clamp(100 - score + concentrationGap)
  };
}

function rotationStabilityScore(item: SectorResult, strategicTrendScore: number, participationScore: number) {
  const dataQuality = item.dataQuality === "live" ? 8 : item.dataQuality === "partial" ? 1 : -10;
  const positiveIntermediate = item.return3m > -6 && item.return6m > -12 ? 10 : -8;
  const notTooJumpDriven = item.return1w > item.return1m * 0.85 && item.return1m < 4 ? -9 : 6;
  const breadth = (participationScore - 50) * 0.28;
  const trend = (strategicTrendScore - 50) * 0.35;
  const risk = Math.max(0, item.outflowRisk - 52) * 0.45;
  const chopPenalty = Math.abs(item.return1w) > 12 ? 8 : 0;

  return clamp(50 + dataQuality + positiveIntermediate + notTooJumpDriven + breadth + trend - risk - chopPenalty);
}

function rotationQualityPenalty(item: Pick<SectorResult, "dataQuality" | "assetClass">) {
  const sourcePenalty = item.dataQuality === "live" ? 0 : item.dataQuality === "partial" ? 4 : 11;
  const cryptoPenalty = item.assetClass === "crypto" ? 2 : 0;

  return sourcePenalty + cryptoPenalty;
}

function rotationOverextensionPenalty(item: Pick<SectorResult, "return1m" | "return3m" | "return6m" | "momentumScore">) {
  return clamp(
    Math.max(0, item.return1m - 14) * 0.95 +
      Math.max(0, item.return3m - 24) * 1.15 +
      Math.max(0, item.return6m - 48) * 0.36 +
      Math.max(0, item.momentumScore - 82) * 0.42,
    0,
    36
  );
}

function scoreTone(score: number, positiveAt: number, warningBelow: number): SignalTone {
  if (score >= positiveAt) {
    return "positive";
  }

  if (score <= warningBelow) {
    return "warning";
  }

  return "neutral";
}

function idealRangeScore(value: number, hardLow: number, softLow: number, softHigh: number, hardHigh: number) {
  if (value < hardLow) {
    return clamp(28 + (value - hardLow) * 1.7);
  }

  if (value <= softLow) {
    return clamp(45 + ((value - hardLow) / Math.max(softLow - hardLow, 1)) * 14);
  }

  if (value <= softHigh) {
    const midpoint = (softLow + softHigh) / 2;
    const distance = Math.abs(value - midpoint) / Math.max((softHigh - softLow) / 2, 1);
    return clamp(76 - distance * 10);
  }

  if (value <= hardHigh) {
    return clamp(62 - ((value - softHigh) / Math.max(hardHigh - softHigh, 1)) * 24);
  }

  return clamp(32 - (value - hardHigh) * 0.8);
}
