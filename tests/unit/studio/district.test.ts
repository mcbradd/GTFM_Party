import assert from "node:assert/strict";
import test from "node:test";
import { chairs } from "../../../src/games/edition/atlas/estuary.ts";
import { millOrders } from "./millOrders.ts";

test("G39 all six must verify the live opening before its maker can move an unused supply", async () => {
  const o = await millOrders("A", "EMl", "L", 1, null);
  const r = await o.stageTrip();
  const at = o.publicState().readyAt;
  assert.equal(o.placeSupply(0, at, 20), false);
  for (const i of chairs.slice(1)) assert(o.confirmField(i, r));
  assert.equal(o.confirmField(0, { ...r, digest: "0".repeat(64) }), false);
  assert.equal(o.placeSupply(0, at, 20), false);
  assert(o.confirmField(0, r));
  assert.equal(o.placeSupply(0, at - 1, 20), false);
  for (const i of chairs.slice(1)) assert.equal(o.placeSupply(i, at, 20), false);
  for (const x of [-1, 4, 47, NaN, 21, Infinity]) assert.equal(o.placeSupply(0, at, x), false);
  assert(o.placeSupply(0, at, 20));
  const run = await o.startWheel(at);
  try {
    assert.equal(o.placeSupply(0, at, 30), false);
    let f = run.read();
    while (f.tick < 400 && f.owner === null) {
      f = run.step(
        f.riders.map((p) => ({
          axis: 1,
          jump: false,
          pull: Math.abs(p.x - 10) < 0.4 || Math.abs(p.x - 20) < 0.4,
        })),
      );
    }
    assert.equal(f.owner, 0);
  } finally {
    run.dispose();
  }
});
test("G39 changing the socket cannot restore an exhausted class", async () => {
  const o = await millOrders("B", "EMw", "S", 2, 4);
  const r = await o.stageTrip();
  for (const i of chairs) assert(o.confirmField(i, r));
  const at = o.publicState().readyAt;
  assert.equal(o.placeSupply(0, at, 30), false);
  const run = await o.startFork(at);
  try {
    assert.equal(run.read().owner, 4);
  } finally {
    run.dispose();
  }
});
