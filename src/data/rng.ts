// Deterministic seeded PRNG so the seeded world is stable across reloads
// and we can tune generators to hit the A6 volume anchors exactly.

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed: number) {
  const rand = mulberry32(seed);
  return {
    next: rand,
    /** float in [min, max) */
    range: (min: number, max: number) => min + rand() * (max - min),
    /** integer in [min, max] inclusive */
    int: (min: number, max: number) => Math.floor(min + rand() * (max - min + 1)),
    pick: <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)],
    /** true with probability p */
    chance: (p: number) => rand() < p,
    /** non-round-ish amount with given magnitude */
    amount: (min: number, max: number) => {
      const base = min + rand() * (max - min);
      // bias away from round numbers
      const jitter = (rand() - 0.5) * (max - min) * 0.013;
      return Math.round((base + jitter) * 100) / 100;
    },
  };
}

export type Rng = ReturnType<typeof makeRng>;
