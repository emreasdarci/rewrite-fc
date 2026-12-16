import { describe, expect, it } from 'vitest';
import {
  checkTurkishProfanity,
  computeEscalatingMuteDurationMs,
} from '../src/index.js';

describe('Turkish Profanity Normalizer & Escalating Mute Table (FLOW-3)', () => {
  it('catches Turkish diacritics, leetspeak, spaced letters, and repeated chars', () => {
    expect(checkTurkishProfanity('Tebrikler harika maçtı!').blocked).toBe(false);
    expect(checkTurkishProfanity('s.1.k.t.i.r').blocked).toBe(true);
    expect(checkTurkishProfanity('a m k k k').blocked).toBe(true);
    expect(checkTurkishProfanity('0r0spu').blocked).toBe(true);
    expect(checkTurkishProfanity('pİç').blocked).toBe(true);
  });

  it('enforces exact escalating mute durations (1-2 warn, 3->1h, 4->24h, 5->7d, 6+->90d)', () => {
    const H = 3_600_000;
    const D = 24 * H;
    expect(computeEscalatingMuteDurationMs(1)).toBe(0);
    expect(computeEscalatingMuteDurationMs(2)).toBe(0);
    expect(computeEscalatingMuteDurationMs(3)).toBe(1 * H);
    expect(computeEscalatingMuteDurationMs(4)).toBe(1 * D);
    expect(computeEscalatingMuteDurationMs(5)).toBe(7 * D);
    expect(computeEscalatingMuteDurationMs(6)).toBe(90 * D);
    expect(computeEscalatingMuteDurationMs(9)).toBe(90 * D);
  });
});
