import assert from "node:assert/strict";
import test from "node:test";
import { quickInput } from "../../../src/games/edition/online/quickInput.ts";
import type { QuickPacket } from "../../../src/games/edition/online/quickWire.ts";

const binding = { game: "ABCDEF", build: "test", seat: 1, membership: 2, epoch: 3 };
const frame = { match: 1, contest: 1, phase: "count", startMs: 0, seed: 7, through: -1 } as const;
const right = { axis: 1, jump: false };
test("G27d3c transit estimate never runs ahead, preserves edges and refreshes holds", () => {
  const sent: QuickPacket[] = [];
  const input = quickInput(binding, (p) => sent.push(p));
  input.clock(frame, 100, 900);
  input.send(910, right);
  input.send(911, right);
  input.send(915, { ...right, jump: true });
  input.send(916, right);
  input.send(1040, right);
  input.send(1300, right);
  assert.deepEqual(
    sent.map((p) => [p.tick, p.seq, p.input.jump]),
    [
      [6, 1, false],
      [6, 2, true],
      [6, 3, false],
      [14, 4, false],
    ],
  );
  input.clock({ ...frame, phase: "run", startMs: 1600 }, 1600, 2100);
  input.send(2100, right);
  assert.equal(sent.at(-1)?.tick, 0);
});
test("G27d3c end, Watch, foreign make and stale samples refuse actions", () => {
  for (const seat of [null, 0, 1]) {
    const input = quickInput({ ...binding, seat }, () => {});
    input.clock({ ...frame, phase: "make" }, 100, 900);
    assert.equal(input.send(900, right, "go"), seat === 1);
    assert.equal(input.send(1290, right, "go"), false);
    input.clock(undefined, 150, 1300);
    assert.equal(input.send(1301, right, "go"), false);
  }
});
