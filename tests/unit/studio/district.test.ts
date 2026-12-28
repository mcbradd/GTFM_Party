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

import { hasReed } from "../../../src/games/edition/atlas/panel.ts";
import { decode, encode, rideStream } from "../../../src/games/edition/atlas/ride.ts";
import { rideButton } from "../../../src/ui/input/rideButtons.ts";

test("G39 short taps survive sampling, holding does not synthesize a release", () => {
  const button = rideButton();
  button.change(true);
  button.change(false);
  assert(button.sample());
  assert(!button.sample());
  button.change(true);
  for (let i = 0; i < 60; i++) {
    button.change(true);
    assert(button.sample());
  }
  button.change(false);
  button.change(true);
  assert(!button.sample());
  assert(button.sample());
  button.change(false);
  button.change(true);
  button.clear();
  assert(!button.sample());
  for (let k = 0; k < 12; k++) assert.equal(encode(decode(k)), k);
  for (const bad of [-1, 12, 1.5, NaN, Infinity]) assert.throws(() => decode(bad));
});
test("G39 the reed exists only on an activated Sail crossing", () => {
  for (const kit of ["G", "L", "S"] as const) {
    assert(!hasReed(kit, false));
    assert.equal(hasReed(kit, true), kit === "S");
  }
});
test("G39 first input, late edge, repeated hold and the last valid tick", () => {
  const s = rideStream(1000);
  assert(!s.accept(1, 0, 4, 999));
  assert(s.accept(1, 0, 4, 1001));
  assert(!s.accept(1, 0, 1, 1002));
  assert(s.accept(1, 1, 1, 1019));
  assert(!s.accept(6, 0, 1, 1001));
  assert(!s.accept(0, 2400, 1, 41000));
  assert(!s.accept(0, 0, 4, s.cutoff(0) ?? 0));
  assert.equal(s.take(1001), undefined);
  assert.deepEqual(s.take(s.cutoff(0) ?? 0), [1, 4, 1, 1, 1, 1]);
  assert.deepEqual(s.take(s.cutoff(1) ?? 0), [1, 1, 1, 1, 1, 1]);
  assert(s.accept(0, 21, 4, 1361));
  for (let t = 2; t < 2399; t++) assert.equal(s.take(s.cutoff(t) ?? 0)?.[0], t < 21 ? 1 : 4);
  assert(s.accept(5, 2399, 2, (s.cutoff(2399) ?? 0) - 1));
  assert.deepEqual(s.take(42000), [4, 1, 1, 1, 1, 2]);
  assert.equal(s.take(42001), undefined);
});
