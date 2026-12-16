import { describe, expect, it } from 'vitest';
import { buildServer } from '../src/index.js';
import { loadServerEnv } from '../src/config.js';
import { AuthAuditStore } from '../src/services/authService.js';
import { InMemoryUniverseStore } from '../src/store/universeStore.js';

describe('FLOW-6: Galatasaray 2010-11 Persistence, Zero Pre-Reserved Clubs, Guest Isolation & Schedule Cadence', () => {
  it('starts with 0 pre-reserved clubs and persists Galatasaray (non-index-0) in 2010-11 across all endpoints', async () => {
    const store = new InMemoryUniverseStore();
    const authStore = new AuthAuditStore();
    const app = buildServer(
      loadServerEnv({ NODE_ENV: 'test', JWT_SECRET: 'test-flow6-secret-key-123456' }),
      store,
      authStore,
    );

    // 1. One-tap guest login
    const guestRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/guest',
      headers: { 'x-forwarded-for': '85.100.12.34' },
    });
    expect(guestRes.statusCode).toBe(201);
    const guest = guestRes.json<{
      token: string;
      user: { id: string; isGuest: boolean; displayName: string };
    }>();
    expect(guest.user.isGuest).toBe(true);

    // 2. Create 2010-11 universe WITHOUT pre-selecting a club -> all 18 clubs start 100% open
    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/universes',
      headers: { 'x-user-id': guest.user.id },
      payload: {
        name: '2010-11 GS Kariyer',
        seasonKey: '2010-11',
        scheduleMode: 'HOURLY',
        scheduleConfig: { intervalHours: 2 },
        seed: 201011,
      },
    });
    expect(createRes.statusCode).toBe(201);
    const created = createRes.json<{
      id: string;
      scheduleMode: string;
      clubs: Array<{
        id: string;
        sourceKey: string;
        displayName: string;
        ownerUserId: string | null;
        isReserved: boolean;
      }>;
    }>();
    expect(created.scheduleMode).toBe('HOURLY');
    // Zero pre-reserved clubs!
    expect(created.clubs).toHaveLength(18);
    expect(created.clubs.every((c) => c.ownerUserId === null && c.isReserved === false)).toBe(true);

    // Verify Fenerbahçe is index 0 and Galatasaray is NOT index 0
    expect(created.clubs[0]?.sourceKey).toBe('2010-11-fenerbahce');
    const gs = created.clubs.find((c) => c.sourceKey === '2010-11-galatasaray')!;
    expect(gs).toBeDefined();

    // 3. Claim Galatasaray
    const claimRes = await app.inject({
      method: 'POST',
      url: `/v1/universes/${created.id}/clubs/${gs.id}/claim`,
      headers: { 'x-user-id': guest.user.id },
    });
    expect(claimRes.statusCode).toBe(200);
    expect(claimRes.json<{ club: { displayName: string } }>().club.displayName).toBe('Galatasaray');

    // 4. Verify GET /v1/auth/me persists activeUniverseId + activeClubId === Galatasaray
    const meRes = await app.inject({
      method: 'GET',
      url: '/v1/auth/me',
      headers: { authorization: `Bearer ${guest.token}` },
    });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json<{ user: { activeUniverseId: string; activeClubId: string } }>().user).toMatchObject({
      activeUniverseId: created.id,
      activeClubId: gs.id,
    });

    // 5. Verify GET /v1/universes/:id returns Galatasaray as managedClub (never reverts to Fenerbahçe!)
    const getU = await app.inject({
      method: 'GET',
      url: `/v1/universes/${created.id}`,
      headers: { 'x-user-id': guest.user.id },
    });
    expect(getU.statusCode).toBe(200);
    const uBody = getU.json<{
      managedClub: { id: string; displayName: string };
      scheduleMode: string;
    }>();
    expect(uBody.managedClub.id).toBe(gs.id);
    expect(uBody.managedClub.displayName).toBe('Galatasaray');
    expect(uBody.scheduleMode).toBe('HOURLY');

    // 6. Start season -> simulate Round 1 GS match -> verify standings & managedClub unchanged
    const startRes = await app.inject({
      method: 'POST',
      url: `/v1/universes/${created.id}/start`,
      headers: { 'x-user-id': guest.user.id },
    });
    expect(startRes.statusCode).toBe(200);

    const fixRes = await app.inject({
      method: 'GET',
      url: `/v1/universes/${created.id}/fixtures?round=1`,
      headers: { 'x-user-id': guest.user.id },
    });
    const fixtures = fixRes.json<{
      fixtures: Array<{
        id: string;
        homeClubId: string;
        awayClubId: string;
        kickoffAt: string | null;
      }>;
    }>().fixtures;
    const gsFix = fixtures.find((f) => f.homeClubId === gs.id || f.awayClubId === gs.id)!;
    expect(gsFix.kickoffAt).not.toBeNull();

    const simRes = await app.inject({
      method: 'POST',
      url: `/v1/universes/${created.id}/fixtures/${gsFix.id}/simulate`,
      headers: { 'x-user-id': guest.user.id },
    });
    expect(simRes.statusCode).toBe(200);

    // Re-check GET /v1/universes/:id after Matchday 1 -> still Galatasaray!
    const afterMatch = await app.inject({
      method: 'GET',
      url: `/v1/universes/${created.id}`,
      headers: { 'x-user-id': guest.user.id },
    });
    expect(afterMatch.json<{ managedClub: { displayName: string } }>().managedClub.displayName).toBe(
      'Galatasaray',
    );
  });

  it('isolates two simultaneous guest sessions completely and logs GUEST_LOGIN audit IP', async () => {
    const store = new InMemoryUniverseStore();
    const authStore = new AuthAuditStore();
    const app = buildServer(loadServerEnv({ NODE_ENV: 'test' }), store, authStore);

    const g1 = (
      await app.inject({
        method: 'POST',
        url: '/v1/auth/guest',
        headers: { 'x-forwarded-for': '1.2.3.4' },
      })
    ).json<{ user: { id: string } }>();
    const g2 = (
      await app.inject({
        method: 'POST',
        url: '/v1/auth/guest',
        headers: { 'x-forwarded-for': '5.6.7.8' },
      })
    ).json<{ user: { id: string } }>();

    expect(g1.user.id).not.toBe(g2.user.id);

    const u1 = (
      await app.inject({
        method: 'POST',
        url: '/v1/universes',
        headers: { 'x-user-id': g1.user.id },
        payload: {
          name: 'Guest 1 Career',
          seasonKey: '2023-24',
          clubSourceKey: '2023-24-galatasaray',
          seed: 1,
        },
      })
    ).json<{ id: string }>();

    // Guest 2 cannot access Guest 1's universe -> 403
    const forbidden = await app.inject({
      method: 'GET',
      url: `/v1/universes/${u1.id}`,
      headers: { 'x-user-id': g2.user.id },
    });
    expect(forbidden.statusCode).toBe(403);

    const guestLogs = authStore.getAuditLogs().filter((l) => l.action === 'GUEST_LOGIN');
    expect(guestLogs).toHaveLength(2);
    expect(guestLogs[0]?.ipAddress).toBe('1.2.3.4');
    expect(guestLogs[1]?.ipAddress).toBe('5.6.7.8');
  });
});
