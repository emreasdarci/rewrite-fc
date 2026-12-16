import { describe, expect, it } from 'vitest';
import {
  buildCoachPoachingLedgerEntries,
  buildCoachSeveranceLedgerEntries,
  buildMasterSeasonCalendar,
  computeCoachModifiers,
  resolveInternationalDutyReturn,
  runPreMatchTeamTraining,
  selectInternationalCallUps,
  validateBalancedLedger,
  type CoachProfile,
} from '../src/index.js';

describe('FLOW-5 Engine: Coaches, Master Calendar, International Breaks & Pre-Match Training', () => {
  it('(a) builds balanced double-entry ledgers for coach severance & rival poaching', () => {
    const sev = buildCoachSeveranceLedgerEntries('club-1', 15_000_000n);
    expect(validateBalancedLedger(sev).valid).toBe(true);

    const poach = buildCoachPoachingLedgerEntries('club-1', 'club-2', 30_000_000n);
    expect(validateBalancedLedger(poach).valid).toBe(true);
    expect(poach[0]?.amountMinor).toBe(-30_000_000n);
    expect(poach[1]?.amountMinor).toBe(30_000_000n);

    const coach: CoachProfile = {
      id: 'c-1',
      realName: 'Ersun Yanal',
      aliasName: 'TD A',
      clubId: 'club-1',
      preferredFormation: '4-2-3-1',
      tacticalStyle: 'Gegenpress',
      rating: 85,
      weeklyWageMinor: 400_000n,
      buyoutFeeMinor: 3_200_000n,
      severanceFeeMinor: 1_600_000n,
    };
    const mods = computeCoachModifiers(coach);
    expect(mods.tacticalBonusFp).toBe(350);
    expect(mods.trainingBonusFp).toBe(280);
  });

  it('(b) builds strictly chronological Master Calendar with International Breaks and 2011-12 Süper Final', () => {
    const cal2011 = buildMasterSeasonCalendar('2011-12');
    expect(cal2011.events[0]?.type).toBe('TRANSFER_WINDOW');
    expect(cal2011.internationalBreakAfterRounds).toEqual([4, 8, 13, 27]);

    // Strict chronological dayOffset monotonicity
    for (let i = 1; i < cal2011.events.length; i++) {
      expect(cal2011.events[i]!.dayOffset).toBeGreaterThan(
        cal2011.events[i - 1]!.dayOffset,
      );
    }

    const superFinals = cal2011.events.filter((e) => e.type === 'SUPER_FINAL');
    expect(superFinals).toHaveLength(6);

    const cal2020 = buildMasterSeasonCalendar('2020-21');
    const matchdays2020 = cal2020.events.filter((e) => e.type === 'LEAGUE_MATCHDAY');
    expect(matchdays2020).toHaveLength(42);
  });

  it('(c) deterministically selects International Break call-ups and resolves post-break fatigue', () => {
    const players = [
      { id: 'p1', clubId: 'c1', displayName: 'Alex', position: 'CAM', overall: 86, isForeign: true },
      { id: 'p2', clubId: 'c1', displayName: 'Gökhan', position: 'RB', overall: 81, isForeign: false },
      { id: 'p3', clubId: 'c1', displayName: 'Genç', position: 'CM', overall: 68, isForeign: false },
    ];

    const repA = selectInternationalCallUps(players, 1, 35, 201011);
    const repB = selectInternationalCallUps(players, 1, 35, 201011);
    expect(repA).toEqual(repB);
    // Low-rated player (68 < 76) is never called up
    expect(repA.calledUp.some((c) => c.playerId === 'p3')).toBe(false);
    expect(repA.calledUp.length).toBeGreaterThanOrEqual(1);

    const ret = resolveInternationalDutyReturn('p1', 201011);
    expect(ret.fatigueAdded).toBeGreaterThanOrEqual(1400);
    expect(ret.fatigueAdded).toBeLessThanOrEqual(2400);
  });

  it('(d) runs optional pre-match training once per fixture and excludes injured & international-duty players', () => {
    const players = [
      { id: 'healthy', fatigue: 2000, form: 5000, injuryProne: 1000, injuredDays: 0, onInternationalDuty: false },
      { id: 'injured', fatigue: 2000, form: 5000, injuryProne: 1000, injuredDays: 5, onInternationalDuty: false },
      { id: 'intl', fatigue: 2000, form: 5000, injuryProne: 1000, injuredDays: 0, onInternationalDuty: true },
    ];

    const res = runPreMatchTeamTraining({
      fixtureId: 'fix-1',
      alreadyTrained: false,
      focus: 'TAKTIK_PROVA',
      players,
      coach: null,
      seed: 42,
    });

    expect(res.applied).toBe(true);
    expect(res.participatedCount).toBe(1);
    expect(res.excludedCount).toBe(2);
    expect(res.outcomes.find((o) => o.playerId === 'injured')?.excludedReason).toBe('INJURED');
    expect(res.outcomes.find((o) => o.playerId === 'intl')?.excludedReason).toBe('INTERNATIONAL_DUTY');

    // Second run for same fixture rejected
    const second = runPreMatchTeamTraining({
      fixtureId: 'fix-1',
      alreadyTrained: true,
      focus: 'TAKTIK_PROVA',
      players,
      coach: null,
      seed: 42,
    });
    expect(second.applied).toBe(false);
    expect(second.reason).toBe('ALREADY_TRAINED');
  });
});
