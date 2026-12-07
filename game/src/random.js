// A tiny seeded random source, so a screenshot seed always builds the same
// match picture. Nothing here reads the clock or the network.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    // mulberry32: small, fast, and fully deterministic for a given seed.
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(random, items) {
  return items[Math.floor(random() * items.length)];
}
