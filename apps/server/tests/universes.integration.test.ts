import { describe, expect, it } from 'vitest';
import { getSeasonRule } from '@rewrite-fc/engine';
import { buildServer } from '../src/index.js';
import { loadServerEnv } from '../src/config.js';
import { buildSeededUniverse } from '../src/seeder/seasonSeeder.js';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';
const INTRUDER_ID = '22222222-2222-4222-8222-222222222222';

describe('Season Seeder & Core Fastify API (E1.2)', () => {
  it('deterministically seeds 25-player squads respecting season foreign quota', () => {
    const rule1992 = getSeasonRule('1992-93');
    const a = buildSeededUniverse('1992-93', '1992-93-galatasaray', OWNER_ID, 199293);
    const b = buildSeededUniverse('1992-93', '1992-93-galatasaray', OWNER_ID, 199293);

    expect(a.clubs).toHaveLength(16);
    expect(a.fixtures).toHaveLength(240); // 16 teams -> 30 rounds * 8 matches
    expect(a).toEqual(b);

    for (const club of a.clubs) {
      expect(club.players).toHaveLength(25);
      const foreignCount = club.players.filter((p) => p.isForeign).length;
      if (rule1992.foreignRule.contractMax !== null) {
        expect(foreignCount).toBeLessThanOrEqual(rule1992.foreignRule.contractMax);
      }
    }
  });

  it('creates universe, hides potential, enforces tenant isolation, validates lineup, and simulates match', async () => {
    const app = buildServer(
      loadServerEnv({ NODE_ENV: 'test', DISPLAY_NAME_MODE: 'real' }),
    );

    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/universes',
      headers: { 'x-user-id': OWNER_ID },
      payload: {
        name: '2023-24 Pilot',
        seasonKey: '2023-24',
        clubSourceKey: '2023-24-galatasaray',
        seed: 202324,
      },
    });

    expect(createRes.statusCode).toBe(201);
    const created = createRes.json<{
      id: string;
      selectedClub: {
        id: string;
        displayName: string;
        players: Array<Record<string, unknown>>;
      };
    }>();

    expect(created.selectedClub.displayName).toBe('Galatasaray');
    expect(created.selectedClub.players).toHaveLength(25);
    // Never expose hidden `potential` to clients
    for (const player of created.selectedClub.players) {
      expect('potential' in player).toBe(false);
    }

    // Tenant isolation: intruder gets 403
    const forbiddenRes = await app.inject({
      method: 'GET',
      url: `/v1/universes/${created.id}/standings`,
      headers: { 'x-user-id': INTRUDER_ID },
    });
    expect(forbiddenRes.statusCode).toBe(403);

    // Fetch round 1 fixtures
    const fixturesRes = await app.inject({
      method: 'GET',
      url: `/v1/universes/${created.id}/fixtures?round=1`,
      headers: { 'x-user-id': OWNER_ID },
    });
    expect(fixturesRes.statusCode).toBe(200);
    const { fixtures } = fixturesRes.json<{
      fixtures: Array<{ id: string; homeClubId: string; awayClubId: string }>;
    }>();
    const myFixture = fixtures.find(
      (f) =>
        f.homeClubId === created.selectedClub.id ||
        f.awayClubId === created.selectedClub.id,
    )!;
    expect(myFixture).toBeDefined();

    // Build a valid 8+3 lineup (at least 3 domestic on pitch)
    const domesticIds = created.selectedClub.players
      .filter((p) => p.isForeign === false)
      .map((p) => String(p.id));
    const foreignIds = created.selectedClub.players
      .filter((p) => p.isForeign === true)
      .map((p) => String(p.id));

    const validStarting = [
      ...domesticIds.slice(0, 5),
      ...foreignIds.slice(0, 6),
    ];
    // Pad if fewer than 6 foreign players in seeded club
    while (validStarting.length < 11) {
      validStarting.push(domesticIds[validStarting.length]!);
    }

    const lineupRes = await app.inject({
      method: 'PUT',
      url: `/v1/universes/${created.id}/fixtures/${myFixture.id}/lineup`,
      headers: { 'x-user-id': OWNER_ID },
      payload: {
        clubId: created.selectedClub.id,
        startingPlayerIds: validStarting,
        benchPlayerIds: [],
      },
    });
    expect(lineupRes.statusCode).toBe(200);

    // Simulate match
    const simRes = await app.inject({
      method: 'POST',
      url: `/v1/universes/${created.id}/fixtures/${myFixture.id}/simulate`,
      headers: { 'x-user-id': OWNER_ID },
    });
    expect(simRes.statusCode).toBe(200);
    const simBody = simRes.json<{
      homeGoals: number;
      awayGoals: number;
      hashChain: string;
      eventCount: number;
    }>();
    expect(simBody.hashChain).toMatch(/^[0-9a-f]{64}$/);
    expect(simBody.eventCount).toBeGreaterThan(0);

    // Standings reflect the played match
    const standingsRes = await app.inject({
      method: 'GET',
      url: `/v1/universes/${created.id}/standings`,
      headers: { 'x-user-id': OWNER_ID },
    });
    expect(standingsRes.statusCode).toBe(200);
    const standingsBody = standingsRes.json<{
      standings: Array<{ teamId: string; played: number }>;
    }>();
    const playedTeams = standingsBody.standings.filter((s) => s.played === 1);
    expect(playedTeams).toHaveLength(2);
  });

  it('respects DISPLAY_NAME_MODE=alias across club and player responses', async () => {
    const app = buildServer(
      loadServerEnv({ NODE_ENV: 'test', DISPLAY_NAME_MODE: 'alias' }),
    );

    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/universes',
      headers: { 'x-user-id': OWNER_ID },
      payload: {
        name: 'Alias Mode Test',
        seasonKey: '1992-93',
        clubSourceKey: '1992-93-galatasaray',
        seed: 1992,
      },
    });

    expect(createRes.statusCode).toBe(201);
    const body = createRes.json<{
      displayNameMode: string;
      selectedClub: { displayName: string };
    }>();
    expect(body.displayNameMode).toBe('alias');
    expect(body.selectedClub.displayName).toBe('İstanbul Sarı-Kırmızı');
  });
});
