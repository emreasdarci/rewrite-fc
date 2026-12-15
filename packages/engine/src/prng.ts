/**
 * Fixed-point arithmetic scale (10000 = 1.0000) used across @rewrite-fc/engine.
 */
export const FIXED_POINT_SCALE = 10_000;

/**
 * Deterministic seeded PRNG (mulberry32).
 * Returns a function yielding unsigned 32-bit integers in [0, 0xFFFFFFFF].
 */
export function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

/**
 * Deterministic integer in [0, maxExclusive - 1] using mulberry32.
 */
export function nextInt(rng: () => number, maxExclusive: number): number {
  if (maxExclusive <= 0) {
    throw new Error(`maxExclusive must be positive, received ${maxExclusive}`);
  }
  return rng() % maxExclusive;
}

/**
 * Deterministic Fisher-Yates shuffle returning a new array.
 */
export function deterministicShuffle<T>(items: readonly T[], seed: number): T[] {
  const result = [...items];
  const rng = createMulberry32(seed);
  for (let i = result.length - 1; i > 0; i--) {
    const j = nextInt(rng, i + 1);
    const tmp = result[i]!;
    result[i] = result[j]!;
    result[j] = tmp;
  }
  return result;
}
