import { describe, expect, it } from 'vitest';
import {
  getRefereeArchetype,
  simulateMatch,
  type MatchPlayerInput,
  type MatchTeamInput,
  type TeamTactics,
} from '../src/index.js';

const DEFAULT_TACTICS: TeamTactics = {
  press: 5500,
  tempo: 5500,
  width: 5000,
  defensiveLine: 5000,
  mentality: 'balanced',
};

function makeTeam(prefix: string, overall = 80): MatchTeamInput {
  const roles: ReadonlyArray<MatchPlayerInput['position']> = [
    'GK',
    'DEF', 'DEF', 'DEF', 'DEF',
    'MID', 'MID', 'MID',
    'FWD', 'FWD', 'FWD',
  ];

  const startingXI: MatchPlayerInput[] = roles.map((position, idx) => ({
    id: `${prefix}-p${idx + 1}`,
    name: `${prefix.toUpperCase()} Player ${idx + 1}`,
    position,
    overall,
    isForeign: idx % 3 === 0,
  }));

  const bench: MatchPlayerInput[] = [
    { id: `${prefix}-b1`, name: `${prefix} Sub 1`, position: 'DEF', overall: overall - 2, isForeign: false },
    { id: `${prefix}-b2`, name: `${prefix} Sub 2`, position: 'MID', overall: overall - 2, isForeign: false },
    { id: `${prefix}-b3`, name: `${prefix} Sub 3`, position: 'FWD', overall: overall - 2, isForeign: true },
  ];

  return {
    teamId: prefix,
    name: prefix.toUpperCase(),
    startingXI,
    bench,
    tactics: { ...DEFAULT_TACTICS },
  };
}

describe('Pure Deterministic Zone/Possession Hybrid Match Engine', () => {
  it('(a) 100-run determinism check produces 0 hash diffs', () => {
    const ref = getRefereeArchetype('ref-05');
    const baseline = simulateMatch({
      seed: 202324,
      varEnabled: true,
      referee: ref,
      home: makeTeam('home', 82),
      away: makeTeam('away', 80),
      commands: [
        { type: 'TACTIC_CHANGE', step: 100, side: 'home', tactics: { mentality: 'attacking' } },
        { type: 'SUB', step: 130, side: 'away', outPlayerId: 'away-p11', inPlayerId: 'away-b3' },
      ],
    });

    expect(baseline.hashChain).toMatch(/^[0-9a-f]{64}$/);

    for (let i = 0; i < 100; i++) {
      const run = simulateMatch({
        seed: 202324,
        varEnabled: true,
        referee: ref,
        home: makeTeam('home', 82),
        away: makeTeam('away', 80),
        commands: [
          { type: 'TACTIC_CHANGE', step: 100, side: 'home', tactics: { mentality: 'attacking' } },
          { type: 'SUB', step: 130, side: 'away', outPlayerId: 'away-p11', inPlayerId: 'away-b3' },
        ],
      });
      expect(run.hashChain).toBe(baseline.hashChain);
      expect(run.homeGoals).toBe(baseline.homeGoals);
      expect(run.awayGoals).toBe(baseline.awayGoals);
    }
  });

  it('(b) VAR off produces 0 VAR_REVIEW events; VAR on triggers VAR_REVIEW (never on second yellow)', () => {
    const varRef = getRefereeArchetype('ref-04'); // varReliance = 9200
    let totalVarOff = 0;
    let totalVarOn = 0;

    for (let seed = 1; seed <= 60; seed++) {
      const offRes = simulateMatch({
        seed,
        varEnabled: false,
        referee: varRef,
        home: makeTeam('home', 80),
        away: makeTeam('away', 80),
      });
      totalVarOff += offRes.stats.varReviews;
      expect(offRes.events.some((e) => e.type === 'VAR_REVIEW')).toBe(false);

      const onRes = simulateMatch({
        seed,
        varEnabled: true,
        referee: varRef,
        home: makeTeam('home', 80),
        away: makeTeam('away', 80),
      });
      totalVarOn += onRes.stats.varReviews;

      // Second yellow must NEVER trigger standalone VAR_REVIEW
      for (const ev of onRes.events) {
        if (ev.type === 'VAR_REVIEW') {
          expect(ev.detail).not.toBe('SECOND_YELLOW');
          expect(ev.detail).not.toBe('SECOND_YELLOW_RED');
        }
      }
    }

    expect(totalVarOff).toBe(0);
    expect(totalVarOn).toBeGreaterThan(0);
  });

  it('(c) second yellow red card prevents re-sub of the sent-off player', () => {
    const strictRef = getRefereeArchetype('ref-01'); // strictness = 8800
    let foundSecondYellowSeed: number | null = null;
    let sentOffSide: 'home' | 'away' = 'home';
    let sentOffPlayerId = '';
    let sentOffStep = 0;

    for (let seed = 1; seed <= 200; seed++) {
      const res = simulateMatch({
        seed,
        varEnabled: true,
        referee: strictRef,
        home: makeTeam('home', 78),
        away: makeTeam('away', 78),
      });
      const secondYellowRed = res.events.find(
        (e) => e.type === 'RED' && e.detail === 'SECOND_YELLOW_RED' && e.actorPlayerId,
      );
      if (secondYellowRed && secondYellowRed.step < 200 && secondYellowRed.side !== 'neutral') {
        foundSecondYellowSeed = seed;
        sentOffSide = secondYellowRed.side;
        sentOffPlayerId = secondYellowRed.actorPlayerId!;
        sentOffStep = secondYellowRed.step;
        break;
      }
    }

    expect(foundSecondYellowSeed).not.toBeNull();

    const subInId = sentOffSide === 'home' ? 'home-b1' : 'away-b1';
    const reRun = simulateMatch({
      seed: foundSecondYellowSeed!,
      varEnabled: true,
      referee: strictRef,
      home: makeTeam('home', 78),
      away: makeTeam('away', 78),
      commands: [
        {
          type: 'SUB',
          step: sentOffStep + 2,
          side: sentOffSide,
          outPlayerId: sentOffPlayerId,
          inPlayerId: subInId,
        },
      ],
    });

    expect(reRun.stats.rejectedSubs).toBe(1);
    expect(
      reRun.events.some(
        (e) => e.type === 'SUB' && e.targetPlayerId === sentOffPlayerId,
      ),
    ).toBe(false);
  });

  it('(d) 1,000-match calibration check yields realistic goal average (2.4 - 3.1 goals/match)', () => {
    const ref = getRefereeArchetype('ref-05');
    const home = makeTeam('home', 80);
    const away = makeTeam('away', 80);

    let totalGoals = 0;
    const matchCount = 1000;

    for (let seed = 1; seed <= matchCount; seed++) {
      const res = simulateMatch({
        seed: 10_000 + seed,
        varEnabled: true,
        referee: ref,
        home,
        away,
      });
      totalGoals += res.homeGoals + res.awayGoals;
    }

    const avgGoals = totalGoals / matchCount;
    expect(avgGoals).toBeGreaterThanOrEqual(2.4);
    expect(avgGoals).toBeLessThanOrEqual(3.1);
  });
});
