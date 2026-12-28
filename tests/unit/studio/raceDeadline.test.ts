import assert from "node:assert/strict";
import test from "node:test";
import { withinWindow } from "../../../scripts/studio/raceDrive.ts";
import { roundClock } from "../../../src/core/roundClock.ts";

test("Race displayed ties remain eligible through 2T and never 2T+1", () => {
  const display = (tick: number) => Number((tick / 120).toFixed(3));
  const clock = roundClock();
  for (const tick of [2401, 2401, 3000, 4802, 4802]) {
    assert.ok(withinWindow(display(2401), display(tick)));
    clock.finish(tick);
  }
  assert.equal(clock.remaining(4802), 0);
  for (let t = 1; t <= 7200; t++) {
    assert.ok(withinWindow(display(t), display(t * 2)));
    assert.ok(!withinWindow(display(t), display(t * 2 + 1)));
  }
});
