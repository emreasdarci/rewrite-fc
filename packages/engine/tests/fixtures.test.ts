import { describe, expect, it } from 'vitest';
import {
  generateFixtures,
  generateSuperFinalPlayoff,
  getSeasonRule,
  halvePointsRoundUp,
} from '../src/index.js';

function makeTeamIds(count: number): string[] {
  return Array.from({ length: count }, (_, i) => `team-${String(i + 1).padStart(2, '0')}`);
}

describe('generateFixtures', () => {
  it.each([
    { teamCount: 16, expectedRounds: 30, expectedMatchesPerTeam: 30, hasBye: false },
    { teamCount: 18, expectedRounds: 34, expectedMatchesPerTeam: 34, hasBye: false },
    { teamCount: 20, expectedRounds: 38, expectedMatchesPerTeam: 38, hasBye: false },
    { teamCount: 21, expectedRounds: 42, expectedMatchesPerTeam: 40, hasBye: true },
  ])(
    'generates valid double round-robin for $teamCount teams ($expectedRounds rounds)',
    ({ teamCount, expectedRounds, expectedMatchesPerTeam, hasBye }) => {
      const teams = makeTeamIds(teamCount);
      const result = generateFixtures(teams, { seed: 42 });

      expect(result.totalRounds).toBe(expectedRounds);
      expect(result.rounds).toHaveLength(expectedRounds);
      expect(result.matchesPerTeam).toBe(expectedMatchesPerTeam);
      expect(result.hasByeWeek).toBe(hasBye);

      const pairCounts = new Map<string, number>();
      const homeAwayPairs = new Set<string>();
      const teamMatchCount = new Map<string, number>();
      const teamByeCount = new Map<string, number>();

      for (const t of teams) {
        teamMatchCount.set(t, 0);
        teamByeCount.set(t, 0);
      }

      for (const round of result.rounds) {
        const seenInRound = new Set<string>();

        if (hasBye) {
          expect(round.byeTeamId).not.toBeNull();
          seenInRound.add(round.byeTeamId!);
          teamByeCount.set(round.byeTeamId!, (teamByeCount.get(round.byeTeamId!) ?? 0) + 1);
          expect(round.matches).toHaveLength((teamCount - 1) / 2);
        } else {
          expect(round.byeTeamId).toBeNull();
          expect(round.matches).toHaveLength(teamCount / 2);
        }

        for (const match of round.matches) {
          expect(match.homeTeamId).not.toBe(match.awayTeamId);
          expect(seenInRound.has(match.homeTeamId)).toBe(false);
          expect(seenInRound.has(match.awayTeamId)).toBe(false);
          seenInRound.add(match.homeTeamId);
          seenInRound.add(match.awayTeamId);

          teamMatchCount.set(match.homeTeamId, (teamMatchCount.get(match.homeTeamId) ?? 0) + 1);
          teamMatchCount.set(match.awayTeamId, (teamMatchCount.get(match.awayTeamId) ?? 0) + 1);

          const directedKey = `${match.homeTeamId}->${match.awayTeamId}`;
          expect(homeAwayPairs.has(directedKey)).toBe(false);
          homeAwayPairs.add(directedKey);

          const unorderedKey = [match.homeTeamId, match.awayTeamId].sort().join('::');
          pairCounts.set(unorderedKey, (pairCounts.get(unorderedKey) ?? 0) + 1);
        }

        expect(seenInRound.size).toBe(teamCount);
      }

      for (const t of teams) {
        expect(teamMatchCount.get(t)).toBe(expectedMatchesPerTeam);
        expect(teamByeCount.get(t)).toBe(hasBye ? 2 : 0);
      }

      // Every unordered pair meets exactly twice (once home, once away)
      expect(pairCounts.size).toBe((teamCount * (teamCount - 1)) / 2);
      for (const count of pairCounts.values()) {
        expect(count).toBe(2);
      }
    },
  );

  it('is 100% deterministic for the same seed', () => {
    const teams = makeTeamIds(21);
    const a = generateFixtures(teams, { seed: 202021 });
    const b = generateFixtures(teams, { seed: 202021 });
    expect(a).toEqual(b);
  });
});

describe('generateSuperFinalPlayoff (2011-12)', () => {
  it('halves regular-season points rounded up and generates 6-round championship & europe groups', () => {
    expect(halvePointsRoundUp(77)).toBe(39);
    expect(halvePointsRoundUp(68)).toBe(34);
    expect(halvePointsRoundUp(55)).toBe(28);
    expect(halvePointsRoundUp(0)).toBe(0);

    const rule2011 = getSeasonRule('2011-12');
    expect(rule2011.hasSuperFinal).toBe(true);
    expect(rule2011.superFinalConfig).toBeDefined();

    const regularStandings = [
      { teamId: 'galatasaray', points: 77 },
      { teamId: 'fenerbahce', points: 68 },
      { teamId: 'trabzonspor', points: 56 },
      { teamId: 'besiktas', points: 55 },
      { teamId: 'eskisehirspor', points: 50 },
      { teamId: 'ibb', points: 50 },
      { teamId: 'sivasspor', points: 50 },
      { teamId: 'bursaspor', points: 49 },
      { teamId: 'genclerbirligi', points: 49 },
    ];

    const playoff = generateSuperFinalPlayoff(
      regularStandings,
      rule2011.superFinalConfig,
      { seed: 201112 },
    );

    expect(playoff.championshipGroup.teams.map((t) => [t.teamId, t.startingPoints])).toEqual([
      ['galatasaray', 39],
      ['fenerbahce', 34],
      ['trabzonspor', 28],
      ['besiktas', 28],
    ]);

    expect(playoff.europeGroup.teams.map((t) => [t.teamId, t.startingPoints])).toEqual([
      ['eskisehirspor', 25],
      ['ibb', 25],
      ['sivasspor', 25],
      ['bursaspor', 25],
    ]);

    expect(playoff.championshipGroup.fixtures.totalRounds).toBe(6);
    expect(playoff.championshipGroup.fixtures.matchesPerTeam).toBe(6);
    expect(playoff.europeGroup.fixtures.totalRounds).toBe(6);
    expect(playoff.europeGroup.fixtures.matchesPerTeam).toBe(6);
  });
});
