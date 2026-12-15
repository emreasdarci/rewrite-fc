import { createMulberry32, nextInt } from '../prng.js';

export interface ScoutReportInput {
  playerId: string;
  trueOverall: number;
  truePotential: number;
  /** Scout skill level 1..100 (higher = narrower range & higher confidence) */
  scoutLevel: number;
  seed: number;
}

export interface ScoutReport {
  playerId: string;
  overallMin: number;
  overallMax: number;
  potentialMin: number;
  potentialMax: number;
  /** Percentage 40..95 */
  confidencePct: number;
}

function clamp(v: number, min: number, max: number): number {
  if (v < min) return min;
  if (v > max) return max;
  return v;
}

/**
 * Generates a deterministic scout report with min-max attribute ranges and confidence %,
 * never leaking exact hidden server potential.
 */
export function generateScoutReport(input: ScoutReportInput): ScoutReport {
  const rng = createMulberry32(input.seed);
  const level = clamp(input.scoutLevel, 1, 100);

  // Higher scoutLevel -> higher confidence (45%..92%) and narrower spread (12..4)
  const confidencePct = clamp(45 + Math.floor((level * 47) / 100), 45, 92);
  const spread = clamp(12 - Math.floor((level * 8) / 100), 4, 12);

  const ovrJitter = nextInt(rng, spread) - Math.floor(spread / 2);
  const potJitter = nextInt(rng, spread + 2) - Math.floor((spread + 2) / 2);

  const ovrCenter = clamp(input.trueOverall + ovrJitter, 40, 99);
  const potCenter = clamp(input.truePotential + potJitter, ovrCenter, 99);

  const halfSpread = Math.max(2, Math.floor(spread / 2));

  const overallMin = clamp(ovrCenter - halfSpread, 35, 95);
  const overallMax = clamp(ovrCenter + halfSpread, overallMin + 2, 99);

  const potentialMin = clamp(potCenter - halfSpread - 1, overallMin, 95);
  const potentialMax = clamp(potCenter + halfSpread + 1, potentialMin + 4, 99);

  return {
    playerId: input.playerId,
    overallMin,
    overallMax,
    potentialMin,
    potentialMax,
    confidencePct,
  };
}
