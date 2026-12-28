import assert from "node:assert/strict";
import test from "node:test";
import { ferryRoute, pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { ferryRun } from "../../../src/games/edition/maker/run.ts";
import { countTicks } from "../../../src/games/edition/maker/start.ts";

const start = { maker: 0, edits: [], revision: 0, closed: true, pending: false };
const spring = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
const right = Array.from({ length: 6 }, () => ({ axis: 1, jump: false }));
const neutral = right.map(() => ({ axis: 0, jump: false }));

test("G21c never spend during Count. Fence invalid inputs, overlap and repeated steps", async () => {
  const run = await ferryRun(await pinFerry(), start, 0);
  try {
    assert.equal(run.request(0, 1, spring), "closed");
    for (let i = 0; i < countTicks; i++) await run.step(right);
    const opening = run.read();
    assert.equal(opening.remaining, 0);
    assert.equal(opening.tick, 0);
    await assert.rejects(run.step(right.slice(0, 5)));
    assert.deepEqual(run.read(), opening);
    const a = run.step(right);
    await assert.rejects(run.step(right));
    await a;
    assert(run.read().riders.every((r) => r.x === 2));
    await run.step(neutral);
    await run.step(right);
    assert(run.read().riders.every((r) => r.x > 2));
  } finally {
    run.dispose();
  }
});

test("G21c all six pursue the same airborne print, jump and land without gaining a tick", async () => {
  const stage = await pinFerry();
  const simulate = async (reverse: boolean, lift: boolean) => {
    const run = await ferryRun(stage, start, 0);
    try {
      for (let i = 0; i < countTicks; i++) await run.step(neutral);
      let placed = false,
        attempted = false,
        peak = 0;
      const crossings = Array<number | null>(6).fill(null);
      for (let tick = 0; tick < 2400; tick++) {
        const state = run.read();
        assert.equal(state.tick, tick);
        const print = !placed && state.riders[0].x >= 45.1;
        const erase = lift && placed && !attempted;
        if (print) {
          for (let j = 0; j < 6; j++)
            assert.equal(run.request(reverse ? 5 - j : j, 1, spring), "pending");
        }
        if (erase) {
          // Occupied, too early or another player's pad cannot be lifted.
          const loser = state.seats.findIndex((s) => s.spent === 0);
          assert.equal(
            run.request(loser, 2, { lift: state.edits[0].body.id, generation: 1 }),
            "pending",
          );
        }
        const inputs = state.riders.map((r, i) => ferryRoute(r, i % 2 === 0));
        const result = await run.step(inputs);
        if (print) {
          assert.equal(result.accepted.length, 1);
          assert.equal(result.refused.length, 5);
          assert.equal(result.accepted[0].seat, tick % 6);
          placed = true;
        }
        if (erase) {
          assert.equal(result.accepted.length, 0);
          assert.equal(result.refused.length, 1);
          attempted = true;
        }
        const after = run.read();
        peak = Math.max(peak, after.riders[0].y);
        after.finished.forEach((flag, i) => {
          if (flag && crossings[i] === null) crossings[i] = tick;
        });
        if (after.closed) {
          assert(placed && peak > 28);
          assert.deepEqual(crossings, [1027, 1685, 1685, 1685, 1685, 1685]);
          assert.deepEqual(after.edits, []);
          assert.equal(
            after.seats.reduce((n, s) => n + s.spent, 0),
            1,
          );
          assert.deepEqual(after.receipt?.ticks, crossings);
          assert.deepEqual(after.receipt?.points, [6, 0, 0, 0, 0, 0]);
          assert.equal(run.request(4, 3, spring), "closed");
          await assert.rejects(run.step(right));
          return crossings;
        }
      }
      assert.fail("No common finish");
    } finally {
      run.dispose();
    }
  };
  assert.deepEqual(await simulate(true, true), await simulate(false, false));
});

test("G21c build collisions only from accepted stamps. Lift removes the exact spring", async () => {
  const stage = await pinFerry();
  // The adapter must rederive the real collider, even if a saved display
  // supplied an unrelated centre under an otherwise valid identity.
  const body = { id: 10, x: 4, y: 24.6, width: 4, height: 1 };
  const run = await ferryRun(stage, { ...start, edits: [{ stamp: spring, body }] }, 0);
  try {
    for (let i = 0; i < countTicks; i++) await run.step(neutral);
    let peak = 0,
      removed = false;
    for (let tick = 0; tick < 750; tick++) {
      const { riders } = run.read();
      if (!removed && riders[0].x >= 45.1) {
        assert.equal(run.request(0, 1, { lift: 10, generation: 1 }), "pending");
        removed = true;
      }
      await run.step(riders.map((r) => ferryRoute(r, true)));
      peak = Math.max(peak, riders[0].y);
      if (tick === 240)
        assert(
          riders.every((r) => r.x > 20),
          "Untrusted opening collider blocked the run",
        );
    }
    assert(removed);
    assert.equal(run.read().edits.length, 0);
    assert.equal(run.read().seats[0].spent, 1);
    assert(peak < 28);
  } finally {
    run.dispose();
  }
});

test("A stale sheet cannot restore a spent or duplicate spring", async () => {
  const stage = await pinFerry();
  const print = { stamp: spring, body: { id: 10, x: 49, y: 25.5, width: 1.75, height: 0.25 } };
  await assert.rejects(
    ferryRun(stage, { ...start, edits: [print] }, 0, { spring: 0 }),
    /Unavailable opening/,
  );
  await assert.rejects(
    ferryRun(stage, { ...start, edits: [print, print] }, 0),
    /Unavailable opening/,
  );
});
