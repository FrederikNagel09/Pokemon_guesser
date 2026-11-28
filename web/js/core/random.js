/**
 * Create a random number generator (seeded mulberry32, or Math.random without seed).
 * @param {number} [seed] Integer seed; omit for non-deterministic randomness.
 * @returns {() => number} Function returning a float in [0, 1).
 */
export function createRng(seed) {
  if (seed === undefined) return Math.random;
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher–Yates shuffle that leaves the input untouched.
 * @param {Array} array Items to shuffle.
 * @param {() => number} rng Random source.
 * @returns {Array} New shuffled array.
 */
export function shuffle(array, rng) {
  const out = [...array];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Pick k unique items.
 * @param {Array} array Items to pick from.
 * @param {number} k Number of items (capped at array length).
 * @param {() => number} rng Random source.
 * @returns {Array} New array with k unique items.
 */
export function sample(array, k, rng) {
  return shuffle(array, rng).slice(0, k);
}
