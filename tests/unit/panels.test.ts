import assert from "node:assert/strict";
import test from "node:test";
import { summary } from "../../src/games/gtfm_party/panels.ts";

const scores = [-1, 2, 0, 2, -5, 0];
function report(arrived: boolean) {
  return summary(
    {
      turn: 3,
      scores,
      delta: arrived ? 2 : -3,
      runners: [true, true, true, arrived, false, false].map((done) => ({
        done,
        wait: 0,
        cell: 0,
      })),
    },
    3,
  );
}
test("fourth maker gets two misses or loses three finishes", () => {
  const result = report(true);
  assert.equal(result.maker, "P4 · You");
  assert.deepEqual(
    result.players.map((p) => p.done),
    [true, true, true, true, false, false],
  );
  assert.equal(result.reason, "2 others missed × +1 = +2");
  assert.equal(result.total, "0 + 2 = 2");
  assert.equal(report(false).reason, "3 others finished × −1 = −3");
  assert.equal(report(false).total, "5 − 3 = 2");
});
test("all tied winners keep their scores and seat identity", () => {
  assert.deepEqual(
    report(true)
      .players.filter((p) => p.won)
      .map((p) => [p.name, p.score]),
    [
      ["P2", 2],
      ["P4 · You", 2],
    ],
  );
});
