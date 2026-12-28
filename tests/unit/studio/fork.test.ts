import assert from "node:assert/strict";
import test from "node:test";
import { chairs } from "../../../src/games/edition/atlas/estuary.ts";
import { forkChannel, forkPlan } from "../../../src/games/edition/atlas/fork.ts";
import { type ForkInput, forkRun, raft } from "../../../src/games/edition/atlas/forkRun.ts";
import { ferry, ferryRoute } from "../../../src/games/edition/maker/opening.ts";

test("G38b1 a moving log opens the physical sorting fork and return flow renews the crossing", async () => {
  const plan = await forkPlan(0);
  const wet = forkChannel(plan);
  const empty = forkChannel(plan, { flow: false });
  const unloaded = forkChannel(plan, { load: false });
  const jammed = forkChannel(plan, { twig: false });
  const sample: ReturnType<typeof wet.step>[] = [];
  for (let n = 1; n <= 3600; n++) {
    const a = wet.step();
    sample.push(a);
    for (const world of [empty, unloaded, jammed]) {
      const b = world.step();
      assert(b.degrees < 60 && b.raftX > 59);
    }
  }
  assert(sample[59].logX !== sample[0].logX);
  const hit = sample.findIndex((a) => a.impact);
  const far = sample.findIndex((a) => a.degrees >= 60);
  const open = sample.findIndex((a) => a.raftX < 57);
  assert(hit > 0 && far > hit && far < 240);
  assert(open > far && open < 600);
  assert(sample.slice(3540).some((a) => a.logX !== sample[3599].logX));
  assert(sample.slice(3000).some((a) => a.degrees >= 60));
  assert(sample.slice(3000).some((a) => a.degrees <= 45));
});

test("G38b2 six on the road, one contact winner, spent across turns and a real release to pry", async () => {
  const plan = await forkPlan(1);
  for (const maker of chairs) {
    const run = await forkRun(plan, maker, null, { twig: false });
    try {
      let prev = run.read();
      assert.throws(() => run.step([]));
      for (let i = 0; i < 550; i++) {
        const commands = prev.riders.map(
          (r): ForkInput => ({
            ...ferryRoute(r, false),
            pull: i < 250 || Math.abs(r.x - plan.socketX) < 0.45,
          }),
        );
        prev = run.step(commands);
        if (prev.owner !== null) break;
      }
      assert.equal(prev.owner, maker);
      assert(prev.riders.every((r) => r.support?.id === 1 && Math.abs(r.x - plan.socketX) < 0.75));
      assert(prev.water.pried);
      const later = await forkRun(plan, (maker + 1) % 6, prev.owner, { twig: false });
      try {
        let s = later.read();
        while (!s.closed)
          s = later.step(
            s.riders.map((r) => ({
              ...ferryRoute(r, false),
              pull: Math.abs(r.x - plan.socketX) < 0.45,
            })),
          );
        assert(!s.water.pried);
        assert.equal(s.owner, maker);
        assert.deepEqual(s.ticks, Array(6).fill(1685));
      } finally {
        later.dispose();
      }
    } finally {
      run.dispose();
    }
  }
});
test("G38b2 all six can walk the diverted raft, the same takeoff misses without a log", async () => {
  const plan = await forkPlan(0);
  for (const load of [true, false]) {
    const run = await forkRun(plan, 2, null, load ? {} : { load: false });
    try {
      let s = run.read();
      const landed = new Set<number>();
      while (!s.closed) {
        s = run.step(
          s.riders.map((r) => ({
            ...ferryRoute(r, false),
            jump: r.x >= 49.45 && r.y >= 24 && r.x < 54,
          })),
        );
        s.riders.forEach((r, i) => {
          if (r.support?.id === 8) landed.add(i);
        });
      }
      assert.equal(landed.size, load ? 6 : 0);
      assert(
        s.ticks.every((t) => t !== null && (load ? t < 1300 : t > 1550)),
        JSON.stringify(s.ticks),
      );
    } finally {
      run.dispose();
    }
  }
});
test("G38b3 the field, gates and raft cannot move under a confirmed opening", () => {
  for (const geometry of [ferry, ferry.from, ferry.to, ferry.decks, ...ferry.decks, raft]) {
    assert(Object.isFrozen(geometry));
  }
  assert.equal(Reflect.set(raft, "y", 2), false);
  assert.equal(Reflect.set(ferry.to, "x", ferry.from.x), false);
});
