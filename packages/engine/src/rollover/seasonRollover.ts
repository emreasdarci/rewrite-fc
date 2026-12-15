import {
  generateFixtures,
  generateSuperFinalPlayoff,
  type GeneratedFixtures,
  type SuperFinalPlayoff,
} from '../fixtures/fixtureGenerator.js';
import { getSeasonRule } from '../schemas/../data/seasons.js';
import type { StandingRow } from '../standings/standings.js';

export interface RolloverPlayerInput {
  id: string;
  clubId: string;
  age: number;
  overall: number;
  potential: number;
  contractExpiresSeason: number;
}

export interface RolloverPlayerOutput {
  id: string;
  clubId: string;
  age: number;
  overall: number;
  potential: number;
  contractExpired: boolean;
}

export interface SeasonRolloverInput {
  seasonKey: string;
  currentSeasonIndex: number;
  finalStandings: readonly StandingRow[];
  players: readonly RolloverPlayerInput[];
  promotedClubIds: readonly string[];
  seed: number;
}

export interface SeasonRolloverResult {
  seasonKey: string;
  championClubId: string;
  superFinal: SuperFinalPlayoff | null;
  relegatedClubIds: string[];
  promotedClubIds: string[];
  expiredContractPlayerIds: string[];
  updatedPlayers: RolloverPlayerOutput[];
  nextSeasonClubIds: string[];
  nextSeasonFixtures: GeneratedFixtures;
}

function clamp(v: number, min: number, max: number): number {
  if (v < min) return min;
  if (v > max) return max;
  return v;
}

/**
 * Atomic end-of-season rollover pipeline:
 * 1. Finalize standings & champion
 * 2. Process 2011-12 Süper Final if active
 * 3. Expire contracts
 * 4. Age & develop players
 * 5. Handle relegation/promotion (respecting 2019-20 no-relegation flag)
 * 6. Generate next season fixtures
 */
export function runSeasonRollover(
  input: SeasonRolloverInput,
): SeasonRolloverResult {
  const rule = getSeasonRule(input.seasonKey);
  if (input.finalStandings.length === 0) {
    throw new Error('Cannot roll over a season with empty standings');
  }

  const championClubId = input.finalStandings[0]!.teamId;

  // 2. Process 2011-12 Süper Final if active
  const superFinal =
    rule.hasSuperFinal && input.finalStandings.length >= 8
      ? generateSuperFinalPlayoff(
          input.finalStandings.map((s) => ({
            teamId: s.teamId,
            points: s.points,
          })),
          rule.superFinalConfig,
          { seed: input.seed },
        )
      : null;

  // 3 & 4. Expire contracts, age & develop players
  const expiredContractPlayerIds: string[] = [];
  const updatedPlayers: RolloverPlayerOutput[] = input.players.map((p) => {
    const nextAge = p.age + 1;
    let nextOverall = p.overall;

    if (nextAge <= 23 && p.overall < p.potential) {
      nextOverall = clamp(p.overall + 2, 40, p.potential);
    } else if (nextAge <= 27 && p.overall < p.potential) {
      nextOverall = clamp(p.overall + 1, 40, p.potential);
    } else if (nextAge >= 33) {
      nextOverall = clamp(p.overall - 2, 40, 99);
    } else if (nextAge >= 31) {
      nextOverall = clamp(p.overall - 1, 40, 99);
    }

    const contractExpired = p.contractExpiresSeason <= input.currentSeasonIndex;
    if (contractExpired) {
      expiredContractPlayerIds.push(p.id);
    }

    return {
      id: p.id,
      clubId: p.clubId,
      age: nextAge,
      overall: nextOverall,
      potential: p.potential,
      contractExpired,
    };
  });

  // 5. Relegation & promotion (2019-20 has relegationCount === 0!)
  const relegationCount = rule.relegationCount;
  const relegatedClubIds =
    relegationCount > 0
      ? input.finalStandings
          .slice(-relegationCount)
          .map((s) => s.teamId)
      : [];

  const relegatedSet = new Set(relegatedClubIds);
  const survivingClubIds = input.finalStandings
    .map((s) => s.teamId)
    .filter((id) => !relegatedSet.has(id));

  const promotedClubIds = input.promotedClubIds.slice(0, relegationCount);
  const nextSeasonClubIds = [...survivingClubIds, ...promotedClubIds];

  // 6. Generate next season fixtures
  const nextSeasonFixtures = generateFixtures(nextSeasonClubIds, {
    seed: input.seed + 101,
  });

  return {
    seasonKey: input.seasonKey,
    championClubId,
    superFinal,
    relegatedClubIds,
    promotedClubIds,
    expiredContractPlayerIds,
    updatedPlayers,
    nextSeasonClubIds,
    nextSeasonFixtures,
  };
}
