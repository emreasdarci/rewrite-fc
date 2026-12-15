import { deterministicShuffle } from '../prng.js';
import type { SuperFinalConfig } from '../schemas/rules.js';

export interface FixtureMatch {
  roundNumber: number;
  homeTeamId: string;
  awayTeamId: string;
}

export interface FixtureRound {
  roundNumber: number;
  matches: FixtureMatch[];
  byeTeamId: string | null;
}

export interface GeneratedFixtures {
  rounds: FixtureRound[];
  totalRounds: number;
  matchesPerTeam: number;
  hasByeWeek: boolean;
}

export interface GenerateFixturesOptions {
  /** Optional deterministic seed for shuffling initial team order via mulberry32. */
  seed?: number;
}

const BYE_SENTINEL = '__BYE__';

/**
 * Generates a balanced double round-robin schedule using the circle (Berger) method.
 * Supports even team counts (16, 18, 20) and odd team counts (21 with BYE weeks:
 * 42 rounds, 40 matches per team, 1 BYE team per round).
 */
export function generateFixtures(
  teamIds: readonly string[],
  options: GenerateFixturesOptions = {},
): GeneratedFixtures {
  const uniqueTeams = new Set(teamIds);
  if (teamIds.length < 2) {
    throw new Error(`At least 2 teams are required to generate fixtures, got ${teamIds.length}`);
  }
  if (uniqueTeams.size !== teamIds.length) {
    throw new Error('Duplicate team IDs are not allowed in generateFixtures');
  }

  const ordered =
    options.seed !== undefined
      ? deterministicShuffle(teamIds, options.seed)
      : [...teamIds];

  const hasByeWeek = ordered.length % 2 === 1;
  const participants = hasByeWeek ? [...ordered, BYE_SENTINEL] : [...ordered];
  const n = participants.length;
  const halfRounds = n - 1;
  const half = n / 2;

  const firstHalfRounds: FixtureRound[] = [];
  const rotating = participants.slice(1);
  const fixed = participants[0]!;

  for (let roundIdx = 0; roundIdx < halfRounds; roundIdx++) {
    const roundNumber = roundIdx + 1;
    const roundTeams = [fixed, ...rotating];
    const matches: FixtureMatch[] = [];
    let byeTeamId: string | null = null;

    for (let i = 0; i < half; i++) {
      const teamA = roundTeams[i]!;
      const teamB = roundTeams[n - 1 - i]!;

      if (teamA === BYE_SENTINEL) {
        byeTeamId = teamB;
        continue;
      }
      if (teamB === BYE_SENTINEL) {
        byeTeamId = teamA;
        continue;
      }

      // Alternate home/away for fairness across rounds
      const flip = i === 0 ? roundIdx % 2 === 1 : (roundIdx + i) % 2 === 1;
      const homeTeamId = flip ? teamB : teamA;
      const awayTeamId = flip ? teamA : teamB;

      matches.push({
        roundNumber,
        homeTeamId,
        awayTeamId,
      });
    }

    firstHalfRounds.push({
      roundNumber,
      matches,
      byeTeamId,
    });

    // Rotate clockwise: move last element of rotating to front
    const last = rotating.pop()!;
    rotating.unshift(last);
  }

  // Second half: reverse home and away
  const secondHalfRounds: FixtureRound[] = firstHalfRounds.map((round, idx) => {
    const roundNumber = halfRounds + idx + 1;
    return {
      roundNumber,
      matches: round.matches.map((m) => ({
        roundNumber,
        homeTeamId: m.awayTeamId,
        awayTeamId: m.homeTeamId,
      })),
      byeTeamId: round.byeTeamId,
    };
  });

  const rounds = [...firstHalfRounds, ...secondHalfRounds];
  const matchesPerTeam = (teamIds.length - 1) * 2;

  return {
    rounds,
    totalRounds: rounds.length,
    matchesPerTeam,
    hasByeWeek,
  };
}

export interface SuperFinalStandingInput {
  teamId: string;
  points: number;
}

export interface SuperFinalTeamSeed {
  teamId: string;
  regularSeasonRank: number;
  regularSeasonPoints: number;
  startingPoints: number;
}

export interface SuperFinalGroup {
  name: 'championship' | 'europe';
  teams: SuperFinalTeamSeed[];
  fixtures: GeneratedFixtures;
}

export interface SuperFinalPlayoff {
  championshipGroup: SuperFinalGroup;
  europeGroup: SuperFinalGroup;
}

const DEFAULT_SUPER_FINAL_CONFIG: SuperFinalConfig = {
  championshipGroupSize: 4,
  europeGroupSize: 4,
  halvePointsRoundUp: true,
  rounds: 6,
};

/**
 * Pure integer halving with round-up (equivalent to Math.ceil(points / 2) for non-negative integers).
 */
export function halvePointsRoundUp(points: number): number {
  if (points < 0) {
    throw new Error(`Regular season points cannot be negative, received ${points}`);
  }
  return Math.floor((points + 1) / 2);
}

/**
 * Generates the 2011-12 Süper Final playoff groups (Championship 1-4 & Europe 5-8),
 * halving regular-season points rounded up and creating 6-round double round-robin fixtures.
 */
export function generateSuperFinalPlayoff(
  regularStandings: readonly SuperFinalStandingInput[],
  config: SuperFinalConfig = DEFAULT_SUPER_FINAL_CONFIG,
  options: GenerateFixturesOptions = {},
): SuperFinalPlayoff {
  const requiredTeams = config.championshipGroupSize + config.europeGroupSize;
  if (regularStandings.length < requiredTeams) {
    throw new Error(
      `At least ${requiredTeams} teams are required for Süper Final playoff, got ${regularStandings.length}`,
    );
  }

  const toSeed = (
    entry: SuperFinalStandingInput,
    rank: number,
  ): SuperFinalTeamSeed => ({
    teamId: entry.teamId,
    regularSeasonRank: rank,
    regularSeasonPoints: entry.points,
    startingPoints: config.halvePointsRoundUp
      ? halvePointsRoundUp(entry.points)
      : Math.floor(entry.points / 2),
  });

  const championshipSeeds = regularStandings
    .slice(0, config.championshipGroupSize)
    .map((entry, idx) => toSeed(entry, idx + 1));

  const europeSeeds = regularStandings
    .slice(
      config.championshipGroupSize,
      config.championshipGroupSize + config.europeGroupSize,
    )
    .map((entry, idx) => toSeed(entry, config.championshipGroupSize + idx + 1));

  const championshipFixtures = generateFixtures(
    championshipSeeds.map((t) => t.teamId),
    options,
  );
  const europeFixtures = generateFixtures(
    europeSeeds.map((t) => t.teamId),
    options.seed !== undefined ? { seed: options.seed + 1 } : {},
  );

  return {
    championshipGroup: {
      name: 'championship',
      teams: championshipSeeds,
      fixtures: championshipFixtures,
    },
    europeGroup: {
      name: 'europe',
      teams: europeSeeds,
      fixtures: europeFixtures,
    },
  };
}
