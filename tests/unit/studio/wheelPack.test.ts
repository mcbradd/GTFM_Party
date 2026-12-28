import assert from "node:assert/strict";
import test from "node:test";
import { raceScores } from "../../../src/core/raceScores.ts";
import { chairs, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { forkPlan } from "../../../src/games/edition/atlas/fork.ts";
import { forkPack } from "../../../src/games/edition/atlas/forkPack.ts";
import { projectOrders } from "../../../src/games/edition/atlas/orders.ts";
import { pegX, pinX } from "../../../src/games/edition/atlas/wheel.ts";
import { wheelPack } from "../../../src/games/edition/atlas/wheelPack.ts";
import { fingerprint } from "../../../src/games/edition/contracts/bytes.ts";
import { ferryRoute } from "../../../src/games/edition/maker/opening.ts";
import { millOrders, owner, scope } from "./millOrders.ts";

const kits = ["G", "L", "S"] as const;
test("G38a3 bind the default wheel to the real vote, stop, phase and six confirmations", async () => {
  const projection = await projectOrders(openingBoard(), scope);
  assert(!("startWheel" in projection || "startFork" in projection));
  const seen = new Set<string>();
  for (const site of ["EMl", "EMw"])
    for (const kit of kits)
      for (const recent of [1, 2] as const) {
        const desk = await millOrders("A", site, kit, recent, null);
        const pack = wheelPack(site, kit);
        for (const wrong of [
          forkPack(site, kit),
          wheelPack(site === "EMl" ? "EMw" : "EMl", kit),
          wheelPack(site, kit === "G" ? "S" : "G"),
        ]) {
          await assert.rejects(desk.stageField(wrong.catalogue, wrong.build), /Unrecognized/);
        }
        const r = await desk.stageField(pack.catalogue, pack.build);
        assert.equal(r.key, `M1A${kit}`);
        assert.equal(r.chosen, 3 - recent);
        assert.equal(r.fallback, null);
        assert(!seen.has(r.digest));
        seen.add(r.digest);
        assert.equal(r.digest, await fingerprint(await pack.build(r.chosen)));
        for (const i of chairs.slice(1)) assert(desk.confirmField(i, r));
        await assert.rejects(desk.startWheel(3950));
        assert(desk.confirmField(0, r));
        await assert.rejects(desk.startWheel(3949));
        await assert.rejects(desk.startFork(3950));
        const run = await desk.startWheel(3950);
        try {
          assert.throws(() => desk.finish(Array(6).fill(0)));
          assert.equal(run.read().water.pinSeat, null);
          await assert.rejects(desk.startWheel(3950));
        } finally {
          run.dispose();
        }
      }
  assert.equal(seen.size, 12);
  assert.throws(() => wheelPack("ETw", "G"));
});

test("G38a3 an invalid wheel falls back once and an exact join cannot substitute the other phase", async () => {
  const pack = wheelPack("EMl", "G");
  const desk = await millOrders("A", "EMl", "G", 2, null);
  const r = await desk.stageField(pack.catalogue, async (p) =>
    p === 1 ? { ...(await pack.build(1)), seed: 99 } : pack.build(p),
  );
  assert.equal(r.chosen, 2);
  assert.equal(r.fallback, "mismatch");
  const replay = await millOrders("A", "EMl", "G", 2, null);
  assert.deepEqual(await replay.stageField(pack.catalogue, pack.build, r), r);
  const failed = await millOrders("A", "EMl", "G", 2, null);
  await assert.rejects(failed.stageField(pack.catalogue, () => pack.build(1), r));
});

test("G38a4 the operator keeps a spent class in both directions between wheel and sorting fork", async () => {
  for (const kit of kits)
    for (const first of ["A", "B"] as const) {
      let holder: number | null = null;
      for (const family of [first, first === "A" ? "B" : "A"] as const) {
        const site = family === "A" ? "EMl" : "EMw";
        const pack = (family === "A" ? wheelPack : forkPack)(site, kit);
        const desk = await millOrders(family, site, kit, 1, holder);
        const receipt = await desk.stageField(pack.catalogue, pack.build);
        const slot = pack.catalogue[receipt.chosen - 1];
        const plan = await forkPlan(slot.seed, kit);
        const replay = await millOrders(family, site, kit, 1, holder);
        assert.deepEqual(await replay.stageField(pack.catalogue, pack.build, receipt), receipt);
        if (holder !== null) {
          assert.notEqual(receipt.digest, slot.digest);
          const stale = await millOrders(family, site, kit, 1, holder);
          await assert.rejects(
            stale.stageField(pack.catalogue, pack.build, { ...receipt, digest: slot.digest }),
          );
        }
        for (const i of chairs) assert(desk.confirmField(i, receipt));
        const scene = desk.beginMake(3950);
        assert(scene);
        assert.equal(await fingerprint(scene), receipt.digest);
        if (holder !== null)
          assert(!/claw-hammer|willow|mooring-line|punt/.test(JSON.stringify(scene)));
        const run = family === "A" ? await desk.startWheel(3950) : await desk.startFork(3950);
        try {
          let f = run.read();
          while (!f.closed) {
            f = run.step(
              f.riders.map((r, i) => ({
                ...ferryRoute(r, false),
                pull:
                  [pegX, pinX].some((x) => Math.abs(r.x - x) < 0.4) ||
                  ((holder !== null || i === 4) && Math.abs(r.x - plan.socketX) < 0.4),
              })),
            );
          }
          const result = run.result();
          assert(result?.next);
          assert.equal(f.owner, 4);
          assert.equal(f.water.launched, holder === null);
          assert.equal(result.next[owner[kit]], 4);
          assert.deepEqual(result.ticks, Array(6).fill(1685));
          assert.deepEqual(result.points, raceScores(0, result.ticks));
          if ("milliRadiansPerSecond" in f.water) {
            const turning: boolean = kit !== "S" && holder === null;
            assert.equal(result.field?.sample.value, f.water.milliRadiansPerSecond);
            assert.equal(result.field?.active, turning);
            assert.equal(result.next.sources.M, turning ? "B" : "C");
          }
          holder = result.next[owner[kit]];
        } finally {
          run.dispose();
        }
      }
    }
});

test("G38a4 a different kit cannot restore a spent peg or pin on a return visit", async () => {
  const first = await millOrders("A", "EMl", "G", 2, null);
  const gear = wheelPack("EMl", "G");
  const r = await first.stageField(gear.catalogue, gear.build);
  for (const seat of chairs) assert(first.confirmField(seat, r));
  const a = await first.startWheel(3950);
  const prior = await (async () => {
    try {
      let f = a.read();
      while (!f.closed)
        f = a.step(
          f.riders.map((p, i) => ({
            ...ferryRoute(p, false),
            pull:
              (i === 3 && Math.abs(p.x - pegX) < 0.4) || (i === 2 && Math.abs(p.x - pinX) < 0.4),
          })),
        );
      const next = a.result()?.next;
      assert(next);
      assert.equal(next.pegOwner, 3);
      assert.equal(next.pinOwner, 2);
      return next;
    } finally {
      a.dispose();
    }
  })();
  const sail = wheelPack("EMw", "S");
  const desk = await millOrders("A", "EMw", "S", 1, null, prior);
  const used = await desk.stageField(sail.catalogue, sail.build);
  assert.notEqual(used.digest, sail.catalogue[used.chosen - 1].digest);
  for (const seat of chairs) assert(desk.confirmField(seat, used));
  const scene = desk.beginMake(3950);
  assert(scene && !scene.bodies.some(([id]) => id === "peg" || id === "pin"));
  assert(scene.bodies.some(([id, , , state]) => id === "raft" && state === "floating"));
  const repeat = await desk.startWheel(3950);
  try {
    let s = repeat.read();
    const x = s.water.raftX;
    while (!s.closed) {
      s = repeat.step(
        s.riders.map((p) => ({
          ...ferryRoute(p, false),
          pull: [pegX, pinX].some((z) => Math.abs(p.x - z) < 0.45),
        })),
      );
      assert(!s.water.jammed);
      if (s.tick === 5) assert(s.water.raftX > x);
    }
    const next = repeat.result()?.next;
    assert(next);
    assert.equal(next.pegOwner, 3);
    assert.equal(next.pinOwner, 2);
    assert.equal(next.puntOwner, null);
  } finally {
    repeat.dispose();
  }
  const fresh = openingBoard(12, 1);
  assert.equal(fresh.pinOwner, null);
  assert.equal(fresh.pegOwner, null);
});
