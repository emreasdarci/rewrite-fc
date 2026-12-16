import {
  buildMasterSeasonCalendar,
  computeFixtureKickoffTimestamps,
  type CoachProfile,
  type InternationalBreakReport,
  type MasterSeasonCalendar,
  type MatchEvent,
  type ScheduleConfig,
  type ScheduleMode,
  type TeamTactics,
} from '@rewrite-fc/engine';
import {
  buildSeededUniverse,
  type SeededClub,
  type SeededFixture,
  type SeededPlayer,
} from '../seeder/seasonSeeder.js';

export interface StoredLineup {
  fixtureId: string;
  clubId: string;
  startingPlayerIds: string[];
  benchPlayerIds: string[];
  tactics: TeamTactics;
}

export interface UniverseMember {
  userId: string;
  username: string;
  clubId: string | null;
  ready: boolean;
}

export interface StoredUniverse {
  id: string;
  name: string;
  seasonKey: string;
  inviteCode: string;
  status: 'LOBBY' | 'ACTIVE';
  ownerUserId: string;
  memberUserIds: Set<string>;
  members: Map<string, UniverseMember>;
  currentRound: number;
  scheduleMode: ScheduleMode;
  scheduleConfig: ScheduleConfig;
  seed: number;
  clubs: SeededClub[];
  coaches: CoachProfile[];
  fixtures: SeededFixture[];
  masterCalendar: MasterSeasonCalendar;
  calendarCursor: number;
  activeInternationalBreak: InternationalBreakReport | null;
  preMatchTrainedFixtures: Set<string>;
  lineups: Map<string, StoredLineup>;
  matchEvents: Map<string, MatchEvent[]>;
}

export interface CreateUniverseParams {
  name: string;
  seasonKey: string;
  clubSourceKey?: string;
  ownerUserId: string;
  ownerUsername?: string;
  scheduleMode?: ScheduleMode;
  scheduleConfig?: ScheduleConfig;
  seed: number;
}

export class ClubAlreadyTakenError extends Error {
  readonly code = 'CLUB_ALREADY_TAKEN';
  constructor(message = 'Bu kulüp başka bir menajer tarafından seçilmiş.') {
    super(message);
    this.name = 'ClubAlreadyTakenError';
  }
}

export class InMemoryUniverseStore {
  private readonly universes = new Map<string, StoredUniverse>();
  private readonly inviteCodeToId = new Map<string, string>();
  private readonly activeClubLocks = new Set<string>();
  private counter = 0;

  createUniverse(params: CreateUniverseParams): StoredUniverse {
    this.counter += 1;
    const id = `90000000-0000-4000-8000-${this.counter.toString(16).padStart(12, '0')}`;
    const inviteCode = `RF${(1000 + this.counter).toString(36).toUpperCase().padStart(4, '0')}`.slice(0, 6);
    const bundle = buildSeededUniverse(
      params.seasonKey,
      params.clubSourceKey,
      params.ownerUserId,
      params.seed,
    );

    const scheduleMode: ScheduleMode = params.scheduleMode ?? 'INSTANT_READY';
    const scheduleConfig: ScheduleConfig = params.scheduleConfig ?? {};
    const scheduledTimes = computeFixtureKickoffTimestamps(
      bundle.fixtures.map((f) => ({ id: f.id, roundNumber: f.roundNumber })),
      Date.now(),
      scheduleMode,
      scheduleConfig,
    );
    const timeById = new Map(scheduledTimes.map((t) => [t.fixtureId, t]));
    for (const f of bundle.fixtures) {
      const slot = timeById.get(f.id);
      if (slot) {
        f.kickoffAt = new Date(slot.kickoffAtMs).toISOString();
        f.slotLabelTr = slot.slotLabelTr;
      }
    }

    const ownerClub = bundle.clubs.find((c) => c.managerUserId === params.ownerUserId);
    const members = new Map<string, UniverseMember>();
    members.set(params.ownerUserId, {
      userId: params.ownerUserId,
      username: params.ownerUsername ?? 'Kurucu',
      clubId: ownerClub?.id ?? null,
      ready: false,
    });

    const universe: StoredUniverse = {
      id,
      name: params.name,
      seasonKey: bundle.seasonKey,
      inviteCode,
      status: 'LOBBY',
      ownerUserId: params.ownerUserId,
      memberUserIds: new Set([params.ownerUserId]),
      members,
      currentRound: 1,
      scheduleMode,
      scheduleConfig,
      seed: bundle.seed,
      clubs: bundle.clubs,
      coaches: bundle.coaches,
      fixtures: bundle.fixtures,
      masterCalendar: buildMasterSeasonCalendar(bundle.seasonKey),
      calendarCursor: 0,
      activeInternationalBreak: null,
      preMatchTrainedFixtures: new Set(),
      lineups: new Map(),
      matchEvents: new Map(),
    };

    this.universes.set(id, universe);
    this.inviteCodeToId.set(inviteCode, id);
    return universe;
  }

  getUniverseByInviteCode(inviteCode: string): StoredUniverse | undefined {
    const id = this.inviteCodeToId.get(inviteCode.trim().toUpperCase());
    return id ? this.universes.get(id) : undefined;
  }

  joinUniverse(universeId: string, userId: string, username: string): StoredUniverse | undefined {
    const u = this.universes.get(universeId);
    if (!u) return undefined;
    u.memberUserIds.add(userId);
    if (!u.members.has(userId)) {
      u.members.set(userId, { userId, username, clubId: null, ready: false });
    }
    return u;
  }

  /**
   * Atomic unique club claim mirroring PostgreSQL `SELECT ... FOR UPDATE` +
   * unique constraint on `(universe_id, club_id)`.
   */
  async claimClubAtomic(
    universeId: string,
    userId: string,
    clubId: string,
  ): Promise<SeededClub> {
    const lockKey = `${universeId}:${clubId}`;
    if (this.activeClubLocks.has(lockKey)) {
      throw new ClubAlreadyTakenError();
    }
    this.activeClubLocks.add(lockKey);
    try {
      await Promise.resolve();
      const u = this.universes.get(universeId);
      if (!u) throw new Error('UNIVERSE_NOT_FOUND');
      const club = u.clubs.find((c) => c.id === clubId);
      if (!club) throw new Error('CLUB_NOT_FOUND');
      if (club.managerUserId !== null && club.managerUserId !== userId) {
        throw new ClubAlreadyTakenError();
      }
      // Release previous club if user had one
      for (const c of u.clubs) {
        if (c.managerUserId === userId && c.id !== clubId) {
          c.managerUserId = null;
        }
      }
      club.managerUserId = userId;
      const member = u.members.get(userId);
      if (member) {
        member.clubId = club.id;
        member.ready = true;
      }
      return club;
    } finally {
      this.activeClubLocks.delete(lockKey);
    }
  }

  getUniverse(id: string): StoredUniverse | undefined {
    return this.universes.get(id);
  }

  isMember(universeId: string, userId: string): boolean {
    const u = this.universes.get(universeId);
    return u ? u.memberUserIds.has(userId) : false;
  }

  getClubPlayers(universe: StoredUniverse, clubId: string): SeededPlayer[] {
    const club = universe.clubs.find((c) => c.id === clubId);
    return club ? club.players : [];
  }

  saveLineup(universeId: string, lineup: StoredLineup): void {
    const u = this.universes.get(universeId);
    if (!u) return;
    u.lineups.set(`${lineup.fixtureId}:${lineup.clubId}`, lineup);
  }

  getLineup(
    universeId: string,
    fixtureId: string,
    clubId: string,
  ): StoredLineup | undefined {
    const u = this.universes.get(universeId);
    return u?.lineups.get(`${fixtureId}:${clubId}`);
  }

  saveMatchResult(
    universeId: string,
    fixtureId: string,
    homeGoals: number,
    awayGoals: number,
    hashChain: string,
    events: MatchEvent[],
  ): void {
    const u = this.universes.get(universeId);
    if (!u) return;
    const fixture = u.fixtures.find((f) => f.id === fixtureId);
    if (!fixture) return;
    fixture.status = 'COMPLETED';
    fixture.homeGoals = homeGoals;
    fixture.awayGoals = awayGoals;
    fixture.hashChain = hashChain;
    u.matchEvents.set(fixtureId, events);
  }
}
