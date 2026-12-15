import { describe, expect, it } from 'vitest';
import { assertBalancedLedger } from '@rewrite-fc/engine';
import { buildServer } from '../src/index.js';
import { loadServerEnv } from '../src/config.js';
import { InMemoryUniverseStore } from '../src/store/universeStore.js';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';

describe('Atomic Transfers, Concurrency, Training & Scout API (E2.1 & E2.2)', () => {
  it('handles two simultaneous transfer offers on the same player: one succeeds (201), other gets 409', async () => {
    const store = new InMemoryUniverseStore();
    const app = buildServer(loadServerEnv({ NODE_ENV: 'test' }), store);

    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/universes',
      headers: { 'x-user-id': OWNER_ID },
      payload: {
        name: 'Transfer Concurrency Test',
        seasonKey: '2023-24',
        clubSourceKey: '2023-24-galatasaray',
        seed: 202324,
      },
    });
    expect(createRes.statusCode).toBe(201);
    const { id: universeId } = createRes.json<{ id: string }>();

    const universe = store.getUniverse(universeId)!;
    const buyerA = universe.clubs[0]!;
    const buyerB = universe.clubs[1]!;
    const seller = universe.clubs[2]!;
    const targetPlayer = seller.players[0]!;

    // Fire two simultaneous offers on the exact same player with different Idempotency-Keys
    const [resA, resB] = await Promise.all([
      app.inject({
        method: 'POST',
        url: `/v1/universes/${universeId}/transfers`,
        headers: {
          'x-user-id': OWNER_ID,
          'idempotency-key': 'offer-concurrent-A',
        },
        payload: {
          buyerClubId: buyerA.id,
          sellerClubId: seller.id,
          playerId: targetPlayer.id,
          feeMinor: '1000000',
        },
      }),
      app.inject({
        method: 'POST',
        url: `/v1/universes/${universeId}/transfers`,
        headers: {
          'x-user-id': OWNER_ID,
          'idempotency-key': 'offer-concurrent-B',
        },
        payload: {
          buyerClubId: buyerB.id,
          sellerClubId: seller.id,
          playerId: targetPlayer.id,
          feeMinor: '1000000',
        },
      }),
    ]);

    const statuses = [resA.statusCode, resB.statusCode].sort();
    expect(statuses).toEqual([201, 409]);

    // Idempotency replay on the winning key returns 200 with replayed: true
    const winnerKey = resA.statusCode === 201 ? 'offer-concurrent-A' : 'offer-concurrent-B';
    const winnerBuyerId = resA.statusCode === 201 ? buyerA.id : buyerB.id;
    const replayRes = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/transfers`,
      headers: {
        'x-user-id': OWNER_ID,
        'idempotency-key': winnerKey,
      },
      payload: {
        buyerClubId: winnerBuyerId,
        sellerClubId: seller.id,
        playerId: targetPlayer.id,
        feeMinor: '1000000',
      },
    });
    expect(replayRes.statusCode).toBe(200);
    expect(replayRes.json<{ replayed: boolean }>().replayed).toBe(true);
  });

  it('rejects unbalanced ledger transactions', () => {
    expect(() =>
      assertBalancedLedger([
        { accountCode: 'CLUB_CASH:a', amountMinor: -1000n },
        { accountCode: 'CLUB_CASH:b', amountMinor: 999n },
      ]),
    ).toThrow(/Unbalanced ledger/);
  });

  it('applies weekly training schedule and returns min-max scout report without leaking potential', async () => {
    const store = new InMemoryUniverseStore();
    const app = buildServer(loadServerEnv({ NODE_ENV: 'test' }), store);

    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/universes',
      headers: { 'x-user-id': OWNER_ID },
      payload: {
        name: 'Training & Scout Test',
        seasonKey: '2010-11',
        clubSourceKey: '2010-11-fenerbahce',
        seed: 201011,
      },
    });
    const { id: universeId } = createRes.json<{ id: string }>();
    const universe = store.getUniverse(universeId)!;
    const club = universe.clubs[0]!;
    const player = club.players[0]!;

    const trainRes = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/training`,
      headers: { 'x-user-id': OWNER_ID },
      payload: { clubId: club.id, focus: 'CONDITIONING' },
    });
    expect(trainRes.statusCode).toBe(200);
    expect(trainRes.json<{ appliedFocus: string }>().appliedFocus).toBe('CONDITIONING');

    const scoutRes = await app.inject({
      method: 'GET',
      url: `/v1/universes/${universeId}/scout/${player.id}?scoutLevel=70`,
      headers: { 'x-user-id': OWNER_ID },
    });
    expect(scoutRes.statusCode).toBe(200);
    const { report } = scoutRes.json<{
      report: {
        overallMin: number;
        overallMax: number;
        potentialMin: number;
        potentialMax: number;
        confidencePct: number;
      };
    }>();
    expect(report.overallMin).toBeLessThan(report.overallMax);
    expect(report.potentialMin).toBeLessThan(report.potentialMax);
    expect('potential' in report).toBe(false);
    expect('truePotential' in report).toBe(false);
  });
});
