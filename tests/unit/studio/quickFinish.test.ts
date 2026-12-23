import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { quickFinish } from "../../../src/games/edition/maker/finish.ts";
import { quickBriefing } from "../../../src/ui/makerEntry.ts";

const seats = [0, 1, 2, 3, 4, 5];
const corpus = JSON.parse(readFileSync("docs/studio/fixtures/v1.json", "utf8")).cases;
function fixture(id: string) {
  return corpus.find((example: { id: string }) => example.id === id).example;
}

test("G22 capture each first exit before close. Everyone can share the last legal tick", () => {
  for (const maker of seats) {
    const finish = quickFinish(maker);
    for (let tick = 0; tick < 2399; tick++) {
      assert.equal(
        finish.capture(
          tick,
          seats.map(() => false),
        ),
        undefined,
      );
    }
    assert.equal(finish.receipt, undefined);
    assert.equal(
      finish.capture(
        2400,
        seats.map(() => true),
      ),
      false,
    );
    const receipt = finish.capture(
      2399,
      seats.map(() => true),
    );
    assert(receipt);
    assert.deepEqual(
      receipt.ticks,
      seats.map(() => 2399),
    );
    assert.deepEqual(
      receipt.points,
      seats.map((s) => Number(s === maker)),
    );
    assert.equal(
      finish.capture(
        2399,
        seats.map(() => true),
      ),
      false,
    );
    assert.equal(
      finish.capture(
        2400,
        seats.map(() => true),
      ),
      false,
    );
    assert.equal(finish.receipt, receipt);
  }
});

test("G22 first tick zero survives repeated crossings. Close early only on the sixth seat", () => {
  const state = quickFinish(3);
  const first = seats.map((i) => i !== 4);
  assert.equal(state.capture(0, first), undefined);
  first.fill(false);
  const snapshot = state.ticks;
  assert.deepEqual(snapshot, [0, 0, 0, 0, null, 0]);
  assert.equal(
    state.capture(
      1,
      seats.map((i) => i === 1),
    ),
    undefined,
  );
  assert.equal(state.receipt, undefined);
  const receipt = state.capture(
    2,
    seats.map((i) => i === 4),
  );
  assert(receipt);
  assert.deepEqual(receipt.ticks, [0, 0, 0, 0, 2, 0]);
  assert.deepEqual(receipt.points, [1, 1, 1, 2, 0, 1]);
  assert.deepEqual(snapshot, [0, 0, 0, 0, null, 0]);
  for (const value of [receipt, receipt.ticks, receipt.points]) assert(Object.isFrozen(value));
  assert.equal(state.capture(3, first), false);
  assert.equal(state.receipt, receipt);
  const instant = quickFinish(2).capture(
    0,
    seats.map(() => true),
  );
  assert(instant);
  assert.deepEqual(instant.ticks, [0, 0, 0, 0, 0, 0]);
});

test("G22 no skipped, replayed, sparse or malformed frame can grant or erase a crossing", () => {
  for (const maker of [-1, 0.5, NaN, 6]) assert.throws(() => quickFinish(maker), RangeError);
  const state = quickFinish(5);
  const yes = seats.map(() => true);
  for (const tick of [-1, NaN, Infinity, 1, 0.5, 2400])
    assert.equal(state.capture(tick, yes), false);
  for (const bad of [
    [],
    yes.slice(1),
    [...yes, true],
    Array(6),
    Object.setPrototypeOf(Array(6), yes),
    [true, true, true, true, true, 1],
    null,
  ])
    assert.equal(state.capture(0, bad as boolean[]), false);
  assert.deepEqual(
    state.ticks,
    seats.map(() => null),
  );
  assert.equal(
    state.capture(
      0,
      seats.map(() => false),
    ),
    undefined,
  );
  assert.equal(state.capture(0, yes), false);
  const receipt = state.capture(1, yes);
  assert(receipt);
  assert.deepEqual(
    receipt.ticks,
    seats.map(() => 1),
  );
});

test("G22 reversed seat processing exports the same C01 tie and wipeout, with null misses", () => {
  for (const id of ["quick-tie", "quick-wipeout"]) {
    const expected = fixture(id);
    for (const order of [seats, seats.toReversed()]) {
      const state = quickFinish(expected.maker);
      for (let tick = 0; tick < 2400; tick++) {
        const flags: boolean[] = [];
        for (const seat of order) flags[seat] = expected.ticks[seat] === tick;
        const receipt = state.capture(tick, flags);
        if (tick < 2399) assert.equal(receipt, undefined);
        else assert.deepEqual(receipt, expected);
      }
      assert.deepEqual(state.receipt, expected);
      if (!expected.maker) {
        const room = { session: { ...fixture("six-seats"), round: 2 }, receipts: [state.receipt] };
        assert.deepEqual(quickBriefing(room, 5)?.totals, expected.points);
      }
    }
  }
});
