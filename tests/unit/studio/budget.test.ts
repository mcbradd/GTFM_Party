import assert from "node:assert/strict";
import { test } from "node:test";
import {
  type Allocation,
  createBudget,
  release,
  remaining,
  reserve,
} from "../../../src/games/edition/matter/budget.ts";

function box(id: number, x = id * 2) {
  return { id, x, y: 0, width: 1, height: 1 };
}
const ambient = Array.from({ length: 24 }, (_, id) => box(id));
function allocation(seat: number, slot: number, first: number, count = 1): Allocation {
  return {
    kind: "run",
    seat,
    slot,
    joints: 2,
    boxes: Array.from({ length: count }, (_, i) => box(first + i)),
  };
}

test("K03 all six Run budgets, Make, ambient and reaction reserves reach 72 bodies and 64 joints exactly", () => {
  let state = createBudget({ ambient, joints: 16 });
  let id = 24;
  for (let slot = 0; slot < 6; slot++) {
    const receipt = reserve(state, { ...allocation(2, slot, id, 2), kind: "make" });
    assert(receipt.ok);
    state = receipt.state;
    id += 2;
  }
  const before = state;
  for (let seat = 0; seat < 6; seat++) {
    assert.equal(remaining(state).run[seat], 4);
    if (seat === 5) assert.deepEqual(remaining(state).run, [0, 0, 0, 0, 0, 4]);
    for (let slot = 0; slot < 3; slot++) {
      const count = slot === 0 ? 2 : 1;
      if (slot === 2) {
        const extra = reserve(state, allocation(seat, slot, id, 2));
        assert(!extra.ok && extra.reason === "capacity");
        assert.equal(extra.state, state);
      }
      const result = reserve(state, allocation(seat, slot, id, count));
      assert(result.ok);
      state = result.state;
      id += count;
    }
  }
  assert.deepEqual(remaining(before).run, [4, 4, 4, 4, 4, 4]);
  assert.equal(remaining(state).joints, 0);
  assert.equal(remaining(state).bodies, 6);
  assert.equal(remaining(state).reactions, 6);
  for (let slot = 0; slot < 6; slot++) {
    const receipt = reserve(state, {
      ...allocation(slot, slot, id++),
      kind: "reaction",
      source: slot,
      joints: 0,
    });
    assert(receipt.ok);
    state = receipt.state;
  }
  assert.equal(remaining(state).bodies, 0);
  assert.equal(remaining(state).reactions, 0);
  assert(!reserve(state, { ...allocation(1, 6, id), kind: "reaction", source: 7, joints: 0 }).ok);
});

test("K03 simultaneous rotated placements use quantized poses and charge no part of a refused bundle", () => {
  const state = createBudget({ fixed: [box(1, 0)], sensors: [box(2, 3)] });
  const beam = { ...box(3, 3), width: 4, height: 0.25, angle: Math.PI / 4 };
  const place = reserve(state, { ...allocation(0, 0, 3), boxes: [beam] });
  assert(place.ok);
  beam.x = 20;
  assert.equal(place.state.reservations[0].boxes[0].x, 3);
  assert(Object.isFrozen(place.state.reservations[0].boxes[0]));
  const diagonal = { ...box(4, 4), y: 1 };
  for (const boxes of [[box(5), diagonal], [box(5), box(6, 10)], [box(7, 0.9994)]]) {
    const blocked = reserve(place.state, { ...allocation(1, 0, 4), boxes });
    assert(!blocked.ok && blocked.reason === "overlap");
    assert.equal(blocked.state, place.state);
    assert.equal(remaining(blocked.state).run[1], 4);
  }
  const clear = reserve(place.state, {
    ...allocation(1, 0, 4),
    boxes: [{ ...diagonal, y: -1 }, box(7, 0.9999)],
  });
  assert(clear.ok);
  assert.equal(clear.state.reservations[1].boxes[1].x, 1);
  assert.deepEqual(release(clear.state, "run", 1, 0), place.state);
  assert.equal(release(clear.state, "run", 2, 0), clear.state);
});

test("K03 duplicate slots, impossible costs and stale reaction sources cannot consume a reserve", () => {
  const state = createBudget({ ambient: [box(1)] });
  const picked = reserve(state, allocation(0, 0, 2));
  assert(picked.ok);
  for (const bad of [
    allocation(0, 0, 3),
    allocation(1, 0, 2),
    allocation(1, 0, 1),
    allocation(-1, 1, 3),
    allocation(6, 1, 3),
    allocation(1, 3, 3),
    { ...allocation(1, 1, 3), joints: 3 },
    { ...allocation(1, 1, 3), joints: -1 },
    { ...allocation(1, 1, 3), boxes: [box(3, NaN)] },
    { ...allocation(1, 1, 3, 3), kind: "make" as const },
    { ...allocation(1, 1, 3), kind: "reaction" as const, joints: 0, source: 99 },
  ]) {
    const receipt = reserve(picked.state, bad);
    assert(!receipt.ok);
    assert.equal(receipt.state, picked.state);
  }
  assert.throws(() => createBudget({ ambient: [...ambient, box(30)] }));
  assert.throws(() => createBudget({ joints: 17 }));
  assert.throws(() => createBudget({ fixed: Array.from({ length: 257 }, (_, i) => box(i)) }));
  assert.throws(() => createBudget({ sensors: Array.from({ length: 65 }, (_, i) => box(i)) }));
});

test("K03 a source may fund one live child and a chain may reach depth three", () => {
  let state = createBudget({ ambient: [box(0)] });
  const child = (slot: number, source: number): Allocation => ({
    ...allocation(1, slot, slot + 1),
    kind: "reaction",
    source,
    joints: 0,
  });
  for (let slot = 0; slot < 3; slot++) {
    const receipt = reserve(state, child(slot, slot));
    assert(receipt.ok);
    state = receipt.state;
  }
  assert(!reserve(state, child(3, 3)).ok);
  assert(!reserve(state, child(3, 0)).ok);
  assert.equal(release(state, "reaction", 1, 0), state);
  const released = release(state, "reaction", 1, 2);
  assert(reserve(released, child(3, 2)).ok);
});

test("K03 moving geometry cannot bypass body quotas by using the fixed or sensor pools", () => {
  const moving = { ...box(1), dynamic: true };
  assert.throws(() => createBudget({ fixed: [moving] }));
  assert.throws(() => createBudget({ sensors: [moving] }));
  const filled = createBudget({ ambient });
  const disguised = { ...allocation(0, 0, 41), boxes: [{ ...box(41), sensor: true }] };
  assert(!reserve(filled, disguised).ok);
});
