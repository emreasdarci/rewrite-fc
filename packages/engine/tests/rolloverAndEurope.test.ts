import { describe, expect, it } from 'vitest';
import {
  applyMidweekFatigue,
  generateMidweekEuropeanFixtures,
  getAvailableEuropeanTiers,
  runSeasonRollover,
  type StandingRow,
} from '../src/index.js';

function makeStandings(count: number): StandingRow[] {
  return Array.from({ length: count }, (_, idx) => ({
    rank: idx + 1,
    teamId: `club-${String(idx + 1).padStart(2, '0')}`,
    played: 34,
    won: 20 - Math.floor(idx / 2),
    drawn: 7,
    lost: 7 + Math.floor(idx / 2),
    goalsFor: 60 - idx,
    goalsAgainst: 30 + idx,
    goalDiff: 30 - idx * 2,
    points: 75 - idx * 3,
  }));
}

describe('European Competitions & Season Rollover (E4.1 & E4.2)', () => {
  it('generates era-accurate mid-week European fixtures and applies fatigue/rotation', () => {
    expect(getAvailableEuropeanTiers('2010-11')).toEqual(['CHAMPIONS', 'EUROPE']);
    expect(getAvailableEuropeanTiers('2023-24')).toEqual([
      'CHAMPIONS',
      'EUROPE',
      'CONFERENCE',
    ]);

    const cal = generateMidweekEuropeanFixtures(
      ['gs', 'fb', 'bjk'],
      '2023-24',
      202324,
    );
    expect(cal.fixtures).toHaveLength(18); // 3 clubs * 6 mid-week matchdays
    expect(cal.fixtures.some((f) => f.competition === 'CONFERENCE')).toBe(true);

    // Mid-week starter loses stamina; rested player recovers
    const fatigued = applyMidweekFatigue(9000, 90);
    const rested = applyMidweekFatigue(9000, 0);
    expect(fatigued).toBeLessThan(9000);
    expect(rested).toBeGreaterThan(9000);
  });

  it('rolls over 2011-12 with Süper Final, contract expiry, player aging/dev, relegation/promotion, and next fixtures', () => {
    const standings = makeStandings(18);
    const result = runSeasonRollover({
      seasonKey: '2011-12',
      currentSeasonIndex: 1,
      finalStandings: standings,
      players: [
        { id: 'young', clubId: 'club-01', age: 20, overall: 74, potential: 86, contractExpiresSeason: 1 },
        { id: 'vet', clubId: 'club-01', age: 33, overall: 82, potential: 82, contractExpiresSeason: 2 },
      ],
      promotedClubIds: ['promo-1', 'promo-2', 'promo-3'],
      seed: 201112,
    });

    expect(result.championClubId).toBe('club-01');
    expect(result.superFinal).not.toBeNull();
    expect(result.superFinal?.championshipGroup.fixtures.totalRounds).toBe(6);
    expect(result.relegatedClubIds).toEqual(['club-16', 'club-17', 'club-18']);
    expect(result.promotedClubIds).toEqual(['promo-1', 'promo-2', 'promo-3']);
    expect(result.expiredContractPlayerIds).toEqual(['young']);

    const youngOut = result.updatedPlayers.find((p) => p.id === 'young')!;
    const vetOut = result.updatedPlayers.find((p) => p.id === 'vet')!;
    expect(youngOut.age).toBe(21);
    expect(youngOut.overall).toBe(76);
    expect(vetOut.age).toBe(34);
    expect(vetOut.overall).toBe(80);
    expect(result.nextSeasonFixtures.totalRounds).toBe(34);
  });

  it('respects 2019-20 no-relegation flag during rollover', () => {
    const result = runSeasonRollover({
      seasonKey: '2019-20',
      currentSeasonIndex: 1,
      finalStandings: makeStandings(18),
      players: [],
      promotedClubIds: ['promo-1', 'promo-2', 'promo-3'],
      seed: 201920,
    });

    expect(result.relegatedClubIds).toEqual([]);
    expect(result.promotedClubIds).toEqual([]);
    expect(result.nextSeasonClubIds).toHaveLength(18);
  });
});
