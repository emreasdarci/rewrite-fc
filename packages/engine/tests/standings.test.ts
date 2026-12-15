import { describe, expect, it } from 'vitest';
import {
  computeStandings,
  getSeasonRule,
  type CompletedMatchResult,
} from '../src/index.js';

describe('computeStandings with era tie-breakers', () => {
  const teams = ['teamA', 'teamB', 'teamC'];

  // teamA and teamB both finish on 6 points:
  // - teamA beats teamB 1-0, loses 0-1? No: teamA beats teamB 2-1 and draws 0-0 (teamA leads H2H: 4 pts vs 1 pt)
  // - teamB crushes teamC 5-0 and 4-0 (teamB has huge goalDiff)
  // - teamA beats teamC 1-0 and loses to teamC 0-1 (Wait: let's make both 7 points cleanly!)
  // teamA: beat teamB 2-1 (3), drew teamB 0-0 (1), beat teamC 1-0 (3), lost teamC 0-1 (0) => 7 pts, GF 3, GA 2, GD +1
  // teamB: lost teamA 1-2 (0), drew teamA 0-0 (1), beat teamC 5-0 (3), beat teamC 4-0 (3) => 7 pts, GF 10, GA 2, GD +8
  // teamC: lost teamA 0-1 (0), beat teamA 1-0 (3), lost teamB 0-5 (0), lost teamB 0-4 (0) => 3 pts, GF 1, GA 10, GD -9
  const matches: CompletedMatchResult[] = [
    { homeTeamId: 'teamA', awayTeamId: 'teamB', homeGoals: 2, awayGoals: 1 },
    { homeTeamId: 'teamB', awayTeamId: 'teamA', homeGoals: 0, awayGoals: 0 },
    { homeTeamId: 'teamA', awayTeamId: 'teamC', homeGoals: 1, awayGoals: 0 },
    { homeTeamId: 'teamC', awayTeamId: 'teamA', homeGoals: 1, awayGoals: 0 },
    { homeTeamId: 'teamB', awayTeamId: 'teamC', homeGoals: 5, awayGoals: 0 },
    { homeTeamId: 'teamC', awayTeamId: 'teamB', homeGoals: 0, awayGoals: 4 },
  ];

  it('1990s era (1992-93): ranks by goalDiff before headToHead', () => {
    const rule1992 = getSeasonRule('1992-93');
    const standings = computeStandings(teams, matches, rule1992.tieBreakOrder);

    expect(standings.map((s) => s.teamId)).toEqual(['teamB', 'teamA', 'teamC']);
    expect(standings[0]?.points).toBe(7);
    expect(standings[0]?.goalDiff).toBe(8);
    expect(standings[1]?.points).toBe(7);
    expect(standings[1]?.goalDiff).toBe(1);
  });

  it('2005-06+ era (2010-11): ranks by headToHead before goalDiff', () => {
    const rule2010 = getSeasonRule('2010-11');
    const standings = computeStandings(teams, matches, rule2010.tieBreakOrder);

    expect(standings.map((s) => s.teamId)).toEqual(['teamA', 'teamB', 'teamC']);
    expect(standings[0]?.rank).toBe(1);
    expect(standings[1]?.rank).toBe(2);
    expect(standings[2]?.rank).toBe(3);
  });

  it('supports initialPoints for 2011-12 Süper Final playoff table', () => {
    const rule2011 = getSeasonRule('2011-12');
    const playoffTeams = ['galatasaray', 'fenerbahce'];
    const playoffMatches: CompletedMatchResult[] = [
      { homeTeamId: 'galatasaray', awayTeamId: 'fenerbahce', homeGoals: 1, awayGoals: 2 },
      { homeTeamId: 'fenerbahce', awayTeamId: 'galatasaray', homeGoals: 0, awayGoals: 0 },
    ];

    const standings = computeStandings(
      playoffTeams,
      playoffMatches,
      rule2011.tieBreakOrder,
      { galatasaray: 39, fenerbahce: 34 },
    );

    // GS: 39 + 1 = 40, FB: 34 + 4 = 38
    expect(standings[0]?.teamId).toBe('galatasaray');
    expect(standings[0]?.points).toBe(40);
    expect(standings[1]?.teamId).toBe('fenerbahce');
    expect(standings[1]?.points).toBe(38);
  });
});
