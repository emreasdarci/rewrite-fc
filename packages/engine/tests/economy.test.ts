import { describe, expect, it } from 'vitest';
import {
  assertBalancedLedger,
  buildTransferLedgerEntries,
  generateScoutReport,
  getWeeklyTrainingEffect,
  sortLockUuids,
  validateBalancedLedger,
} from '../src/index.js';

describe('Economy: Double-Entry Ledger, Training & Scout (E2.1 & E2.2)', () => {
  it('rejects unbalanced ledgers where SUM(amountMinor) !== 0', () => {
    const unbalanced = validateBalancedLedger([
      { accountCode: 'CLUB_CASH:buyer', amountMinor: -500_000n },
      { accountCode: 'CLUB_CASH:seller', amountMinor: 400_000n },
    ]);
    expect(unbalanced.valid).toBe(false);
    expect(unbalanced.sumMinor).toBe(-100_000n);
    expect(() =>
      assertBalancedLedger([
        { accountCode: 'CLUB_CASH:buyer', amountMinor: -500_000n },
        { accountCode: 'CLUB_CASH:seller', amountMinor: 400_000n },
      ]),
    ).toThrow(/Unbalanced ledger/);
  });

  it('builds balanced transfer ledger entries (SUM === 0n) and sorts lock UUIDs', () => {
    const entries = buildTransferLedgerEntries('club-b', 'club-a', 2_500_000n);
    expect(validateBalancedLedger(entries).valid).toBe(true);
    expect(entries).toEqual([
      { accountCode: 'CLUB_CASH:club-b', amountMinor: -2_500_000n },
      { accountCode: 'CLUB_CASH:club-a', amountMinor: 2_500_000n },
    ]);

    expect(sortLockUuids(['uuid-z', 'uuid-a', 'uuid-z'])).toEqual([
      'uuid-a',
      'uuid-z',
    ]);
  });

  it('computes weekly training trade-offs (Conditioning high form/injury risk vs Recovery)', () => {
    const cond = getWeeklyTrainingEffect('CONDITIONING');
    const rec = getWeeklyTrainingEffect('RECOVERY');
    const tactics = getWeeklyTrainingEffect('TACTICS');
    const setPieces = getWeeklyTrainingEffect('SET_PIECES');

    expect(cond.formDelta).toBeGreaterThan(rec.formDelta);
    expect(cond.injuryRiskFp).toBeGreaterThan(rec.injuryRiskFp);
    expect(rec.staminaDelta).toBeGreaterThan(0);
    expect(tactics.tacticalFamiliarityDelta).toBeGreaterThan(setPieces.tacticalFamiliarityDelta);
    expect(setPieces.setPieceBonusDelta).toBeGreaterThan(tactics.setPieceBonusDelta);
  });

  it('generates deterministic min-max scout report ranges without leaking exact potential', () => {
    const report = generateScoutReport({
      playerId: 'p-1',
      trueOverall: 76,
      truePotential: 88,
      scoutLevel: 65,
      seed: 12345,
    });

    expect(report.overallMin).toBeLessThan(report.overallMax);
    expect(report.potentialMin).toBeLessThan(report.potentialMax);
    expect(report.confidencePct).toBeGreaterThanOrEqual(45);
    expect(report.confidencePct).toBeLessThanOrEqual(92);
    expect('truePotential' in report).toBe(false);
  });
});
