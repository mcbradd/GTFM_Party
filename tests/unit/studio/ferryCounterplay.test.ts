import assert from "node:assert/strict";
import test from "node:test";
import {
  ferryForMatch,
  ferryPrint,
  ferryRoute,
  pinFerry,
} from "../../../src/games/edition/maker/opening.ts";
import { ferryRun } from "../../../src/games/edition/maker/run.ts";

// One matched case from the six-layout Pin Ferry pilot. Place the maker
// last in device order. Neither the score nor the disputed landing can
// depend on who appears first in the input array.
test("G30f a rival can reverse the spring decision and a moved takeoff restores the lead", async () => {
  const stage = ferryForMatch(await pinFerry(), 2);
  const maker = 5,
    rival = 1;
  async function play(rivalStart: number, at?: number, makerStart = 46.45) {
    const stamp = { phrase: "spring", x: (at ?? 49) * 1024, y: 25.5 * 1024, turn: 0 };
    const body = ferryPrint(stage)(stamp, []);
    assert(typeof body !== "string");
    const edits = at === undefined ? [] : [{ stamp, body }];
    const run = await ferryRun(
      stage,
      { maker, revision: edits.length, edits, closed: true, pending: false },
      maker,
    );
    try {
      const middle = Array(6).fill(false);
      let state = run.read();
      while (!state.closed) {
        const inputs = state.riders.map((r, i) => {
          if (state.remaining) return { axis: 0, jump: false };
          middle[i] ||= r.support?.id === 2;
          const x = i === maker ? makerStart : i === rival ? rivalStart : undefined;
          const input = ferryRoute(r, false);
          if (x !== undefined && r.x >= x && r.x < x + 2.55 && r.y > 24) input.jump = true;
          return input;
        });
        await run.step(inputs);
        state = run.read();
      }
      const receipt = state.receipt;
      assert(receipt && !receipt.ticks.includes(null));
      assert(state.seats.every((s) => s.spent === 0));
      assert(middle.every((road, i) => road === (i !== state.activation?.seat)));
      return { points: receipt.points[maker], user: state.activation?.seat };
    } finally {
      run.dispose();
    }
  }
  const same = 46.45,
    earlier = 45.5;
  const go = await play(same),
    stock = await play(same, 49);
  assert.equal(stock.user, maker);
  assert.deepEqual([go.points, stock.points], [5, 6]);
  const direct = await play(earlier),
    counter = await play(earlier, 49);
  assert.equal(counter.user, rival);
  assert.deepEqual([direct.points, counter.points], [6, 5]);
  const moved = await play(earlier, 47, 44.45);
  assert.equal(moved.user, maker);
  assert.equal(moved.points, 6);
  const removed = await play(earlier, undefined, 44.45);
  assert.equal(removed.user, undefined);
  assert.equal(removed.points, 1);
});
