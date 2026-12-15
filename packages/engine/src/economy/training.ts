export type TrainingFocus =
  | 'CONDITIONING'
  | 'TACTICS'
  | 'SET_PIECES'
  | 'RECOVERY';

export interface TrainingScheduleEffect {
  focus: TrainingFocus;
  /** Fixed-point deltas (scale 10000) */
  formDelta: number;
  staminaDelta: number;
  tacticalFamiliarityDelta: number;
  setPieceBonusDelta: number;
  /** Injury risk probability in fixed-point (scale 10000, e.g. 850 = 8.5%) */
  injuryRiskFp: number;
}

const TRAINING_EFFECTS: Readonly<Record<TrainingFocus, TrainingScheduleEffect>> = {
  CONDITIONING: {
    focus: 'CONDITIONING',
    formDelta: 650,
    staminaDelta: -900,
    tacticalFamiliarityDelta: 150,
    setPieceBonusDelta: 0,
    injuryRiskFp: 950,
  },
  TACTICS: {
    focus: 'TACTICS',
    formDelta: 350,
    staminaDelta: -450,
    tacticalFamiliarityDelta: 800,
    setPieceBonusDelta: 150,
    injuryRiskFp: 450,
  },
  SET_PIECES: {
    focus: 'SET_PIECES',
    formDelta: 250,
    staminaDelta: -300,
    tacticalFamiliarityDelta: 250,
    setPieceBonusDelta: 850,
    injuryRiskFp: 300,
  },
  RECOVERY: {
    focus: 'RECOVERY',
    formDelta: 100,
    staminaDelta: 1200,
    tacticalFamiliarityDelta: 50,
    setPieceBonusDelta: 0,
    injuryRiskFp: 100,
  },
};

export function getWeeklyTrainingEffect(
  focus: TrainingFocus,
): TrainingScheduleEffect {
  return TRAINING_EFFECTS[focus];
}
