import { getSeasonRule } from '../data/seasons.js';
import { FIXED_POINT_SCALE, createMulberry32, nextInt } from '../prng.js';

export type MasterCalendarEventType =
  | 'TRANSFER_WINDOW'
  | 'LEAGUE_MATCHDAY'
  | 'INTERNATIONAL_BREAK'
  | 'SUPER_FINAL';

export interface MasterCalendarEvent {
  index: number;
  dayOffset: number;
  type: MasterCalendarEventType;
  labelTr: string;
  roundNumber?: number;
  breakNumber?: number;
}

export interface MasterSeasonCalendar {
  seasonKey: string;
  events: MasterCalendarEvent[];
  internationalBreakAfterRounds: number[];
}

export const DEFAULT_INTERNATIONAL_BREAK_ROUNDS: readonly number[] = [4, 8, 13, 27];

/**
 * Builds a deterministic, strictly chronological Master Season Calendar anchored to
 * the season's fixed fixture schedule (including 2020-21 42-round BYE weeks and
 * 2011-12 6-round Süper Final) plus official International Breaks.
 * Progression never reorders, skips, or drifts fixtures.
 */
export function buildMasterSeasonCalendar(seasonKey: string): MasterSeasonCalendar {
  const rule = getSeasonRule(seasonKey);
  const events: MasterCalendarEvent[] = [];
  let index = 0;
  let dayOffset = 0;

  // 1. Opening Summer Transfer Window (Pre-Season)
  events.push({
    index: index++,
    dayOffset,
    type: 'TRANSFER_WINDOW',
    labelTr: 'Yaz Transfer Dönemi',
  });
  dayOffset += 7;

  const breakRounds = DEFAULT_INTERNATIONAL_BREAK_ROUNDS.filter(
    (r) => r < rule.regularRounds,
  );
  const breakSet = new Set(breakRounds);
  const winterWindowAfterRound = Math.floor(rule.regularRounds / 2);
  let breakNumber = 0;

  for (let round = 1; round <= rule.regularRounds; round++) {
    events.push({
      index: index++,
      dayOffset,
      type: 'LEAGUE_MATCHDAY',
      roundNumber: round,
      labelTr: `${round}. Hafta`,
    });
    dayOffset += 7;

    if (breakSet.has(round)) {
      breakNumber += 1;
      events.push({
        index: index++,
        dayOffset,
        type: 'INTERNATIONAL_BREAK',
        breakNumber,
        labelTr: `Milli Takım Arası #${breakNumber}`,
      });
      dayOffset += 10;
    }

    if (round === winterWindowAfterRound) {
      events.push({
        index: index++,
        dayOffset,
        type: 'TRANSFER_WINDOW',
        labelTr: 'Ara Transfer Dönemi',
      });
      dayOffset += 7;
    }
  }

  // 2011-12 Süper Final (6 playoff rounds)
  if (rule.hasSuperFinal && rule.superFinalConfig) {
    for (let sfRound = 1; sfRound <= rule.superFinalConfig.rounds; sfRound++) {
      events.push({
        index: index++,
        dayOffset,
        type: 'SUPER_FINAL',
        roundNumber: sfRound,
        labelTr: `Süper Final ${sfRound}. Hafta`,
      });
      dayOffset += 5;
    }
  }

  return {
    seasonKey,
    events,
    internationalBreakAfterRounds: breakRounds,
  };
}

export interface InternationalCandidatePlayer {
  id: string;
  clubId: string;
  displayName: string;
  position: string;
  overall: number;
  isForeign: boolean;
  injuredDays?: number;
}

export interface InternationalCallUpEntry {
  playerId: string;
  clubId: string;
  displayName: string;
  position: string;
  overall: number;
  nationalTeamTag: string;
  returnDayOffset: number;
}

export interface InternationalBreakReport {
  breakNumber: number;
  calledUp: InternationalCallUpEntry[];
  countByClub: Record<string, number>;
}

const FOREIGN_NATIONAL_TEAMS: readonly string[] = [
  'Brezilya',
  'Almanya',
  'Hollanda',
  'Portekiz',
  'Arjantin',
  'Hırvatistan',
  'Senegal',
  'Fransa',
];

/**
 * Deterministically calls up eligible high-rating players (overall >= 76, not injured)
 * across all clubs during an International Break.
 */
export function selectInternationalCallUps(
  players: readonly InternationalCandidatePlayer[],
  breakNumber: number,
  currentDayOffset: number,
  seed: number,
): InternationalBreakReport {
  const rng = createMulberry32(seed + breakNumber * 97);

  // Eligible: overall >= 76 and healthy, sorted deterministically (overall desc, id asc)
  const eligible = players
    .filter((p) => p.overall >= 76 && (p.injuredDays ?? 0) === 0)
    .sort((a, b) => {
      if (b.overall !== a.overall) return b.overall - a.overall;
      return a.id.localeCompare(b.id);
    });

  const calledUp: InternationalCallUpEntry[] = [];
  const countByClub: Record<string, number> = {};

  for (const p of eligible) {
    const clubCount = countByClub[p.clubId] ?? 0;
    // Cap per club at 6 players so clubs can still train remaining squad
    if (clubCount >= 6) continue;

    // Higher overall -> higher deterministic call-up probability (overall 76 -> 55%, 82+ -> 95%)
    const callUpProb = Math.min(9500, 5500 + (p.overall - 76) * 650);
    if (nextInt(rng, FIXED_POINT_SCALE) < callUpProb) {
      const nationalTeamTag = p.isForeign
        ? FOREIGN_NATIONAL_TEAMS[nextInt(rng, FOREIGN_NATIONAL_TEAMS.length)]!
        : 'Türkiye';

      calledUp.push({
        playerId: p.id,
        clubId: p.clubId,
        displayName: p.displayName,
        position: p.position,
        overall: p.overall,
        nationalTeamTag,
        returnDayOffset: currentDayOffset + 10,
      });
      countByClub[p.clubId] = clubCount + 1;
    }
  }

  return {
    breakNumber,
    calledUp,
    countByClub,
  };
}

export interface InternationalReturnOutcome {
  playerId: string;
  fatigueAdded: number;
  minorKnockDays: number;
}

/**
 * Resolves a player's return from international duty with realistic match fatigue
 * and a small seeded probability (~8%) of returning with a minor knock.
 */
export function resolveInternationalDutyReturn(
  playerId: string,
  seed: number,
): InternationalReturnOutcome {
  const rng = createMulberry32(seed);
  const fatigueAdded = 1400 + nextInt(rng, 1001); // +1400..+2400
  const hasMinorKnock = nextInt(rng, FIXED_POINT_SCALE) < 800; // 8%
  const minorKnockDays = hasMinorKnock ? 3 + nextInt(rng, 5) : 0; // 3..7 days
  return {
    playerId,
    fatigueAdded,
    minorKnockDays,
  };
}
