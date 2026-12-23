import assert from "node:assert/strict";
import test from "node:test";
import { sandboxWorld } from "../../../scripts/observe-sandbox.ts";

const seats = Array.from({ length: 6 }, (_, i) => `P${i + 1} · 1 made\nNear item 2`);
const holding = seats.with(1, "P2 · 1 made\nHolding item 1");
const lifted = { loose: [2, 3, 4, 5, 6], holders: [2] };
const released = { loose: [1, 2, 3, 4, 5, 6], holders: [] };

test("G17 all six views agree on the exact pickup, including the holder's Drop prompt", () => {
  for (let seat = 1; seat <= 6; seat++) {
    const cards = seat === 2 ? holding.with(1, "P2 · 1 made\nF Drop 1 (Q next)") : holding;
    assert.deepEqual(sandboxWorld(lifted, cards, 6), [[2, 1]]);
  }
  assert.deepEqual(sandboxWorld({ loose: [], holders: [2] }, ["P2 · 0 made\nF Drop"], 1), [[2, 1]]);
});

test("G17 identical build counts cannot hide a divergent or duplicate crate identity", () => {
  for (const loose of [
    [2, 3, 3, 5, 6],
    [2, 3, 4, 5, 7],
    [2, 3, 4, 5],
  ]) {
    assert.throws(() => sandboxWorld({ ...lifted, loose }, holding, 6));
  }
  assert.throws(() => sandboxWorld(lifted, holding.with(1, "P2 · 1 made\nF Drop 4"), 6));
  assert.throws(() => sandboxWorld(lifted, holding.with(1, "P2 · 1 made\nF Drop"), 6));
  assert.throws(() => sandboxWorld({ ...lifted, holders: [3] }, holding, 6));
});

test("G17 no ghost copy or stale holder survives departure and seat reuse", () => {
  assert.throws(() => sandboxWorld({ ...released, holders: [2] }, holding, 6));
  assert.throws(() => sandboxWorld(lifted, seats, 6));
  assert.throws(() => sandboxWorld(released, holding, 6));
  assert.deepEqual(sandboxWorld(released, seats.toSpliced(1, 1), 6), []);
  assert.deepEqual(sandboxWorld(released, seats.with(1, "P2 · 0 made\nF Grab 1"), 6), []);
});

test("H09 concurrent grabs keep one owner per crate in creation order", () => {
  const competing = holding.with(4, "P5 · 1 made\nF Drop 2");
  const both = { loose: [3, 4, 5, 6], holders: [2, 5] };
  assert.deepEqual(sandboxWorld(both, competing, 6), [
    [2, 1],
    [5, 2],
  ]);
  assert.throws(() => sandboxWorld(both, competing.with(4, "P5 · 1 made\nF Drop 1"), 6));
  assert.throws(() => sandboxWorld({ ...both, loose: [4, 3, 5, 6] }, competing, 6));
});
