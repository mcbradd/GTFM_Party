import assert from "node:assert/strict";
import test from "node:test";
import { forkPlan, raft } from "../../../src/games/edition/atlas/fork.ts";
import { rackX, spillChannel, spillRun } from "../../../src/games/edition/atlas/spill.ts";
import { wheelChannel, wheelRun } from "../../../src/games/edition/atlas/wheel.ts";
import { ferryRoute } from "../../../src/games/edition/maker/opening.ts";

test("G38c1 soaked twigs seal the spill unless the rack is emptied before collection", async () => {
  for (const seed of [0, 1]) {
    const plan = await forkPlan(seed);
    const natural = spillChannel(plan);
    const dry = spillChannel(plan, { flow: false });
    const early = spillChannel(plan);
    const late = spillChannel(plan);
    const absent = spillChannel(plan, { twig: false });
    const loose = spillChannel(plan, { line: false });
    const start = natural.read();
    let nearest = Infinity,
      furthest = 0;
    for (let tick = 1; tick <= 3600; tick++) {
      const r = tick === 44 ? { rack: 4 } : {};
      const a = early.step(r);
      const b = natural.step();
      const c = late.step(tick === 320 ? { rack: 1 } : {});
      const d = dry.step();
      const e = absent.step();
      const f = loose.step(r);
      assert.equal(d.raftX, start.raftX);
      assert.equal(d.seal, 0);
      assert.equal(f.raftX, start.raftX);
      assert.equal(c.rackSeat, null);
      assert.equal(c.raftX, b.raftX);
      if (tick >= 240) {
        assert.equal(b.seal, 1);
        assert.equal(a.seal, 0);
        assert.equal(a.rackSeat, 4);
        assert.equal(e.seal, 0);
      }
      if (tick > 3000) {
        nearest = Math.min(nearest, a.raftX);
        furthest = Math.max(furthest, a.raftX);
        assert.equal(b.raftX, start.raftX);
      }
    }
    assert(nearest < 57 && furthest > 61);
  }
});

test("G38c2 six simultaneous grips resolve once, with no refill and no second jump", async () => {
  for (const kit of ["G", "L", "S"] as const) {
    const p = await forkPlan(0, kit);
    for (const owner of [null, 5]) {
      const run = await spillRun(p, 2, owner);
      try {
        let f = run.read();
        while (!f.closed) {
          const prev = f;
          f = run.step(
            f.riders.map((r) => ({
              ...ferryRoute(r, false),
              pull: Math.abs(r.x - p.socketX) < 0.4,
            })),
          );
          for (const [i, r] of f.riders.entries()) {
            assert.notEqual(r.support?.id, raft.id);
            if (r.jumped) assert(prev.riders[i].support && r.vy <= 9.000001);
          }
        }
        assert.equal(f.owner, owner ?? 2);
        assert.equal(f.water.launched, owner === null);
        assert.equal(f.water.seal, owner !== null || kit === "S" ? 1 : 0);
        assert.deepEqual(f.ticks, Array(6).fill(1685));
      } finally {
        run.dispose();
      }
    }
  }
});

test("G38c2 a held or airborne rack request leaves the twig for the beavers", async () => {
  const p = await forkPlan(1);
  const run = await spillRun(p, 4, null);
  try {
    let s = run.read();
    while (s.tick < 360)
      s = run.step(
        s.riders.map((r, i) => ({
          axis: 1,
          jump: i === 2 && r.x >= rackX - 1.5,
          pull: i !== 2 || Math.abs(r.x - rackX) < 0.45,
        })),
      );
    assert.equal(s.water.rackSeat, null);
    assert.equal(s.owner, null);
    assert.equal(s.water.seal, 1);
  } finally {
    run.dispose();
  }
});

test("G38c2 the rack diverts one twig and opens opposite windows on the two starts", async () => {
  for (const seed of [0, 1]) {
    const plan = await forkPlan(seed);
    const run = await spillRun(plan, 5, null);
    try {
      let f = run.read();
      const landed = f.riders.map(() => false);
      while (!f.closed) {
        f = run.step(
          f.riders.map((r, i) => ({
            axis: f.tick < (i % 2 ? 770 : 630) && r.x > 47.88 ? 0 : ferryRoute(r, false).axis,
            jump: r.x >= 49.45 && r.x < 54 && r.y >= 24,
            pull: [rackX, plan.socketX].some((x) => Math.abs(x - r.x) < 0.4),
          })),
        );
        for (const [i, r] of f.riders.entries()) if (r.support?.id === raft.id) landed[i] = true;
      }
      assert.equal(f.owner, null);
      assert.equal(f.water.rackSeat, 5);
      assert.equal(f.water.seal, 0);
      assert.deepEqual(
        landed,
        f.riders.map((_, i) => i % 2 === seed),
      );
      assert.deepEqual(
        f.ticks.map((t) => t !== null && t < 1685),
        landed,
      );
    } finally {
      run.dispose();
    }
  }
});

test("G38c4 the last grip before collection works, one step later only a fresh supply can help", async () => {
  for (const seed of [0, 1]) {
    const p = await forkPlan(seed, "G");
    const early = spillChannel(p),
      late = spillChannel(p);
    for (let tick = 0; tick < 120; tick++) {
      const after = late.step({ supply: 3 });
      assert(!after.launched);
      if (after.wet === 1) break;
      early.step();
    }
    assert.equal(late.read().wet, 1);
    assert.equal(early.step({ rack: 5 }).rackSeat, 5);
    assert.equal(late.step({ rack: 5 }).rackSeat, null);
    for (let i = 0; i < 180; i++) {
      early.step();
      late.step();
    }
    assert.equal(late.read().seal, 1);
    assert.equal(early.read().seal, 0);
    const freed = late.step({ supply: 0 });
    assert(freed.dislodged && freed.seal === 0);
    for (let i = 0; i < 600; i++) {
      const s = late.step({ rack: 2, supply: 4 });
      assert(s.dislodged && s.seal === 0 && s.rackSeat === null);
    }
  }
});

test("G38c4 an impossible prior operator cannot remove a control outside Orders", async () => {
  const p = await forkPlan(0);
  for (const bad of [-1, 6, 0.5, "2", false, NaN] as unknown as number[]) {
    assert.throws(() => spillChannel(p, {}, false, bad), /owner/);
    await assert.rejects(spillRun(p, 0, null, {}, bad), /owner/);
    for (const prior of [
      { pegOwner: bad, pinOwner: null },
      { pegOwner: null, pinOwner: bad },
    ]) {
      assert.throws(() => wheelChannel(p, {}, false, prior), /owner/);
      await assert.rejects(wheelRun(p, 0, null, {}, prior), /owner/);
    }
  }
  for (const owner of [null, 0, 1, 2, 3, 4, 5]) {
    assert.equal(spillChannel(p, {}, false, owner).read().rackSeat, owner);
    const w = wheelChannel(p, {}, false, { pegOwner: owner, pinOwner: owner }).read();
    assert.equal(w.pegSeat, owner);
    assert.equal(w.pinSeat, owner);
  }
});
