import assert from "node:assert/strict";
import test from "node:test";
import { initMatter } from "../../../src/games/edition/matter/solver.ts";
import { startTravel, travel } from "../../../src/games/edition/matter/travel.ts";
import { quickPad } from "../../../src/ui/input/quickPad.ts";
import { runKeyboard } from "../../../src/ui/input/runKeyboard.ts";
import { defaultPreferences } from "../../../src/ui/settings/schema.ts";

function pad(down: number[] = [], axes = [0, 0, 0, 0], index = 0) {
  return {
    connected: true,
    mapping: "standard" as const,
    index,
    id: "fixture",
    axes,
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i) })),
  };
}
const idle = { mask: 0, active: false };
const pose = { x: 0, y: -0.1, angle: 0, spin: 0, vx: 0, vy: 0 };
const floor = [{ id: 1, width: 40, height: 0.2, before: pose, after: pose, sensor: false }];

test("H29c six independent controllers match Run keyboard height and launch once through landing and reconnect", async () => {
  await initMatter();
  const seats = Array.from({ length: 6 }, (_, i) => {
    const controls = quickPad();
    controls.sample([pad()], true);
    const rider = travel(startTravel({ x: i, y: 0.615 }), { axis: 0, jump: false }, floor);
    return { controls, rider, keyboard: runKeyboard(), launches: 0, peak: rider.y };
  });
  for (let tick = 0; tick < 100; tick++) {
    for (const [i, seat] of seats.entries()) {
      const edge = 1 + 2 * i;
      const lost = 60 + i;
      const left = i % 2 === 0;
      const held = pad([0, left ? 14 : 15]);
      if (tick === edge) {
        for (const key of [left ? "a" : "d", "w"]) {
          seat.keyboard.down(
            {
              key,
              code: `Key${key.toUpperCase()}`,
              repeat: false,
              ctrlKey: false,
              altKey: false,
              metaKey: false,
              shiftKey: false,
              isComposing: false,
            },
            defaultPreferences,
            true,
          );
        }
      }
      if (tick === lost) {
        assert(seat.rider.support);
        seat.keyboard.clear();
      }
      const { mask } = seat.controls.sample(
        tick === lost ? [null] : [tick < edge ? pad() : held],
        true,
      );
      assert.equal(mask, seat.keyboard.sample(), `P${i + 1} tick ${tick}`);
      seat.rider = travel(
        seat.rider,
        { axis: Number(!!(mask & 2)) - Number(!!(mask & 1)), jump: !!(mask & 4) },
        floor,
      );
      seat.launches += Number(seat.rider.jumped);
      seat.peak = Math.max(seat.peak, seat.rider.y);
    }
  }
  for (const seat of seats) {
    assert.equal(seat.launches, 1);
    assert(seat.peak > 2.2 && seat.rider.support);
    assert.deepEqual(seat.controls.sample([pad()], true), idle);
    const fresh = seat.controls.sample([pad([0])], true);
    assert.equal(fresh.mask, 4);
    assert(travel(seat.rider, { axis: 0, jump: !!(fresh.mask & 4) }, floor).jumped);
  }
});

test("H29c move and jump during one right stick aim step, ignore drift and opposing directions", () => {
  const { sample } = quickPad();
  const read = (axes: number[], down: number[] = []) => sample([pad(down, axes)], true);
  assert.deepEqual(read([0.18, 0, 0.21, 0]), idle);
  assert.deepEqual(read([0.53, 0, 0.56, -0.45]), idle);
  assert.deepEqual(read([-0.82, 0, 0.8, -0.78], [0]), {
    mask: 5,
    active: true,
    aim: { x: 0.25, y: 0.25 },
  });
  for (const value of [0.56, 0.6, 0.55, 0.63]) {
    assert.deepEqual(read([-value, 0, value, 0], [0]), { mask: 5, active: true });
  }
  assert.deepEqual(read([0, 0, 0, 0]), idle);
  assert.deepEqual(read([1, 0, 0, 0.9]), { mask: 2, active: true, aim: { x: 0, y: -0.25 } });
  assert.equal(read([0, 0, 0, 0], [14, 15]).mask, 0);
  assert.equal(read([0, -1, 0, 0], [12]).mask, 0, "vertical stick and D-pad never launch");
});

test("H29c focus, follow, lift and print are distinct presses and conflicting commands are consumed", () => {
  const { sample } = quickPad();
  const read = (...down: number[]) => sample([pad(down)], true);
  read();
  for (const [button, action] of [
    [3, "focus"],
    [1, "follow"],
    [5, "lift"],
    [2, "print"],
  ] as const) {
    assert.deepEqual(read(button, 15), { mask: 2, active: true, action });
    assert.equal(read(button).action, undefined);
    assert.deepEqual(read(), idle);
  }
  assert.equal(read(2, 5).action, undefined);
  assert.equal(read(2).action, undefined);
  read();
  assert.equal(read(2).action, "print");
});

test("H29c quarantine menu selection, focus changes, source cancellation and hot swaps until neutral", () => {
  const { sample, reset } = quickPad();
  const held = pad([0, 2, 15], [0, 0, 0, -1]);
  const blocked = [
    () => reset(),
    () => sample([held], false),
    () => sample([pad([0, 9])], true),
    () => sample([null], true),
    () => sample([{ ...held, connected: false }], true),
    () => sample([{ ...held, mapping: "" as const }], true),
    () => sample([pad([], undefined, 1)], true),
    () => sample([{ ...pad(), id: "replacement" }], true),
  ] as const;
  for (const cancel of blocked) {
    assert.deepEqual(sample([held], true), idle);
    assert.deepEqual(sample([pad([0])], true), idle);
    assert.deepEqual(sample([pad()], true), idle);
    assert.deepEqual(sample([held], true), {
      active: true,
      mask: 6,
      action: "print",
      aim: { x: 0, y: 0.25 },
    });
    const result = cancel();
    if (result) assert.deepEqual(result, idle);
  }
  assert.deepEqual(sample([held], true), idle);
});
