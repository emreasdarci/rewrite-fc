import { createMulberry32, nextInt } from '../prng.js';

export type EuropeanCompetitionTier = 'CHAMPIONS' | 'EUROPE' | 'CONFERENCE';

export interface EuropeanFixture {
  id: string;
  competition: EuropeanCompetitionTier;
  matchday: number;
  /** Preceding weekend league round after which this mid-week match is played */
  afterLeagueRound: number;
  homeClubId: string;
  awayClubId: string;
  seed: number;
}

export interface EuropeanCalendarResult {
  seasonKey: string;
  availableTiers: EuropeanCompetitionTier[];
  fixtures: EuropeanFixture[];
}

export function getAvailableEuropeanTiers(
  seasonKey: string,
): EuropeanCompetitionTier[] {
  const startYear = Number(seasonKey.slice(0, 4));
  if (startYear >= 2021) {
    return ['CHAMPIONS', 'EUROPE', 'CONFERENCE'];
  }
  return ['CHAMPIONS', 'EUROPE'];
}

/**
 * Generates mid-week continental cup fixtures integrated into the league calendar.
 * Qualified domestic clubs face continental opponents on mid-week dates between league rounds.
 */
export function generateMidweekEuropeanFixtures(
  qualifiedClubIds: readonly string[],
  seasonKey: string,
  seed: number,
): EuropeanCalendarResult {
  const availableTiers = getAvailableEuropeanTiers(seasonKey);
  const rng = createMulberry32(seed);
  const fixtures: EuropeanFixture[] = [];

  // Mid-week slots spaced across the season (after rounds 4, 6, 8, 10, 12, 14)
  const midweekSlots = [4, 6, 8, 10, 12, 14];

  qualifiedClubIds.forEach((clubId, idx) => {
    const tier =
      idx === 0
        ? 'CHAMPIONS'
        : idx === 1
          ? 'EUROPE'
          : (availableTiers[2] ?? 'EUROPE');

    midweekSlots.forEach((afterLeagueRound, matchIdx) => {
      const opponentId = `continental-${tier.toLowerCase()}-${idx + 1}-opp-${(matchIdx % 3) + 1}`;
      const isHome = matchIdx % 2 === 0;
      fixtures.push({
        id: `eu-${seasonKey}-${clubId}-md${matchIdx + 1}`,
        competition: tier,
        matchday: matchIdx + 1,
        afterLeagueRound,
        homeClubId: isHome ? clubId : opponentId,
        awayClubId: isHome ? opponentId : clubId,
        seed: seed + nextInt(rng, 100_000),
      });
    });
  });

  return {
    seasonKey,
    availableTiers,
    fixtures,
  };
}

/**
 * Applies mid-week European match fatigue to a player's stamina (fixed-point 0..10000).
 * Squad rotation (resting players mid-week) preserves weekend league freshness.
 */
export function applyMidweekFatigue(
  currentStamina: number,
  playedMidweekMinutes: number,
): number {
  if (playedMidweekMinutes <= 0) {
    return Math.min(10_000, currentStamina + 600);
  }
  const drain = Math.floor((playedMidweekMinutes * 2200) / 90);
  return Math.max(2000, currentStamina - drain);
}
