import { describe, expect, it } from 'vitest';
import { buildServer } from '../src/index.js';
import { loadServerEnv } from '../src/config.js';
import { InMemoryUniverseStore } from '../src/store/universeStore.js';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';

describe('Pre-Season Fast-Forward & Chronological Match Calendar (FLOW-4)', () => {
  it('fast-forwards solo PRE_SEASON -> IN_SEASON and updates live standings after each chronological match', async () => {
    const store = new InMemoryUniverseStore();
    const app = buildServer(loadServerEnv({ NODE_ENV: 'test' }), store);

    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/universes',
      headers: { 'x-user-id': OWNER_ID },
      payload: {
        name: 'Chronological Test',
        seasonKey: '2010-11',
        clubSourceKey: '2010-11-fenerbahce',
        seed: 201011,
      },
    });
    const { id: universeId } = createRes.json<{ id: string }>();

    // Fast-forward solo league to Round 1
    const ffRes = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/fast-forward`,
      headers: { 'x-user-id': OWNER_ID },
      payload: {},
    });
    expect(ffRes.statusCode).toBe(200);
    expect(ffRes.json<{ phase: string }>().phase).toBe('IN_SEASON');

    // Execute first match (Friday 20:00) -> only 2 teams have played === 1 in live standings!
    const m1 = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/calendar/next-match`,
      headers: { 'x-user-id': OWNER_ID },
    });
    expect(m1.statusCode).toBe(200);
    const m1Body = m1.json<{
      kickoffSlot: { labelTr: string };
      liveStandings: Array<{ played: number }>;
    }>();
    expect(m1Body.kickoffSlot.labelTr).toBe('Cuma 20:00');
    expect(m1Body.liveStandings.filter((s) => s.played === 1)).toHaveLength(2);
    expect(m1Body.liveStandings.filter((s) => s.played === 0)).toHaveLength(16);

    // Execute second match (Saturday 16:00) -> 4 teams have played === 1
    const m2 = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/calendar/next-match`,
      headers: { 'x-user-id': OWNER_ID },
    });
    expect(m2.statusCode).toBe(200);
    const m2Body = m2.json<{
      kickoffSlot: { labelTr: string };
      liveStandings: Array<{ played: number }>;
    }>();
    expect(m2Body.kickoffSlot.labelTr).toBe('Cumartesi 16:00');
    expect(m2Body.liveStandings.filter((s) => s.played === 1)).toHaveLength(4);
  });
});
