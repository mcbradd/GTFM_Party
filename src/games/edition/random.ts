export function randomRoll(seed: number) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let a = Math.imul(state ^ (state >>> 15), 1 | state);
    a ^= a + Math.imul(a ^ (a >>> 7), 61 | a);
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  };
}

// Separate streams so adding e.g. a rock never moves the finish.
export function rangeFor(seed: number, stream: number) {
  const roll = randomRoll(seed ^ Math.imul(stream, 0x9e3779b1));
  return (min: number, max: number) => min + Math.floor(roll() * (max - min + 1));
}
