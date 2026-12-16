import { describe, expect, it } from 'vitest';
import { buildServer } from '../src/index.js';
import { loadServerEnv } from '../src/config.js';
import { InMemoryUniverseStore } from '../src/store/universeStore.js';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';

describe('FLOW-5 Server Integration: Coaches Market, International Breaks & Pre-Match Training', () => {
  it('fires current coach and poaches a rival coach with balanced double-entry ledgers', async () => {
    const store = new InMemoryUniverseStore();
    const app = buildServer(loadServerEnv({ NODE_ENV: 'test' }), store);

    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/universes',
      headers: { 'x-user-id': OWNER_ID },
      payload: {
        name: 'Coach Market Test',
        seasonKey: '2010-11',
        clubSourceKey: '2010-11-fenerbahce',
        seed: 201011,
      },
    });
    const { id: universeId } = createRes.json<{ id: string }>();
    const universe = store.getUniverse(universeId)!;
    const myClub = universe.clubs.find((c) => c.managerUserId === OWNER_ID)!;
    const rivalCoach = universe.coaches.find(
      (c) => c.clubId !== null && c.clubId !== myClub.id,
    )!;
    const rivalClub = universe.clubs.find((c) => c.id === rivalCoach.clubId)!;

    // Cannot hire while still employing current coach -> 409
    const blockedHire = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/coaches/${rivalCoach.id}/hire`,
      headers: { 'x-user-id': OWNER_ID },
      payload: { clubId: myClub.id },
    });
    expect(blockedHire.statusCode).toBe(409);

    // 1. Fire current coach (pays severance via balanced ledger)
    const fireRes = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/coaches/fire`,
      headers: { 'x-user-id': OWNER_ID },
      payload: { clubId: myClub.id },
    });
    expect(fireRes.statusCode).toBe(200);
    const fireBody = fireRes.json<{
      fired: boolean;
      ledgerEntries: Array<{ amountMinor: string }>;
    }>();
    expect(fireBody.fired).toBe(true);
    const fireSum = fireBody.ledgerEntries.reduce(
      (acc, e) => acc + BigInt(e.amountMinor),
      0n,
    );
    expect(fireSum).toBe(0n);

    // 2. Poach rival club's coach (pays buyoutFeeMinor to rival club)
    const rivalBudgetBefore = rivalClub.budgetMinor;
    const poachRes = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/coaches/${rivalCoach.id}/hire`,
      headers: { 'x-user-id': OWNER_ID },
      payload: { clubId: myClub.id },
    });
    expect(poachRes.statusCode).toBe(200);
    const poachBody = poachRes.json<{
      hired: boolean;
      poachedFromClubId: string;
      feePaidMinor: string;
      ledgerEntries: Array<{ amountMinor: string }>;
    }>();
    expect(poachBody.hired).toBe(true);
    expect(poachBody.poachedFromClubId).toBe(rivalClub.id);
    expect(rivalClub.budgetMinor).toBe(
      rivalBudgetBefore + BigInt(poachBody.feePaidMinor),
    );
    const poachSum = poachBody.ledgerEntries.reduce(
      (acc, e) => acc + BigInt(e.amountMinor),
      0n,
    );
    expect(poachSum).toBe(0n);
  });

  it('advances strictly chronologically into International Break, locks called-up players from pre-match training, and enforces once-per-fixture training', async () => {
    const store = new InMemoryUniverseStore();
    const app = buildServer(loadServerEnv({ NODE_ENV: 'test' }), store);

    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/universes',
      headers: { 'x-user-id': OWNER_ID },
      payload: {
        name: 'Intl Break & PreMatch Test',
        seasonKey: '2010-11',
        clubSourceKey: '2010-11-fenerbahce',
        seed: 201011,
      },
    });
    const { id: universeId } = createRes.json<{ id: string }>();
    const universe = store.getUniverse(universeId)!;
    const myClub = universe.clubs.find((c) => c.managerUserId === OWNER_ID)!;
    const firstFixture = universe.fixtures[0]!;

    // Calendar starts at index 0 (TRANSFER_WINDOW), advances chronologically: R1, R2, R3, R4, then INTERNATIONAL_BREAK #1
    let currentType = '';
    let intlCount = 0;
    for (let step = 0; step < 5; step++) {
      const adv = await app.inject({
        method: 'POST',
        url: `/v1/universes/${universeId}/calendar/advance`,
        headers: { 'x-user-id': OWNER_ID },
      });
      expect(adv.statusCode).toBe(200);
      const body = adv.json<{
        currentEvent: { type: string };
        activeInternationalBreak: { calledUp: unknown[]; countByClub: Record<string, number> } | null;
      }>();
      currentType = body.currentEvent.type;
      if (body.activeInternationalBreak) {
        intlCount = body.activeInternationalBreak.countByClub[myClub.id] ?? 0;
      }
    }

    expect(currentType).toBe('INTERNATIONAL_BREAK');
    expect(intlCount).toBeGreaterThan(0);

    // Pre-match training during International Break excludes called-up players
    const trainRes = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/fixtures/${firstFixture.id}/pre-match-training`,
      headers: { 'x-user-id': OWNER_ID },
      payload: { clubId: myClub.id, focus: 'TAKTIK_PROVA' },
    });
    expect(trainRes.statusCode).toBe(200);
    const trainBody = trainRes.json<{
      preMatchTrained: boolean;
      result: { participatedCount: number; excludedCount: number };
    }>();
    expect(trainBody.preMatchTrained).toBe(true);
    expect(trainBody.result.excludedCount).toBe(intlCount);
    expect(trainBody.result.participatedCount).toBe(25 - intlCount);

    // Running pre-match training a second time for the same fixture returns 409
    const duplicateTrain = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/fixtures/${firstFixture.id}/pre-match-training`,
      headers: { 'x-user-id': OWNER_ID },
      payload: { clubId: myClub.id, focus: 'HAFIF_TER_IDMANI' },
    });
    expect(duplicateTrain.statusCode).toBe(409);
  });
});
