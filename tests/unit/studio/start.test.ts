import assert from "node:assert/strict";
import test from "node:test";
import { makeTurn } from "../../../src/games/edition/maker/edit.ts";
import {
  ferry,
  ferryPrint,
  ferryStep,
  ferryWorld,
  pinFerry,
} from "../../../src/games/edition/maker/opening.ts";
import { ferryProof } from "../../../src/games/edition/maker/proof.ts";
import { ferryStart } from "../../../src/games/edition/maker/start.ts";
import { startTravel, type TravelInput } from "../../../src/games/edition/matter/travel.ts";

const seats = [0, 1, 2, 3, 4, 5];
const still = { axis: 0, jump: false, grip: false };
const pressed = { axis: 1, jump: true, grip: true };
const idle = seats.map(() => still);

test("G20 Count is 90 neutral steps for every maker, with held controls fenced independently", () => {
  for (const maker of seats) {
    const turn = makeTurn(maker, 0, () => ({ id: 10, x: 10, y: 10, width: 1, height: 1 }));
    assert.throws(() => ferryStart(turn.read()));
    assert.equal(turn.request(maker, 1, 20, "go"), "pending");
    assert.throws(() => ferryStart(turn.read()));
    assert.equal(turn.advance(300), "go");
    const start = ferryStart(turn.read());
    const active = idle.with(maker, pressed);
    assert.equal(start.read().remaining, 90);
    assert.throws(() => start.step(active.slice(1)));
    assert.throws(() => start.step(active.with(5, { axis: NaN, jump: false })));
    for (let step = 1; step <= 90; step++) {
      const view = start.step(active);
      assert.equal(view.remaining, 90 - step);
      assert.equal(view.tick, 0);
      assert.deepEqual(view.inputs, idle);
      assert.deepEqual(
        view.riders,
        seats.map(() => startTravel(ferry.from)),
      );
    }
    const all = seats.map(() => pressed);
    assert.deepEqual(start.controls(all), all.with(maker, still));
    assert.deepEqual(start.controls(active.with(maker, { ...pressed, jump: false })), idle);
    assert.deepEqual(start.controls(active)[maker], { ...still, jump: true });
    assert.deepEqual(start.controls(idle), idle);
    assert.deepEqual(start.controls(all), all);
  }
});

test("G20 no proof advantage; restore the last accepted spring and replay two seconds from tick zero", async () => {
  const stage = await pinFerry();
  const turn = makeTurn(3, 0, ferryPrint(stage), { proof: true });
  const spring = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
  assert.equal(turn.request(3, 0, 0, spring), "pending");
  assert.equal(turn.advance(250), "accepted");
  const proof = await ferryProof(turn.read());
  const run = seats.map(() => ({ axis: 1, jump: false }));
  const trace = [];
  for (let tick = 0; tick < 120; tick++) trace.push(proof.step().riders);
  assert(trace[119][3].x > ferry.from.x + 9);
  proof.dispose();
  assert.equal(turn.advance(36200), "expired");
  const sheet = turn.read();
  const start = ferryStart(sheet);
  sheet.edits[0].body.x = 0;
  const copy = start.read();
  copy.riders[3].x = 94;
  copy.edits.length = 0;
  for (let i = 0; i < 90; i++) start.step(idle);
  const ready = start.read();
  assert.deepEqual(ready.edits, turn.read().edits);
  assert.equal(ready.riders[3].x, ferry.from.x);
  const world = await ferryWorld(ready.edits);
  try {
    const commands = seats.map((seat) => ({ seat, dx: 0, dy: 0 }));
    const riders = ready.riders;
    for (const expected of trace) {
      const input: TravelInput[] = start.controls(run);
      world.step(commands, ({ seat }, _, surfaces) => {
        const next = ferryStep(riders[seat], input[seat], surfaces);
        riders[seat] = next;
        return next;
      });
      assert.deepEqual(riders, expected);
    }
  } finally {
    world.dispose();
  }
});
