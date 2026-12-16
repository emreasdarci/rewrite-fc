import {
  FREE_AGENT_COACH_POOL,
  createMulberry32,
  generateFixtures,
  getSeasonData,
  getSeasonRule,
  nextInt,
  type ClubData,
  type CoachProfile,
  type CoachTacticalStyle,
  type PlayerRoleGroup,
} from '@rewrite-fc/engine';

export interface SeededPlayer {
  id: string;
  clubId: string;
  sourceKey: string;
  realName: string;
  aliasName: string;
  position: string;
  roleGroup: PlayerRoleGroup;
  isForeign: boolean;
  overall: number;
  /** Hidden from all client API responses */
  potential: number;
  stamina: number;
  fatigue: number;
  form: number;
  injuredDays: number;
  onInternationalDuty: boolean;
  verifiedCore: boolean;
  weeklyWageMinor: bigint;
}

export interface SeededClub {
  id: string;
  sourceKey: string;
  realName: string;
  aliasName: string;
  primaryColor: string;
  secondaryColor: string;
  badgePattern: string;
  reputation: number;
  budgetMinor: bigint;
  wageLimitMinor: bigint;
  managerUserId: string | null;
  players: SeededPlayer[];
}

export interface SeededFixture {
  id: string;
  roundNumber: number;
  homeClubId: string;
  awayClubId: string;
  status: 'SCHEDULED' | 'COMPLETED';
  homeGoals: number | null;
  awayGoals: number | null;
  seed: number;
  hashChain: string | null;
  kickoffAt: string | null;
  slotLabelTr: string | null;
}

export interface SeededUniverseBundle {
  seasonKey: string;
  seed: number;
  clubs: SeededClub[];
  coaches: CoachProfile[];
  fixtures: SeededFixture[];
}

const POSITION_CYCLE: readonly string[] = [
  'GK', 'GK',
  'CB', 'CB', 'LB', 'RB', 'CB', 'LB', 'RB',
  'CDM', 'CM', 'CM', 'CAM', 'LM', 'RM', 'CM', 'CDM',
  'LW', 'RW', 'ST', 'ST', 'ST', 'LW', 'RW', 'GK',
];

export function mapPositionToRoleGroup(pos: string): PlayerRoleGroup {
  const upper = pos.toUpperCase();
  if (upper === 'GK') return 'GK';
  if (['CB', 'LB', 'RB', 'LWB', 'RWB', 'DEF'].includes(upper)) return 'DEF';
  if (['CDM', 'CM', 'CAM', 'LM', 'RM', 'MID'].includes(upper)) return 'MID';
  return 'FWD';
}

function deterministicUuid(prefixHex: string, index: number): string {
  const tail = index.toString(16).padStart(12, '0');
  return `${prefixHex}-0000-4000-8000-${tail}`;
}

function clamp(v: number, min: number, max: number): number {
  if (v < min) return min;
  if (v > max) return max;
  return v;
}

function buildClubSquad(
  club: ClubData,
  clubId: string,
  contractMax: number | null,
  rng: () => number,
  clubIndex: number,
): SeededPlayer[] {
  const targetSize = Math.max(club.squadGenerationPolicy.targetSquadSize, 25);
  const baseStrength = club.squadGenerationPolicy.calibratedTeamStrength;
  const wageBase = BigInt(club.wageLimitMinor) / BigInt(targetSize);

  const players: SeededPlayer[] = club.keyPlayers.map((kp, idx) => {
    const potential = clamp(kp.overall + nextInt(rng, 9), kp.overall, 99);
    return {
      id: deterministicUuid(
        `1000${clubIndex.toString(16).padStart(4, '0')}`,
        idx + 1,
      ),
      clubId,
      sourceKey: kp.sourceKey,
      realName: kp.realName,
      aliasName: kp.aliasName,
      position: kp.position,
      roleGroup: mapPositionToRoleGroup(kp.position),
      isForeign: kp.isForeign,
      overall: kp.overall,
      potential,
      stamina: 10_000,
      fatigue: 1500,
      form: 5000,
      injuredDays: 0,
      onInternationalDuty: false,
      verifiedCore: kp.verifiedCore,
      weeklyWageMinor: wageBase > 0n ? wageBase : 1000n,
    };
  });

  let foreignCount = players.filter((p) => p.isForeign).length;

  while (players.length < targetSize) {
    const slotNum = players.length + 1;
    const position = POSITION_CYCLE[(slotNum - 1) % POSITION_CYCLE.length] ?? 'CM';
    const canAddForeign = contractMax === null || foreignCount < contractMax;
    // Keep auto-filled players predominantly domestic while respecting foreign quota
    const isForeign = canAddForeign && nextInt(rng, 100) < 15;
    if (isForeign) {
      foreignCount += 1;
    }

    const offset = nextInt(rng, 9) - 5; // [-5, +3] around calibratedTeamStrength
    const overall = clamp(baseStrength + offset, 50, 92);
    const potential = clamp(overall + nextInt(rng, 11), overall, 99);

    players.push({
      id: deterministicUuid(
        `1000${clubIndex.toString(16).padStart(4, '0')}`,
        slotNum,
      ),
      clubId,
      sourceKey: `${club.sourceKey}-gen-${String(slotNum).padStart(2, '0')}`,
      realName: `${club.realName} Akademi #${slotNum}`,
      aliasName: `${club.aliasName} Oyuncu #${slotNum}`,
      position,
      roleGroup: mapPositionToRoleGroup(position),
      isForeign,
      overall,
      potential,
      stamina: 10_000,
      fatigue: 1500,
      form: 5000,
      injuredDays: 0,
      onInternationalDuty: false,
      verifiedCore: false,
      weeklyWageMinor: wageBase > 0n ? wageBase : 1000n,
    });
  }

  return players;
}

/**
 * Deterministically seeds a complete historical season (clubs, 25-player calibrated squads
 * respecting foreign quotas, and double round-robin fixtures).
 */
export function buildSeededUniverse(
  seasonKey: string,
  selectedClubSourceKey: string | undefined,
  ownerUserId: string,
  seed: number,
): SeededUniverseBundle {
  const season = getSeasonData(seasonKey);
  const rule = getSeasonRule(seasonKey);
  const rng = createMulberry32(seed);

  if (selectedClubSourceKey !== undefined) {
    const selectedExists = season.clubs.some(
      (c) => c.sourceKey === selectedClubSourceKey,
    );
    if (!selectedExists) {
      throw new Error(
        `Club "${selectedClubSourceKey}" not found in season "${seasonKey}"`,
      );
    }
  }

  const clubs: SeededClub[] = season.clubs.map((club, idx) => {
    const clubId = deterministicUuid('20000000', idx + 1);
    const players = buildClubSquad(
      club,
      clubId,
      rule.foreignRule.contractMax,
      rng,
      idx + 1,
    );

    return {
      id: clubId,
      sourceKey: club.sourceKey,
      realName: club.realName,
      aliasName: club.aliasName,
      primaryColor: club.visuals.primaryColor,
      secondaryColor: club.visuals.secondaryColor,
      badgePattern: club.visuals.pattern,
      reputation: club.reputation,
      budgetMinor: BigInt(club.budgetMinor),
      wageLimitMinor: BigInt(club.wageLimitMinor),
      managerUserId:
        selectedClubSourceKey !== undefined &&
        club.sourceKey === selectedClubSourceKey
          ? ownerUserId
          : null,
      players,
    };
  });

  const generated = generateFixtures(
    clubs.map((c) => c.id),
    { seed },
  );

  let fixtureIdx = 1;
  const fixtures: SeededFixture[] = [];
  for (const round of generated.rounds) {
    for (const m of round.matches) {
      fixtures.push({
        id: deterministicUuid('30000000', fixtureIdx),
        roundNumber: round.roundNumber,
        homeClubId: m.homeTeamId,
        awayClubId: m.awayTeamId,
        status: 'SCHEDULED',
        homeGoals: null,
        awayGoals: null,
        seed: seed + fixtureIdx * 31,
        hashChain: null,
        kickoffAt: null,
        slotLabelTr: null,
      });
      fixtureIdx += 1;
    }
  }

  const stylesCycle: readonly CoachTacticalStyle[] = [
    'Gegenpress',
    'Topa Hakimiyet',
    'Kontra Atak',
    'Katı Savunma',
  ];
  const formationsCycle = ['4-2-3-1', '4-3-3', '4-4-2', '3-5-2'] as const;

  const clubCoaches: CoachProfile[] = season.clubs.map((club, idx) => {
    const clubId = clubs[idx]!.id;
    const rating = clamp(club.reputation - 4 + nextInt(rng, 7), 62, 92);
    const weeklyWageMinor = BigInt(rating) * 5_000n;
    return {
      id: deterministicUuid('40000000', idx + 1),
      realName: club.manager ?? `${club.realName} Teknik Direktörü`,
      aliasName: `${club.aliasName} TD`,
      clubId,
      preferredFormation: formationsCycle[idx % formationsCycle.length]!,
      tacticalStyle: stylesCycle[idx % stylesCycle.length]!,
      rating,
      weeklyWageMinor,
      buyoutFeeMinor: weeklyWageMinor * 8n,
      severanceFeeMinor: weeklyWageMinor * 4n,
    };
  });

  const freeAgentCoaches: CoachProfile[] = FREE_AGENT_COACH_POOL.map((fa, idx) => ({
    id: deterministicUuid('41000000', idx + 1),
    realName: fa.realName,
    aliasName: fa.aliasName,
    clubId: null,
    preferredFormation: fa.preferredFormation,
    tacticalStyle: fa.tacticalStyle,
    rating: fa.rating,
    weeklyWageMinor: fa.weeklyWageMinor,
    buyoutFeeMinor: fa.signingFeeMinor,
    severanceFeeMinor: fa.weeklyWageMinor * 4n,
  }));

  const coaches: CoachProfile[] = [...clubCoaches, ...freeAgentCoaches];

  return {
    seasonKey,
    seed,
    clubs,
    coaches,
    fixtures,
  };
}
