import { describe, expect, it } from 'vitest';
import { buildServer } from '../src/index.js';
import { loadServerEnv } from '../src/config.js';
import { InMemoryUniverseStore } from '../src/store/universeStore.js';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';
const FRIEND_A = '22222222-2222-4222-8222-222222222222';
const FRIEND_B = '33333333-3333-4333-8333-333333333333';

describe('Group Lobby & Unique Club Claim Concurrency (FLOW-2)', () => {
  it('enforces unique club lock on simultaneous claims (200 + 409 CLUB_ALREADY_TAKEN) and assigns unclaimed clubs to AI on start', async () => {
    const store = new InMemoryUniverseStore();
    const app = buildServer(loadServerEnv({ NODE_ENV: 'test' }), store);

    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/universes',
      headers: { 'x-user-id': OWNER_ID },
      payload: {
        name: 'Kardeşler Ligi',
        seasonKey: '2010-11',
        clubSourceKey: '2010-11-fenerbahce',
        seed: 201011,
      },
    });
    expect(createRes.statusCode).toBe(201);
    const created = createRes.json<{ id: string; inviteCode: string }>();
    expect(created.inviteCode).toHaveLength(6);

    // Both friends join via 6-char invite code
    const joinA = await app.inject({
      method: 'POST',
      url: '/v1/universes/join',
      headers: { 'x-user-id': FRIEND_A },
      payload: { inviteCode: created.inviteCode, username: 'friend_a' },
    });
    const joinB = await app.inject({
      method: 'POST',
      url: '/v1/universes/join',
      headers: { 'x-user-id': FRIEND_B },
      payload: { inviteCode: created.inviteCode, username: 'friend_b' },
    });
    expect(joinA.statusCode).toBe(200);
    expect(joinB.statusCode).toBe(200);

    const universe = store.getUniverse(created.id)!;
    const targetClub = universe.clubs.find((c) => c.managerUserId === null)!;

    // Two friends simultaneously try to claim the exact same club
    const [claimA, claimB] = await Promise.all([
      app.inject({
        method: 'POST',
        url: `/v1/universes/${created.id}/clubs/${targetClub.id}/claim`,
        headers: { 'x-user-id': FRIEND_A },
      }),
      app.inject({
        method: 'POST',
        url: `/v1/universes/${created.id}/clubs/${targetClub.id}/claim`,
        headers: { 'x-user-id': FRIEND_B },
      }),
    ]);

    const codes = [claimA.statusCode, claimB.statusCode].sort();
    expect(codes).toEqual([200, 409]);

    const conflictRes = claimA.statusCode === 409 ? claimA : claimB;
    expect(conflictRes.json<{ error: string }>().error).toBe('CLUB_ALREADY_TAKEN');

    // Non-owner cannot start season -> 403
    const nonOwnerStart = await app.inject({
      method: 'POST',
      url: `/v1/universes/${created.id}/start`,
      headers: { 'x-user-id': FRIEND_A },
    });
    expect(nonOwnerStart.statusCode).toBe(403);

    // Owner starts season -> remaining 16 clubs assigned to AI
    const ownerStart = await app.inject({
      method: 'POST',
      url: `/v1/universes/${created.id}/start`,
      headers: { 'x-user-id': OWNER_ID },
    });
    expect(ownerStart.statusCode).toBe(200);
    expect(ownerStart.json<{ humanClubCount: number; aiClubCount: number }>()).toMatchObject({
      humanClubCount: 2,
      aiClubCount: 16,
    });
  });
});
