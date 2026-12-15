import { describe, expect, it } from 'vitest';
import { DEFAULT_LIVE_PACING_SECONDS } from '@rewrite-fc/engine';
import { buildServer } from '../src/index.js';
import { loadServerEnv } from '../src/config.js';
import { ExpoPushService } from '../src/services/pushService.js';
import { InMemoryUniverseStore } from '../src/store/universeStore.js';
import {
  WorkerFenceManager,
  buildMatchWorkerConfig,
} from '../src/worker/matchWorker.js';

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';

describe('Multiplayer Leagues, Live WS, Worker Fence & Social UGC (E3.1–E3.3)', () => {
  it('enforces worker_fence lease protection and Upstash-friendly idle polling', () => {
    const env = loadServerEnv({
      NODE_ENV: 'test',
      REDIS_URL: 'rediss://default:pass@test.upstash.io:6379',
      WORKER_IDLE_POLL_MS: '30000',
    });
    const cfg = buildMatchWorkerConfig(env);
    expect(cfg.drainDelayMs).toBe(30_000);
    expect(cfg.redisUrl).toContain('rediss://');

    const manager = new WorkerFenceManager();
    const fenceWorker1 = manager.acquireLease('fixture-1');
    // Worker 1 crashes; Worker 2 acquires a newer lease
    const fenceWorker2 = manager.acquireLease('fixture-1');

    // Stale Worker 1 tries to finalize -> rejected
    const staleAttempt = manager.tryFinalize('fixture-1', 'worker-1', fenceWorker1);
    expect(staleAttempt).toEqual({ finalized: false, reason: 'STALE_WORKER_FENCE' });

    // Active Worker 2 finalizes -> succeeds
    const validAttempt = manager.tryFinalize('fixture-1', 'worker-2', fenceWorker2);
    expect(validAttempt).toEqual({ finalized: true });

    // Double-finalize attempt -> rejected
    const doubleAttempt = manager.tryFinalize('fixture-1', 'worker-2', fenceWorker2);
    expect(doubleAttempt).toEqual({ finalized: false, reason: 'MATCH_ALREADY_FINALIZED' });
  });

  it('supports Live WS /v1/ws SUBSCRIBE (afterSeq resync), SNAPSHOT, EVENT, COMMAND, and ACK', async () => {
    const store = new InMemoryUniverseStore();
    const app = buildServer(loadServerEnv({ NODE_ENV: 'test' }), store);

    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/universes',
      headers: { 'x-user-id': USER_A },
      payload: {
        name: 'WS Test',
        seasonKey: '2023-24',
        clubSourceKey: '2023-24-galatasaray',
        seed: 777,
      },
    });
    const { id: universeId } = createRes.json<{ id: string }>();
    const fixtureId = store.getUniverse(universeId)!.fixtures[0]!.id;

    // Simulate match first so events exist for afterSeq resync
    await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/fixtures/${fixtureId}/simulate`,
      headers: { 'x-user-id': USER_A },
    });

    const subRes = await app.inject({
      method: 'POST',
      url: '/v1/ws',
      headers: { 'x-user-id': USER_A },
      payload: {
        type: 'SUBSCRIBE',
        universeId,
        fixtureId,
        afterSeq: 5,
      },
    });
    expect(subRes.statusCode).toBe(200);
    const { messages } = subRes.json<{
      messages: Array<{ type: string; seq?: number; pacingSeconds?: number; ok?: boolean }>;
    }>();
    expect(messages[0]?.type).toBe('SNAPSHOT');
    expect(messages[0]?.pacingSeconds).toBe(DEFAULT_LIVE_PACING_SECONDS);
    const eventMsgs = messages.filter((m) => m.type === 'EVENT');
    expect(eventMsgs.length).toBeGreaterThan(0);
    expect(eventMsgs.every((m) => (m.seq ?? 0) > 5)).toBe(true);
    expect(messages[messages.length - 1]?.type).toBe('ACK');

    // Send live COMMAND
    const cmdRes = await app.inject({
      method: 'POST',
      url: '/v1/ws',
      headers: { 'x-user-id': USER_A },
      payload: {
        type: 'COMMAND',
        commandId: 'cmd-1',
        universeId,
        fixtureId,
        step: 120,
        side: 'home',
        payload: { kind: 'TACTIC_CHANGE', mentality: 'attacking' },
      },
    });
    expect(cmdRes.statusCode).toBe(200);
    expect(cmdRes.json<{ messages: Array<{ type: string; ok: boolean }> }>().messages[0]).toEqual({
      type: 'ACK',
      refId: 'cmd-1',
      ok: true,
    });
  });

  it('supports multiplayer private leagues, Ready-Up, AI takeover at deadline, and Expo Push', async () => {
    const app = buildServer(loadServerEnv({ NODE_ENV: 'test' }));

    const createLeague = await app.inject({
      method: 'POST',
      url: '/v1/leagues',
      headers: { 'x-user-id': USER_A },
      payload: {
        name: 'Dostlar Ligi',
        seasonKey: '2010-11',
        clubSourceKey: '2010-11-fenerbahce',
        nextMatchdayUtc: '2026-12-16T18:00:00.000Z',
      },
    });
    expect(createLeague.statusCode).toBe(201);
    const { id: leagueId, inviteCode } = createLeague.json<{
      id: string;
      inviteCode: string;
    }>();

    const joinRes = await app.inject({
      method: 'POST',
      url: '/v1/leagues/join',
      headers: { 'x-user-id': USER_B },
      payload: { inviteCode, clubSourceKey: '2010-11-trabzonspor' },
    });
    expect(joinRes.statusCode).toBe(200);

    // Only USER_A marks ready; USER_B stays unready at deadline
    await app.inject({
      method: 'POST',
      url: `/v1/leagues/${leagueId}/ready`,
      headers: { 'x-user-id': USER_A },
    });

    const advanceRes = await app.inject({
      method: 'POST',
      url: `/v1/leagues/${leagueId}/advance`,
      headers: { 'x-user-id': USER_A },
    });
    expect(advanceRes.statusCode).toBe(200);
    expect(advanceRes.json<{ aiTakenOverClubs: string[] }>().aiTakenOverClubs).toEqual([
      '2010-11-trabzonspor',
    ]);

    // Expo Push service
    const push = new ExpoPushService();
    push.registerToken(USER_A, 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]');
    const reminders = push.queueMatchReminder15m(USER_A, 'u-1', 'f-1', 'FB vs TS');
    const offers = push.queueIncomingTransferOffer(USER_A, 'u-1', 'o-1', 'Alex de Souza');
    expect(reminders).toHaveLength(1);
    expect(offers).toHaveLength(1);
  });

  it('supports Store-Compliant Social UGC: Press templates, Block, Report, and Account Deletion', async () => {
    const app = buildServer(loadServerEnv({ NODE_ENV: 'test' }));

    const tplRes = await app.inject({ method: 'GET', url: '/v1/social/press-templates' });
    expect(tplRes.statusCode).toBe(200);
    expect(tplRes.json<{ templates: unknown[] }>().templates.length).toBeGreaterThanOrEqual(4);

    const blockRes = await app.inject({
      method: 'PUT',
      url: `/v1/blocks/${USER_B}`,
      headers: { 'x-user-id': USER_A },
    });
    expect(blockRes.statusCode).toBe(200);
    expect(blockRes.json<{ blocked: boolean }>().blocked).toBe(true);

    const reportRes = await app.inject({
      method: 'POST',
      url: '/v1/reports',
      headers: { 'x-user-id': USER_A },
      payload: { targetUserId: USER_B, reason: 'ABUSE', details: 'Offensive behavior' },
    });
    expect(reportRes.statusCode).toBe(201);

    const deleteRes = await app.inject({
      method: 'DELETE',
      url: '/v1/me',
      headers: { 'x-user-id': USER_A },
    });
    expect(deleteRes.statusCode).toBe(200);
    expect(deleteRes.json<{ deleted: boolean }>().deleted).toBe(true);

    // Deleted user cannot post press conferences anymore
    const afterDelete = await app.inject({
      method: 'POST',
      url: '/v1/social/press-conference',
      headers: { 'x-user-id': USER_A },
      payload: { universeId: 'u-1', templateId: 'pc-01' },
    });
    expect(afterDelete.statusCode).toBe(410);
  });
});
