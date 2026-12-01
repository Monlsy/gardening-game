// random.js — seeded random numbers (mulberry32) so ?seed=N replays the same garden.
// Every random choice in the game (weather, pests, bees) goes through one of these.

/** mulberry32: a small fast seeded PRNG. Returns a function yielding [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build the game's RNG from a seed value (number or string). */
export function makeRng(seed) {
  let n = 0;
  if (typeof seed === 'number' && Number.isFinite(seed)) n = seed | 0;
  else if (typeof seed === 'string') {
    for (let i = 0; i < seed.length; i++) n = (Math.imul(n, 31) + seed.charCodeAt(i)) | 0;
  } else n = (Date.now() % 2147483647) | 0;
  return mulberry32(n || 1);
}

/** Integer in [min, max] inclusive. */
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one element of an array. */
export function randPick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

/** Weighted pick: entries are [value, weight]. */
export function randWeighted(rng, entries) {
  let total = 0;
  for (const [, w] of entries) total += w;
  let roll = rng() * total;
  for (const [v, w] of entries) {
    roll -= w;
    if (roll <= 0) return v;
  }
  return entries[entries.length - 1][0];
}
