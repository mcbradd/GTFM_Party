import assert from "node:assert/strict";
import test from "node:test";
import { raceScores } from "../../../src/core/raceScores.ts";

const seats = [0, 1, 2, 3, 4, 5];

// An independent match card for the 15 unordered pairs. A tied pair pays
// neither person. The maker outcome is applied once outside those pairs.
function tally(maker: number, ticks: readonly (number | null)[]) {
  const points = seats.map(() => 0);
  for (const a of seats) {
    for (let b = a + 1; b < seats.length; b++) {
      const left = ticks[a];
      const right = ticks[b];
      if (left === right) continue;
      if (right === null || (left !== null && left < right)) points[a]++;
      else points[b]++;
    }
  }
  points[maker] += ticks[maker] === null ? -5 : 1;
  return points;
}

test("G23 each maker pays for a miss or earns one extra point, including six last-tick ties", () => {
  for (const maker of seats) {
    for (let mask = 0; mask < 64; mask++) {
      for (const times of [
        [0, 0, 1, 2398, 2399, 2399],
        [2399, 2399, 2399, 2399, 2399, 2399],
        [2399, 12, 18, 0, 3, 4],
      ]) {
        const ticks = Object.freeze(seats.map((s) => (mask & (1 << s) ? times[s] : null)));
        assert.deepEqual(
          raceScores(maker, ticks),
          tally(maker, ticks),
          JSON.stringify({ maker, ticks }),
        );
      }
    }
  }
});
