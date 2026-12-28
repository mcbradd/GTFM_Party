import assert from "node:assert/strict";
import test from "node:test";
import { chairs } from "../../../src/games/edition/atlas/estuary.ts";
import { forkChannel, forkPlan, punt } from "../../../src/games/edition/atlas/fork.ts";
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

test("G38b5 a jump from the returning raft cannot board the punt before the line is released", async () => {
  for (const seed of [0, 1]) {
    const plan = await forkPlan(seed, "S");
    const run = await forkRun(plan, 3, null);
    try {
      let s = run.read();
      const passed = new Set<number>();
      while (!s.closed) {
        s = run.step(
          s.riders.map((r, i) => {
            const wait = seed === 1 && r.x >= 46 && s.tick < 800;
            const ride =
              r.support?.id === raft.id && r.x - s.water.raftX >= 1.7 && s.water.raftX < 60.9;
            if (r.x > 67.5) passed.add(i);
            return {
              axis: wait || ride ? 0 : ferryRoute(r, false).axis,
              jump:
                (r.y >= 24 && r.x >= 49.45 && r.x < 54) ||
                (r.y > 24 && r.x > 62.9 + 0.29 * i && r.x < 71),
              pull: false,
            };
          }),
        );
        for (const r of s.riders) assert.notEqual(r.support?.id, 9, "unreleased hull gave support");
      }
      assert.equal(passed.size, 6);
      assert.equal(s.owner, null);
      assert(!s.water.launched);
      assert(s.ticks.every((t) => t !== null));
    } finally {
      run.dispose();
    }
  }
});

test("G38b5 a late cast cannot place a solid inside a rival or spend the supply on a rejected pull", async () => {
  const plan = await forkPlan(0, "S");
  const run = await forkRun(plan, 0, null);
  try {
    let s = run.read();
    let blocked = false,
      previous = false;
    while (s.tick < 950 && !s.water.launched) {
      const near = s.riders.some(
        (r) => Math.abs(r.x - punt.dock) < punt.width / 2 && Math.abs(r.y - punt.y) < 0.7,
      );
      const pull = (!blocked && near) || (blocked && !previous && s.tick > 820);
      const wasBlocked = blocked;
      s = run.step(
        s.riders.map((r, i) => {
          if (!i) return { axis: r.x < plan.socketX - 0.45 ? 1 : 0, jump: false, pull };
          const ride =
            r.support?.id === raft.id && r.x - s.water.raftX >= 1.7 && s.water.raftX < 60.9;
          return {
            axis: ride ? 0 : ferryRoute(r, false).axis,
            jump:
              (r.y >= 24 && r.x >= 49.45 && r.x < 54) ||
              (r.y > 24 && r.x > 62.9 + 0.29 * i && r.x < 71),
          };
        }),
      );
      if (!wasBlocked && pull) {
        assert(Math.abs(s.riders[0].x - plan.socketX) <= 0.55);
        assert.equal(s.owner, null, "cast into a rival");
        blocked = true;
      }
      previous = pull;
    }
    assert(blocked);
    assert(s.water.launched);
    assert.equal(s.owner, 0);
  } finally {
    run.dispose();
  }
});
