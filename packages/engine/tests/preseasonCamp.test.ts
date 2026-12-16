import { describe, expect, it } from 'vitest';
import {
  FRIENDLY_OPPONENTS,
  INTERNATIONAL_FOREIGN_MARKET,
  resolveDelayedTransferOffer,
} from '../src/index.js';

describe('Pre-Season Camp: International Market, Friendlies & Delayed Offer Resolution', () => {
  it('provides international foreign players and both national & international friendly opponents', () => {
    expect(INTERNATIONAL_FOREIGN_MARKET.length).toBeGreaterThanOrEqual(8);
    expect(FRIENDLY_OPPONENTS.some((f) => f.scope === 'ULUSAL')).toBe(true);
    expect(FRIENDLY_OPPONENTS.some((f) => f.scope === 'ULUSLARARASI')).toBe(true);
  });

  it('deterministically resolves delayed transfer offers based on offer/asking ratio', () => {
    const fullOffer = resolveDelayedTransferOffer({
      offeredFeeMinor: 50_000_000n,
      askingFeeMinor: 50_000_000n,
      seed: 10,
    });
    expect(['ACCEPTED', 'COUNTER_OFFER']).toContain(fullOffer.decision);

    const lowOffer = resolveDelayedTransferOffer({
      offeredFeeMinor: 20_000_000n,
      askingFeeMinor: 50_000_000n,
      seed: 10,
    });
    expect(lowOffer.decision).toBe('REJECTED');
  });
});
