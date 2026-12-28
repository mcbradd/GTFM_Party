import assert from "node:assert/strict";
import test from "node:test";
import { chairs } from "../../../src/games/edition/atlas/estuary.ts";
import { forkChannel, forkPlan } from "../../../src/games/edition/atlas/fork.ts";
import { forkRun, raft } from "../../../src/games/edition/atlas/forkRun.ts";
import { ferryRoute } from "../../../src/games/edition/maker/opening.ts";

test("G38b4 live willow needs discharge to swell and a log to lift the released fork", async () => {
  const plan = await forkPlan(0, "L");
  const wet = forkChannel(plan, { twig: false });
  const dry = forkChannel(plan, { flow: false });
  const light = forkChannel(plan, { load: false });
  const bare = forkChannel(plan, { twig: false });
  const first = wet.step(true);
  assert(first.willow > 0 && first.willow < 1 && !first.pried);
  for (let tick = 0; tick < 900; tick++) {
    wet.step();
    const a = dry.step(tick === 0);
    const b = light.step(tick === 0);
    const c = bare.step();
    assert(a.willow === 0 && a.raftX === 61);
    assert(b.degrees === 0 && b.raftX === 61);
    assert(c.degrees <= 32 && c.raftX === 61);
  }
  assert.equal(wet.read().willow, 1);
  assert.equal(wet.read().raftX, plan.mooring);
  assert(wet.read().far && !wet.read().pried);
});

test("G38b4 the freed punt contacts the raft and provides a moving deck without turning the gauge", async () => {
  const plan = await forkPlan(1, "S");
  const sail = forkChannel(plan, { load: false });
  const tied = forkChannel(plan, { load: false });
  const dry = forkChannel(plan, { flow: false });
  const start = sail.read();
  assert(start.puntX !== null);
  for (let tick = 0; tick < 420; tick++) {
    const prev = sail.read();
    const now = sail.step(tick === 1);
    const stopped = dry.step(tick === 1);
    assert.equal(stopped.puntX, start.puntX);
    assert.equal(tied.step().raftX, 61);
    assert(!now.far && !now.pried && now.willow === 0);
    assert(now.puntX !== null && prev.puntX !== null);
    assert(Math.abs(now.puntX - prev.puntX) <= plan.speed / 60 + 1e-9);
    if (now.raftX < 61) assert(Math.abs(now.puntX - now.raftX - 6.1) < 1e-6);
  }
  assert.equal(sail.read().raftX, plan.mooring);
  assert.equal(sail.read().degrees, 0);
});

test("G38b5 one grounded winner per supply, real deck contacts and no reuse on the next visit", async () => {
  for (const kit of ["L", "S"] as const) {
    for (const seed of [0, 1]) {
      const plan = await forkPlan(seed, kit);
      const isolation = { twig: false, ...(kit === "S" ? { load: false as const } : {}) } as const;
      for (const prior of [null, 4] as const) {
        const run = await forkRun(plan, prior === null ? 4 : 1, prior, isolation);
        try {
          let s = run.read();
          if (prior !== null)
            assert.equal(s.water.puntX, null, "spent supply left a rideable hull");
          const deck = new Set<number>(),
            punt = new Set<number>();
          while (!s.closed) {
            const commands = s.riders.map((r) => ({
              axis: r.x >= 46 && s.tick < 800 ? 0 : ferryRoute(r, false).axis,
              jump: r.x >= 49.45 && r.y >= 24 && r.x < 54,
              pull: Math.abs(r.x - plan.socketX) < 0.45,
            }));
            s = run.step(commands);
            s.riders.forEach((r, i) => {
              if (r.support?.id === raft.id) deck.add(i);
              if (r.support?.id === 9) punt.add(i);
              if (r.jumped) assert(r.vy <= 9.000001);
            });
          }
          assert.equal(s.owner, 4);
          assert.equal(s.water.launched, prior === null);
          if (prior !== null) assert.equal(s.water.puntX, null);
          assert.equal(deck.size, prior === null ? 6 : 0);
          assert.equal(punt.size, prior === null && kit === "S" ? 6 : 0);
          assert(s.ticks.every((t) => t !== null));
        } finally {
          run.dispose();
        }
      }
    }
  }
});
