import assert from "node:assert/strict";
import test from "node:test";
import { chairs } from "../../../src/games/edition/atlas/estuary.ts";
import { forkPlan, punt, raft } from "../../../src/games/edition/atlas/fork.ts";
import { pegX, pinX, wheelChannel, wheelRun } from "../../../src/games/edition/atlas/wheel.ts";
import { ferryRoute } from "../../../src/games/edition/maker/opening.ts";

test("G38a1 a shoal draws the sentry and the flowing wheel returns the released ferry", async () => {
  for (const seed of [0, 1]) {
    const plan = await forkPlan(seed);
    const channel = wheelChannel(plan);
    const start = channel.read();
    assert.equal(channel.step({ pin: 2 }).pinSeat, null);
    const frames = Array.from({ length: 3600 }, (_, i) =>
      channel.step(i === 239 ? { pin: 5 } : {}),
    );
    assert(frames[58].wheel > 0 && frames[58].fishX !== start.fishX);
    assert(frames[238].clear);
    assert.equal(frames[238].raftX, start.raftX);
    assert.equal(frames[239].pinSeat, 5);
    assert(frames.slice(240, 600).some((s) => s.taut && s.raftX < 57));
    assert(frames.slice(-600).some((s) => s.raftX < 57));
    assert(frames.slice(-600).some((s) => s.raftX > 61));
    assert.equal(channel.step({ pin: 0 }).pinSeat, 5);
    for (const remove of [{ flow: false }, { fish: false }, { line: false }] as const) {
      const isolated = wheelChannel(plan, remove);
      const states = Array.from({ length: 900 }, (_, i) =>
        isolated.step(i === 240 ? { pin: 3 } : {}),
      );
      assert(states.every((s) => s.raftX >= start.raftX));
      if ("line" in remove) assert.equal(states[899].pinSeat, 3);
      else assert.equal(states[899].pinSeat, null);
    }
  }
});

test("G38a2 six fresh pulls on the quay, a real return and no contested supply refill", async () => {
  for (const kit of ["G", "L", "S"] as const) {
    const plan = await forkPlan(0, kit);
    for (const prior of [null, 0]) {
      const run = await wheelRun(plan, 5, prior);
      try {
        let f = run.read();
        assert.throws(() => run.step([]));
        while (!f.closed) {
          f = run.step(
            f.riders.map((r) => ({
              ...ferryRoute(r, false),
              pull: [pegX, pinX, plan.socketX].some((x) => Math.abs(r.x - x) < 0.45),
            })),
          );
        }
        assert.equal(f.water.pegSeat, 5);
        assert.equal(f.water.pinSeat, 5);
        assert.equal(f.owner, prior ?? 5);
        assert.equal(f.water.launched, prior === null);
        assert.equal(f.water.spin > 0, prior === null && kit !== "S");
        if (prior !== null) assert.equal(f.water.puntX, null);
        assert.deepEqual(
          f.ticks,
          chairs.map(() => 1685),
        );
      } finally {
        run.dispose();
      }
    }
  }
});

test("G38a2 held controls, midair pulls and an absent kit never spend a supply", async () => {
  const plan = await forkPlan(1, "S");
  const run = await wheelRun(plan, 2, null);
  try {
    let f = run.read();
    for (let i = 0; i < 650; i++) {
      f = run.step(
        f.riders.map((r, seat) => ({
          axis: 1,
          jump: seat === 0 && r.x > plan.socketX - 1.2 && r.x < plan.socketX,
          pull: seat !== 0 || Math.abs(r.x - plan.socketX) < 0.25,
        })),
      );
    }
    assert.equal(f.owner, null);
    assert.equal(f.water.pinSeat, null);
    assert.equal(f.water.pegSeat, null);
    assert(f.riders.every((r) => r.support?.id !== punt.id && r.support?.id !== raft.id));
  } finally {
    run.dispose();
  }
});
