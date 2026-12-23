import assert from "node:assert/strict";
import { test } from "node:test";
import { wheelAt } from "../../../src/chibinauts/wheel.ts";

// Sampled from the original 0dc15b99 Guide, indexed at its 240 Hz rate.
for (const [word, events, x, y, stampY] of [
  ["cork", [119, -1, -1, 366], 846.930152, 222.76, 271],
  ["log", [119, 119, 359, -1], 650.420219, 478, 355.901944],
] as const) {
  test(`H20 ${word} keeps the Guide's contact tick, outcome and resting positions`, () => {
    const frames = Array.from({ length: 1440 }, (_, tick) => wheelAt(word, (tick + 0.1) / 240));
    const signals = ["contact", "jammed", "splash", "landed"] as const;
    assert.deepEqual(
      signals.map((key) => frames.findIndex((frame) => frame[key])),
      events,
    );
    assert.equal(frames[119].angle, 0.66);
    assert.equal(frames[119].x === frames[119].stampX, word === "cork");
    const still = wheelAt(word, 3);
    assert.ok(Math.abs(still.x - x) < 0.000001);
    assert.equal(still.y, y);
    assert.ok(Math.abs(still.stampY - stampY) < 0.000001);
    assert.deepEqual(wheelAt(word, 6), frames[0]);
    assert.deepEqual(wheelAt(word, 9), still);
  });
}
