import assert from "node:assert/strict";
import test from "node:test";
import { checkOpening } from "../../../src/games/edition/maker/clearance.ts";
import { makeTurn } from "../../../src/games/edition/maker/edit.ts";
import { crossFerry, ferryPrint, pinFerry } from "../../../src/games/edition/maker/opening.ts";

test("G18c all six can traverse the marked Post Road in 22–30 seconds", async () => {
  const stage = await pinFerry();
  assert(stage.trace.length > 1320 && stage.trace.length <= 1801);
  const traces = await crossFerry([], Array(6).fill("road"));
  for (const path of traces) assert.deepEqual(path, stage.trace);
  assert.throws(() => checkOpening({ ...stage, to: { ...stage.to, x: stage.to.x - 1 } }));
  console.log("G18c Post Road", stage.trace.length - 1);
});
test("G18c a spring opens a faster crossing without closing the original", async () => {
  const stage = await pinFerry();
  const turn = makeTurn(2, 0, ferryPrint(stage));
  const spring = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
  assert.equal(turn.request(2, 0, 0, { ...spring, y: 24.75 * 1024 }), "pending");
  assert.equal(turn.advance(230), "road");
  assert.equal(turn.request(2, 60, 1000, spring), "pending");
  assert.equal(turn.advance(1250), "accepted");
  const strategies = ["spring", "road", "spring", "road", "road", "spring"] as const;
  const routes = await crossFerry(turn.read().edits, strategies);
  for (const [i, path] of routes.entries()) {
    if (strategies[i] === "road") assert.deepEqual(path, stage.trace);
    else {
      assert(path.length < stage.trace.length - 120);
      assert(path.some((q) => q.y > 28));
      assert(path[path.length - 1].x >= stage.to.x);
    }
  }
  const [noPrint] = await crossFerry([], strategies);
  assert(!noPrint.some((q) => q.y > 28));
  assert(noPrint.length > routes[0].length);
  console.log(
    "G18c route ticks",
    routes.map((p) => p.length - 1),
  );
});
