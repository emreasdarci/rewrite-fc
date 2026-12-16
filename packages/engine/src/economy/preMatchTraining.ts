import { FIXED_POINT_SCALE, createMulberry32, nextInt } from '../prng.js';
import { computeCoachModifiers, type CoachProfile } from './coaches.js';

export type PreMatchTrainingFocus =
  | 'TAKTIK_PROVA'
  | 'YUKSEK_TEMPO_KONDISYON'
  | 'DURAN_TOP_ORGANIZASYONU'
  | 'HAFIF_TER_IDMANI'
  | 'ANTRENMANSIZ';

export interface PreMatchPlayerState {
  id: string;
  fatigue: number;
  form: number;
  injuryProne: number;
  injuredDays: number;
  onInternationalDuty: boolean;
}

export interface PreMatchTrainingInput {
  fixtureId: string;
  alreadyTrained: boolean;
  focus: PreMatchTrainingFocus;
  players: readonly PreMatchPlayerState[];
  coach: CoachProfile | null;
  seed: number;
}

export interface PreMatchPlayerOutcome {
  playerId: string;
  participated: boolean;
  excludedReason?: 'INJURED' | 'INTERNATIONAL_DUTY' | 'SKIPPED';
  nextFatigue: number;
  nextForm: number;
  newInjuryDays: number;
}

export interface PreMatchTrainingResult {
  applied: boolean;
  reason?: 'ALREADY_TRAINED' | 'SKIPPED_BY_MANAGER';
  fixtureId: string;
  focus: PreMatchTrainingFocus;
  participatedCount: number;
  excludedCount: number;
  outcomes: PreMatchPlayerOutcome[];
}

const FOCUS_CONFIG: Readonly<
  Record<
    Exclude<PreMatchTrainingFocus, 'ANTRENMANSIZ'>,
    { formGain: number; fatigueDelta: number; injuryBaseFp: number }
  >
> = {
  TAKTIK_PROVA: { formGain: 450, fatigueDelta: 450, injuryBaseFp: 160 },
  YUKSEK_TEMPO_KONDISYON: { formGain: 700, fatigueDelta: 1150, injuryBaseFp: 420 },
  DURAN_TOP_ORGANIZASYONU: { formGain: 400, fatigueDelta: 350, injuryBaseFp: 120 },
  HAFIF_TER_IDMANI: { formGain: 250, fatigueDelta: -300, injuryBaseFp: 40 },
};

function clamp(v: number, min: number, max: number): number {
  if (v < min) return min;
  if (v > max) return max;
  return v;
}

/**
 * Optional once-per-fixture pre-match team training.
 * Excludes injured players and players on INTERNATIONAL_BREAK.
 */
export function runPreMatchTeamTraining(
  input: PreMatchTrainingInput,
): PreMatchTrainingResult {
  if (input.alreadyTrained) {
    return {
      applied: false,
      reason: 'ALREADY_TRAINED',
      fixtureId: input.fixtureId,
      focus: input.focus,
      participatedCount: 0,
      excludedCount: input.players.length,
      outcomes: [],
    };
  }

  if (input.focus === 'ANTRENMANSIZ') {
    return {
      applied: false,
      reason: 'SKIPPED_BY_MANAGER',
      fixtureId: input.fixtureId,
      focus: input.focus,
      participatedCount: 0,
      excludedCount: input.players.length,
      outcomes: input.players.map((p) => ({
        playerId: p.id,
        participated: false,
        excludedReason: 'SKIPPED',
        nextFatigue: p.fatigue,
        nextForm: p.form,
        newInjuryDays: 0,
      })),
    };
  }

  const rng = createMulberry32(input.seed);
  const cfg = FOCUS_CONFIG[input.focus];
  const coachMod = computeCoachModifiers(input.coach);

  let participatedCount = 0;
  let excludedCount = 0;
  const outcomes: PreMatchPlayerOutcome[] = [];

  for (const p of input.players) {
    if (p.injuredDays > 0) {
      excludedCount += 1;
      outcomes.push({
        playerId: p.id,
        participated: false,
        excludedReason: 'INJURED',
        nextFatigue: p.fatigue,
        nextForm: p.form,
        newInjuryDays: 0,
      });
      continue;
    }

    if (p.onInternationalDuty) {
      excludedCount += 1;
      outcomes.push({
        playerId: p.id,
        participated: false,
        excludedReason: 'INTERNATIONAL_DUTY',
        nextFatigue: p.fatigue,
        nextForm: p.form,
        newInjuryDays: 0,
      });
      continue;
    }

    participatedCount += 1;
    const nextFatigue = clamp(p.fatigue + cfg.fatigueDelta, 0, FIXED_POINT_SCALE);
    const formGainWithCoach = Math.max(
      50,
      cfg.formGain + Math.floor(coachMod.trainingBonusFp / 2),
    );
    const nextForm = clamp(p.form + formGainWithCoach, 0, FIXED_POINT_SCALE);

    const injuryProb = clamp(
      cfg.injuryBaseFp +
        Math.floor(nextFatigue / 30) +
        Math.floor(p.injuryProne / 40),
      20,
      1400,
    );
    const injured = nextInt(rng, FIXED_POINT_SCALE) < injuryProb;
    const newInjuryDays = injured ? 4 + nextInt(rng, 10) : 0;

    outcomes.push({
      playerId: p.id,
      participated: true,
      nextFatigue,
      nextForm,
      newInjuryDays,
    });
  }

  return {
    applied: true,
    fixtureId: input.fixtureId,
    focus: input.focus,
    participatedCount,
    excludedCount,
    outcomes,
  };
}
