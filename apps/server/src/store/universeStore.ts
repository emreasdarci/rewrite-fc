import type { MatchEvent, TeamTactics } from '@rewrite-fc/engine';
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

export interface StoredUniverse {
  id: string;
  name: string;
  seasonKey: string;
  ownerUserId: string;
  memberUserIds: Set<string>;
  currentRound: number;
  seed: number;
  clubs: SeededClub[];
  fixtures: SeededFixture[];
  lineups: Map<string, StoredLineup>;
  matchEvents: Map<string, MatchEvent[]>;
}

export interface CreateUniverseParams {
  name: string;
  seasonKey: string;
  clubSourceKey: string;
  ownerUserId: string;
  seed: number;
}

export class InMemoryUniverseStore {
  private readonly universes = new Map<string, StoredUniverse>();
  private counter = 0;

  createUniverse(params: CreateUniverseParams): StoredUniverse {
    this.counter += 1;
    const id = `90000000-0000-4000-8000-${this.counter.toString(16).padStart(12, '0')}`;
    const bundle = buildSeededUniverse(
      params.seasonKey,
      params.clubSourceKey,
      params.ownerUserId,
      params.seed,
    );

    const universe: StoredUniverse = {
      id,
      name: params.name,
      seasonKey: bundle.seasonKey,
      ownerUserId: params.ownerUserId,
      memberUserIds: new Set([params.ownerUserId]),
      currentRound: 1,
      seed: bundle.seed,
      clubs: bundle.clubs,
      fixtures: bundle.fixtures,
      lineups: new Map(),
      matchEvents: new Map(),
    };

    this.universes.set(id, universe);
    return universe;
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
