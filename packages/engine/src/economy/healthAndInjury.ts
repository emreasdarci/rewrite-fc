import { FIXED_POINT_SCALE, createMulberry32, nextInt } from '../prng.js';

export type IndividualTrainingFocus =
  | 'KONDISYON'
  | 'BITIRICILIK'
  | 'PAS_VIZYON'
  | 'SAVUNMA'
  | 'REJENERASYON';

export type InjuryRiskTier = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface KickoffSlot {
  slotIndex: number;
  labelTr: string;
  dayOffset: number;
  hourUtc: number;
}

export const MATCHDAY_KICKOFF_SLOTS: readonly KickoffSlot[] = [
  { slotIndex: 0, labelTr: 'Cuma 20:00', dayOffset: 0, hourUtc: 17 },
  { slotIndex: 1, labelTr: 'Cumartesi 16:00', dayOffset: 1, hourUtc: 13 },
  { slotIndex: 2, labelTr: 'Cumartesi 19:00', dayOffset: 1, hourUtc: 16 },
  { slotIndex: 3, labelTr: 'Pazar 16:00', dayOffset: 2, hourUtc: 13 },
  { slotIndex: 4, labelTr: 'Pazar 19:00', dayOffset: 2, hourUtc: 16 },
];

export function getKickoffSlotForMatchIndex(matchIndexInRound: number): KickoffSlot {
  return MATCHDAY_KICKOFF_SLOTS[matchIndexInRound % MATCHDAY_KICKOFF_SLOTS.length]!;
}

export function classifyInjuryRisk(fatigue: number, injuryProneFp: number): InjuryRiskTier {
  const composite = fatigue + Math.floor(injuryProneFp / 4);
  if (composite >= 8500) return 'CRITICAL';
  if (composite >= 6500) return 'HIGH';
  if (composite >= 4000) return 'MEDIUM';
  return 'LOW';
}

export interface IndividualTrainingInput {
  playerId: string;
  focus: IndividualTrainingFocus;
  /** Fixed-point 0..10000 */
  fatigue: number;
  /** Fixed-point 0..10000 */
  injuryProne: number;
  seed: number;
}

export interface IndividualTrainingResult {
  playerId: string;
  focus: IndividualTrainingFocus;
  nextFatigue: number;
  formDeltaFp: number;
  injured: boolean;
  recoveryDays: number;
  riskTier: InjuryRiskTier;
}

const FOCUS_FATIGUE_DELTA: Readonly<Record<IndividualTrainingFocus, number>> = {
  KONDISYON: 1400,
  BITIRICILIK: 800,
  PAS_VIZYON: 650,
  SAVUNMA: 950,
  REJENERASYON: -2200,
};

const FOCUS_FORM_DELTA: Readonly<Record<IndividualTrainingFocus, number>> = {
  KONDISYON: 550,
  BITIRICILIK: 450,
  PAS_VIZYON: 400,
  SAVUNMA: 450,
  REJENERASYON: 120,
};

function clamp(v: number, min: number, max: number): number {
  if (v < min) return min;
  if (v > max) return max;
  return v;
}

export function evaluateIndividualTraining(
  input: IndividualTrainingInput,
): IndividualTrainingResult {
  const rng = createMulberry32(input.seed);
  const nextFatigue = clamp(
    input.fatigue + FOCUS_FATIGUE_DELTA[input.focus],
    0,
    FIXED_POINT_SCALE,
  );
  const riskTier = classifyInjuryRisk(nextFatigue, input.injuryProne);

  // Heavy training carries a small deterministic probability of training injury; Rejenerasyon has 0%
  const baseProb =
    input.focus === 'REJENERASYON'
      ? 0
      : clamp(
          Math.floor(nextFatigue / 22) + Math.floor(input.injuryProne / 35),
          20,
          1200,
        );

  const injured = baseProb > 0 && nextInt(rng, FIXED_POINT_SCALE) < baseProb;
  const recoveryDays = injured ? 5 + nextInt(rng, 16) : 0;

  return {
    playerId: input.playerId,
    focus: input.focus,
    nextFatigue,
    formDeltaFp: FOCUS_FORM_DELTA[input.focus],
    injured,
    recoveryDays,
    riskTier,
  };
}

export interface MatchInjuryRiskInput {
  /** Fixed-point 0..10000 */
  fatigue: number;
  /** Fixed-point 0..10000 */
  matchTempo: number;
  /** Fixed-point 0..10000 */
  injuryProne: number;
  /** Fixed-point 0..10000 (higher in physical derbies) */
  tackleContact: number;
  seed: number;
}

export interface MatchInjuryRiskResult {
  riskTier: InjuryRiskTier;
  /** Fixed-point probability 0..10000 (capped at 4500 = 45%, never guaranteed 100%) */
  probabilityFp: number;
  injured: boolean;
  recoveryDays: number;
}

/**
 * Pure fixed-point probabilistic match injury model.
 * Starting a HIGH/CRITICAL fatigue player spikes risk but NEVER guarantees injury;
 * low-tempo rotational play lowers risk, while high-tempo derbies spike it.
 */
export function evaluateMatchInjuryRisk(
  input: MatchInjuryRiskInput,
): MatchInjuryRiskResult {
  const rng = createMulberry32(input.seed);
  const riskTier = classifyInjuryRisk(input.fatigue, input.injuryProne);

  const rawProb =
    Math.floor((input.fatigue * 18) / 100) +
    Math.floor((input.matchTempo * 9) / 100) +
    Math.floor((input.injuryProne * 10) / 100) +
    Math.floor((input.tackleContact * 8) / 100);

  // Cap at 45% (4500/10000) so playing a fatigued player is risky, never deterministic 100%
  const probabilityFp = clamp(rawProb, 50, 4500);
  const injured = nextInt(rng, FIXED_POINT_SCALE) < probabilityFp;
  const recoveryDays = injured ? 7 + nextInt(rng, 24) : 0;

  return {
    riskTier,
    probabilityFp,
    injured,
    recoveryDays,
  };
}
