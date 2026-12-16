import { describe, expect, it } from 'vitest';
import {
  evaluateIndividualTraining,
  evaluateMatchInjuryRisk,
  getKickoffSlotForMatchIndex,
} from '../src/index.js';

describe('Pre-Season Training, Chronological Calendar & Probabilistic Injury Risk (FLOW-4)', () => {
  it('assigns ordered chronological kickoff slots (Fri 20:00 -> Sun 19:00)', () => {
    expect(getKickoffSlotForMatchIndex(0).labelTr).toBe('Cuma 20:00');
    expect(getKickoffSlotForMatchIndex(1).labelTr).toBe('Cumartesi 16:00');
    expect(getKickoffSlotForMatchIndex(4).labelTr).toBe('Pazar 19:00');
  });

  it('individual training increases fatigue on Kondisyon and recovers on Rejenerasyon', () => {
    const heavy = evaluateIndividualTraining({
      playerId: 'p1',
      focus: 'KONDISYON',
      fatigue: 5000,
      injuryProne: 3000,
      seed: 101,
    });
    const rec = evaluateIndividualTraining({
      playerId: 'p1',
      focus: 'REJENERASYON',
      fatigue: 5000,
      injuryProne: 3000,
      seed: 101,
    });

    expect(heavy.nextFatigue).toBeGreaterThan(5000);
    expect(rec.nextFatigue).toBeLessThan(5000);
    expect(rec.injured).toBe(false);
  });

  it('match injury risk is probabilistic (never 100% guaranteed) and spikes with high tempo/fatigue', () => {
    const lowTempo = evaluateMatchInjuryRisk({
      fatigue: 2000,
      matchTempo: 2500,
      injuryProne: 2000,
      tackleContact: 2000,
      seed: 55,
    });
    const highDerby = evaluateMatchInjuryRisk({
      fatigue: 9000,
      matchTempo: 9000,
      injuryProne: 8000,
      tackleContact: 9000,
      seed: 55,
    });

    expect(highDerby.riskTier).toBe('CRITICAL');
    expect(highDerby.probabilityFp).toBeGreaterThan(lowTempo.probabilityFp);
    expect(highDerby.probabilityFp).toBeLessThanOrEqual(4500); // Never guaranteed 100%
  });
});
