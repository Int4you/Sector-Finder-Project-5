import { describe, expect, it } from "vitest";
import { createRotationCandidateProfile, isConfirmedNextRotationCandidate, nextRotationCandidateScore } from "@/lib/rotation-logic";
import { calculateAssetMetrics, calculateCompositeScores, classifyStatus } from "@/lib/scoring";
import type { AssetBreakdown, PricePoint, SectorResult } from "@/lib/types";

function makeSeries(mode: "inflow" | "outflow" | "rotation" | "neutral" | "overextended"): PricePoint[] {
  let close = 100;
  return Array.from({ length: 150 }, (_, index) => {
    const drift =
      mode === "inflow"
        ? 0.22
        : mode === "outflow"
          ? -0.16
          : mode === "overextended" && index > 70
            ? 0.78
          : mode === "rotation" && index > 95
            ? 0.3
            : mode === "rotation"
              ? -0.05
              : 0.02;
    close = close * (1 + drift / 100);
    const range = close * 0.018;
    const bullishClose = mode === "inflow" || mode === "overextended" || (mode === "rotation" && index > 95);
    const high = close + range;
    const low = close - range;
    const finalClose = bullishClose ? high - range * 0.25 : mode === "outflow" ? low + range * 0.25 : close;

    const date = new Date(Date.UTC(2025, 0, 1 + index)).toISOString().slice(0, 10);

    return {
      date,
      open: close - drift,
      high,
      low,
      close: finalClose,
      volume:
        mode === "rotation" && index > 95
          ? 1_900_000 + index * 5200
          : mode === "overextended"
            ? 1_400_000 + index * 8600
          : mode === "outflow"
            ? 720_000 - index * 900
            : 1_000_000 + index * 1200
    };
  });
}

function makeAsset(symbol: string, overrides: Partial<AssetBreakdown> = {}): AssetBreakdown {
  return {
    symbol,
    name: symbol,
    role: "Stock",
    dataQuality: "live",
    flowProxyScore: 58,
    momentumScore: 55,
    relativeStrengthScore: 56,
    outflowRisk: 42,
    rotationScore: 58,
    return1w: 1.2,
    return1m: 5,
    return3m: 2,
    return6m: 8,
    volumeTrend: 8,
    sparkline: [],
    ...overrides
  };
}

function makeSector(overrides: Partial<SectorResult> = {}): SectorResult {
  return {
    id: "test-sector",
    name: "Test Sector",
    kind: "theme",
    assetClass: "equity",
    group: "Test",
    description: "Test sector",
    status: "Rotation Watch",
    representativeAssets: ["AAA", "BBB"],
    assetBreakdown: [
      makeAsset("AAA"),
      makeAsset("BBB", { return1m: 4, rotationScore: 56 }),
      makeAsset("CCC", { return1m: 3, relativeStrengthScore: 54 }),
      makeAsset("DDD", { return1m: 2, flowProxyScore: 55 })
    ],
    evidence: [],
    sparkline: [],
    dataQuality: "live",
    flowProxyScore: 60,
    momentumScore: 58,
    relativeStrengthScore: 59,
    outflowRisk: 42,
    rotationScore: 61,
    return1w: 2,
    return1m: 7,
    return3m: 3,
    return6m: 12,
    volumeTrend: 9,
    ...overrides
  };
}

describe("sector scoring", () => {
  it("classifies a strong inflow proxy", () => {
    const metrics = calculateAssetMetrics(makeSeries("inflow"));
    const scores = calculateCompositeScores(metrics, { return1m: 1, return3m: 2 });

    expect(scores.flowProxyScore).toBeGreaterThan(60);
    expect(scores.momentumScore).toBeGreaterThan(58);
    expect(classifyStatus(scores)).toMatch(/Inflow|Rotation/);
  });

  it("classifies persistent selling as outflow risk", () => {
    const metrics = calculateAssetMetrics(makeSeries("outflow"));
    const scores = calculateCompositeScores(metrics, { return1m: 2, return3m: 5 });

    expect(scores.outflowRisk).toBeGreaterThan(58);
    expect(classifyStatus(scores)).toBe("Outflow Proxy");
  });

  it("surfaces early rotation after prior weakness", () => {
    const metrics = calculateAssetMetrics(makeSeries("rotation"));
    const scores = calculateCompositeScores(metrics, { return1m: 0, return3m: 0 });

    expect(scores.rotationScore).toBeGreaterThan(58);
    expect(scores.volumeTrend).toBeGreaterThan(5);
  });

  it("penalizes already overextended leaders as next-rotation candidates", () => {
    const metrics = calculateAssetMetrics(makeSeries("overextended"));
    const scores = calculateCompositeScores(metrics, { return1m: 2, return3m: 5 });

    expect(scores.return3m).toBeGreaterThan(35);
    expect(scores.momentumScore).toBeGreaterThan(75);
    expect(scores.rotationScore).toBeLessThan(58);
  });

  it("keeps neutral data away from extreme scores", () => {
    const metrics = calculateAssetMetrics(makeSeries("neutral"));
    const scores = calculateCompositeScores(metrics, { return1m: 0, return3m: 0 });

    expect(scores.outflowRisk).toBeLessThan(58);
    expect(scores.rotationScore).toBeLessThan(66);
  });

  it("requires short-vs-long improvement and basket breadth for next rotation", () => {
    const candidate = makeSector();
    const profile = createRotationCandidateProfile(candidate);

    expect(profile.timeframeShiftScore).toBeGreaterThan(58);
    expect(profile.participationScore).toBeGreaterThan(55);
    expect(isConfirmedNextRotationCandidate(candidate)).toBe(true);
  });

  it("does not rank a hot narrow leader as next rotation", () => {
    const hotLeader = makeSector({
      return1w: -1,
      return1m: 21,
      return3m: 52,
      return6m: 74,
      momentumScore: 91,
      rotationScore: 74,
      assetBreakdown: [
        makeAsset("LEAD1", { return1m: 34, rotationScore: 80 }),
        makeAsset("LEAD2", { return1m: 28, rotationScore: 76 }),
        makeAsset("LAG1", { return1m: -4, rotationScore: 42, relativeStrengthScore: 45 }),
        makeAsset("LAG2", { return1m: -6, rotationScore: 40, relativeStrengthScore: 43 })
      ]
    });

    expect(isConfirmedNextRotationCandidate(hotLeader)).toBe(false);
    expect(nextRotationCandidateScore(hotLeader)).toBeLessThan(58);
  });

  it("does not promote a one-week spike as a 3-6M rotation thesis", () => {
    const headlineSpike = makeSector({
      flowProxyScore: 76,
      relativeStrengthScore: 72,
      momentumScore: 66,
      rotationScore: 72,
      return1w: 15,
      return1m: 1.4,
      return3m: -12,
      return6m: -24,
      volumeTrend: 24,
      assetBreakdown: [
        makeAsset("SPIKE1", { return1w: 18, return1m: 3, return3m: -10, return6m: -20, rotationScore: 70 }),
        makeAsset("SPIKE2", { return1w: 16, return1m: 2, return3m: -11, return6m: -21, rotationScore: 68 }),
        makeAsset("LAG1", { return1w: 10, return1m: -2, return3m: -14, return6m: -26, rotationScore: 48 }),
        makeAsset("LAG2", { return1w: 9, return1m: -3, return3m: -15, return6m: -28, rotationScore: 46 })
      ]
    });
    const profile = createRotationCandidateProfile(headlineSpike);

    expect(profile.stabilityScore).toBeLessThan(58);
    expect(isConfirmedNextRotationCandidate(headlineSpike)).toBe(false);
  });
});
