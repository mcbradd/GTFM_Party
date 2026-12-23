import assert from "node:assert/strict";
import test from "node:test";
import { checkOpening } from "../../../src/games/edition/maker/clearance.ts";
import { makeTurn } from "../../../src/games/edition/maker/edit.ts";

const from = { x: 2, y: 4.615 },
  to = { x: 94, y: 4.615 };
const trace = Array.from({ length: 1441 }, (_, i) => ({ x: 2 + (i * 92) / 1440, y: 4.615 }));
const field = { from, to, trace, width: 96, height: 36 };
const box = (x: number, y: number) => ({ x, y, width: 1, height: 1 });
test("G18b reject a missing road or a discontinuity in the recorded sweep", () => {
  for (const bad of [
    trace.slice(0, -400),
    trace.slice(1),
    [...trace.slice(0, 9), ...trace.slice(17)],
    trace.map((v, i) => (i === 500 ? { ...v, x: NaN } : v)),
  ])
    assert.throws(() => checkOpening({ ...field, trace: bad }), /Post Road/);
});
test("G18b include future growth and tethers against both gates, supports and the whole path", () => {
  const check = checkOpening(field);
  const ok = box(15, 10);
  assert.equal(check([ok], []), undefined);
  assert.equal(check([ok, box(4.3, 6)], []), "entrance");
  assert.equal(check([box(91.65, 6)], []), "exit");
  assert.equal(check([ok, box(50, 5.81)], []), "road");
  assert.equal(check([box(50, 5.82)], []), undefined);
  assert.equal(check([box(96, 6)], []), "bounds");
  assert.equal(check([ok], [box(15, 10.5)]), "occupied");
  assert.equal(check([], []), "shape");
  for (const bad of [{ x: Infinity }, { height: 0 }, { width: NaN }, { y: NaN }])
    assert.equal(check([ok, { ...ok, ...bad }], []), "shape");
});
test("G18b reject a second placement on the same support before charging any maker", () => {
  const check = checkOpening(field);
  for (let seat = 0; seat < 6; seat++) {
    const turn = makeTurn(seat, 0, (s, earlier) => {
      const b = box(s.x / 1024, s.y / 1024);
      return (
        check(
          [b],
          earlier.map((e) => e.body as typeof b),
        ) ?? b
      );
    });
    const stamp = { phrase: "spring", x: 8 * 1024, y: 10 * 1024, turn: 0 };
    for (const [i, result] of ["accepted", "occupied", "road"].entries()) {
      assert.equal(
        turn.request(seat, 60 * i, 1000 * i, i === 2 ? { ...stamp, y: 5 * 1024 } : stamp),
        "pending",
      );
      assert.equal(turn.advance(1000 * i + 250), result);
      assert.equal(turn.read().remaining, 5);
    }
  }
});
