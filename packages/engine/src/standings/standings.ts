import type { TieBreakCriterion } from '../schemas/rules.js';

export interface CompletedMatchResult {
  homeTeamId: string;
  awayTeamId: string;
  homeGoals: number;
  awayGoals: number;
}

export interface StandingRow {
  rank: number;
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
}

interface MutableStats {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
}

function buildStatsMap(
  teamIds: readonly string[],
  matches: readonly CompletedMatchResult[],
  initialPoints?: Readonly<Record<string, number>>,
): Map<string, MutableStats> {
  const map = new Map<string, MutableStats>();
  for (const teamId of teamIds) {
    map.set(teamId, {
      teamId,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDiff: 0,
      points: initialPoints?.[teamId] ?? 0,
    });
  }

  for (const match of matches) {
    const home = map.get(match.homeTeamId);
    const away = map.get(match.awayTeamId);
    if (!home || !away) {
      continue;
    }

    home.played += 1;
    away.played += 1;
    home.goalsFor += match.homeGoals;
    home.goalsAgainst += match.awayGoals;
    away.goalsFor += match.awayGoals;
    away.goalsAgainst += match.homeGoals;

    if (match.homeGoals > match.awayGoals) {
      home.won += 1;
      home.points += 3;
      away.lost += 1;
    } else if (match.homeGoals < match.awayGoals) {
      away.won += 1;
      away.points += 3;
      home.lost += 1;
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
    }
  }

  for (const stats of map.values()) {
    stats.goalDiff = stats.goalsFor - stats.goalsAgainst;
  }

  return map;
}

function getNumericMetric(
  stats: MutableStats,
  criterion: Exclude<TieBreakCriterion, 'headToHead'>,
): number {
  switch (criterion) {
    case 'points':
      return stats.points;
    case 'goalDiff':
      return stats.goalDiff;
    case 'goalsFor':
      return stats.goalsFor;
  }
}

function sortGroupByCriteria(
  group: MutableStats[],
  criteria: readonly TieBreakCriterion[],
  allMatches: readonly CompletedMatchResult[],
): MutableStats[] {
  if (group.length <= 1) {
    return group;
  }

  if (criteria.length === 0) {
    return [...group].sort((a, b) => a.teamId.localeCompare(b.teamId));
  }

  const [current, ...remaining] = criteria;
  if (!current) {
    return [...group].sort((a, b) => a.teamId.localeCompare(b.teamId));
  }

  if (current === 'headToHead') {
    const tiedIds = new Set(group.map((g) => g.teamId));
    const h2hMatches = allMatches.filter(
      (m) => tiedIds.has(m.homeTeamId) && tiedIds.has(m.awayTeamId),
    );
    const h2hStats = buildStatsMap(
      group.map((g) => g.teamId),
      h2hMatches,
    );

    // Partition by H2H points, then H2H goalDiff, then H2H goalsFor
    const byH2H = [...group].sort((a, b) => {
      const sa = h2hStats.get(a.teamId)!;
      const sb = h2hStats.get(b.teamId)!;
      if (sb.points !== sa.points) return sb.points - sa.points;
      if (sb.goalDiff !== sa.goalDiff) return sb.goalDiff - sa.goalDiff;
      if (sb.goalsFor !== sa.goalsFor) return sb.goalsFor - sa.goalsFor;
      return 0;
    });

    const buckets: MutableStats[][] = [];
    for (const item of byH2H) {
      const prevBucket = buckets[buckets.length - 1];
      if (!prevBucket) {
        buckets.push([item]);
        continue;
      }
      const prev = h2hStats.get(prevBucket[0]!.teamId)!;
      const curr = h2hStats.get(item.teamId)!;
      if (
        prev.points === curr.points &&
        prev.goalDiff === curr.goalDiff &&
        prev.goalsFor === curr.goalsFor
      ) {
        prevBucket.push(item);
      } else {
        buckets.push([item]);
      }
    }

    return buckets.flatMap((bucket) =>
      sortGroupByCriteria(bucket, remaining, allMatches),
    );
  }

  const sorted = [...group].sort(
    (a, b) => getNumericMetric(b, current) - getNumericMetric(a, current),
  );

  const buckets: MutableStats[][] = [];
  for (const item of sorted) {
    const prevBucket = buckets[buckets.length - 1];
    if (!prevBucket) {
      buckets.push([item]);
      continue;
    }
    if (
      getNumericMetric(prevBucket[0]!, current) ===
      getNumericMetric(item, current)
    ) {
      prevBucket.push(item);
    } else {
      buckets.push([item]);
    }
  }

  return buckets.flatMap((bucket) =>
    sortGroupByCriteria(bucket, remaining, allMatches),
  );
}

/**
 * Computes league standings with era-accurate tie-breaker ordering:
 * - 1990s (1992-93, 1995-96): points -> goalDiff -> goalsFor -> headToHead
 * - 2005-06+: points -> headToHead -> goalDiff -> goalsFor
 */
export function computeStandings(
  teamIds: readonly string[],
  matches: readonly CompletedMatchResult[],
  tieBreakOrder: readonly TieBreakCriterion[],
  initialPoints?: Readonly<Record<string, number>>,
): StandingRow[] {
  const statsMap = buildStatsMap(teamIds, matches, initialPoints);
  const sorted = sortGroupByCriteria(
    Array.from(statsMap.values()),
    tieBreakOrder,
    matches,
  );

  return sorted.map((row, index) => ({
    rank: index + 1,
    teamId: row.teamId,
    played: row.played,
    won: row.won,
    drawn: row.drawn,
    lost: row.lost,
    goalsFor: row.goalsFor,
    goalsAgainst: row.goalsAgainst,
    goalDiff: row.goalDiff,
    points: row.points,
  }));
}
