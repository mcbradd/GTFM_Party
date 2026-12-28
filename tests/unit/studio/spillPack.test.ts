import assert from "node:assert/strict";
import test from "node:test";
import { raceScores } from "../../../src/core/raceScores.ts";
import { type Board, chairs, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { forkPlan } from "../../../src/games/edition/atlas/fork.ts";
import { forkPack } from "../../../src/games/edition/atlas/forkPack.ts";
import { openOrders, projectOrders } from "../../../src/games/edition/atlas/orders.ts";
import { rackX } from "../../../src/games/edition/atlas/spill.ts";
import { spillPack } from "../../../src/games/edition/atlas/spillPack.ts";
import { wheelPack } from "../../../src/games/edition/atlas/wheelPack.ts";
import { fingerprint } from "../../../src/games/edition/contracts/bytes.ts";
import { ferryRoute } from "../../../src/games/edition/maker/opening.ts";
import { millOrders, owner, scope } from "./millOrders.ts";

const kits = ["G", "L", "S"] as const;

test("G38c3 six peers must admit the right site, vote and hoist phase", async () => {
  assert(!("startSpill" in (await projectOrders(openingBoard(), scope))));
  const seen = new Set<string>();
  for (const site of ["EMl", "EMw"])
    for (const kit of kits)
      for (const recent of [1, 2] as const) {
        const desk = await millOrders("C", site, kit, recent, null);
        const pack = spillPack(site, kit);
        for (const wrong of [
          forkPack(site, kit),
          wheelPack(site, kit),
          spillPack(site === "EMl" ? "EMw" : "EMl", kit),
          spillPack(site, kit === "G" ? "S" : "G"),
        ])
          await assert.rejects(desk.stageField(wrong.catalogue, wrong.build), /Unrecognized/);
        const r = await desk.stageField(pack.catalogue, pack.build);
        assert.equal(r.key, `M1C${kit}`);
        assert.equal(r.chosen, 3 - recent);
        assert.equal(r.fallback, null);
        assert(!seen.has(r.digest));
        seen.add(r.digest);
        assert.equal(r.digest, await fingerprint(await pack.build(r.chosen)));
        assert(!desk.confirmField(0, { ...r, digest: pack.catalogue[recent - 1].digest }));
        for (const i of chairs.slice(1)) assert(desk.confirmField(i, r));
        await assert.rejects(desk.startSpill(3950));
        assert(desk.confirmField(0, r));
        await assert.rejects(desk.startSpill(3949));
        await assert.rejects(desk.startFork(3950));
        await assert.rejects(desk.startWheel(3950));
        const run = await desk.startSpill(3950);
        try {
          assert.throws(() => desk.finish(Array(6).fill(0)));
          assert.equal(run.read().water.rackSeat, null);
          await assert.rejects(desk.startSpill(3950));
        } finally {
          run.dispose();
        }
      }
  assert.equal(seen.size, 12);
});

test("G38c3 damaged hoist falls back once but exact replays cannot switch starts", async () => {
  const pack = spillPack("EMl", "L");
  const desk = await millOrders("C", "EMl", "L", 2, null);
  const r = await desk.stageField(pack.catalogue, async (p) =>
    p === 1 ? { ...(await pack.build(1)), dependencies: [] } : pack.build(p),
  );
  assert.equal(r.chosen, 2);
  assert.equal(r.fallback, "mismatch");
  const replay = await millOrders("C", "EMl", "L", 2, null);
  assert.deepEqual(await replay.stageField(pack.catalogue, pack.build, r), r);
  const failed = await millOrders("C", "EMl", "L", 2, null);
  await assert.rejects(failed.stageField(pack.catalogue, () => pack.build(1), r));
});

async function trip(kit: (typeof kits)[number], prior: Board, divert: boolean, seat: number) {
  const site = prior.rackOwner === null ? "EMl" : "EMw";
  const pack = spillPack(site, kit);
  const holder = prior[owner[kit]];
  const open = () => millOrders("C", site, kit, 1, holder, prior);
  const desk = await open();
  const r = await desk.stageField(pack.catalogue, pack.build);
  const slot = pack.catalogue[r.chosen - 1];
  if (prior.rackOwner !== null || holder !== null) {
    assert.notEqual(r.digest, slot.digest);
    await assert.rejects(
      (await open()).stageField(pack.catalogue, pack.build, { ...r, digest: slot.digest }),
    );
  }
  assert.deepEqual(await (await open()).stageField(pack.catalogue, pack.build, r), r);
  for (const i of chairs) assert(desk.confirmField(i, r));
  const scene = desk.beginMake(3950);
  assert(scene && (await fingerprint(scene)) === r.digest);
  if (prior.rackOwner !== null) assert(!/"(twig|rack)"/.test(JSON.stringify(scene)));
  if (holder !== null) assert(!/claw-hammer|willow|mooring-line|punt/.test(JSON.stringify(scene)));
  const plan = await forkPlan(slot.seed, kit);
  const run = await desk.startSpill(3950);
  try {
    let f = run.read();
    while (!f.closed)
      f = run.step(
        f.riders.map((p, i) => ({
          ...ferryRoute(p, false),
          pull: i === seat && Math.abs(p.x - (divert ? rackX : plan.socketX)) < 0.4,
        })),
      );
    const v = run.result();
    assert(v?.next);
    assert.deepEqual(v.points, raceScores(0, v.ticks));
    assert.deepEqual(v.ticks, Array(6).fill(1685));
    assert.equal(v.field?.sample.value, f.water.perMille);
    assert.equal(v.next.sources.M, f.water.seal === 1 ? "A" : "B");
    assert.equal(v.next.pegOwner, prior.pegOwner);
    assert.equal(v.next.pinOwner, prior.pinOwner);
    return v.next;
  } finally {
    run.dispose();
  }
}

test("G38c4 a repair can steer the next trip, never refresh a supply, peg, pin or twig", async () => {
  const start = openingBoard();
  start.pegOwner = 5;
  start.pinOwner = 4;
  for (const kit of kits) {
    const first = await trip(kit, start, false, 3);
    assert.equal(first[owner[kit]], 3);
    assert.equal(first.sources.M, kit === "S" ? "A" : "B");
    assert.equal(first.rackOwner, null);
    const second = await trip(kit, first, false, 0);
    assert.equal(second[owner[kit]], 3);
    assert.equal(second.sources.M, "A");
  }
  const dry = await trip("G", start, true, 2);
  assert.equal(dry.rackOwner, 2);
  assert.equal(dry.sources.M, "B");
  const later = await trip("L", dry, true, 1);
  assert.equal(later.rackOwner, 2);
  assert.equal(later.sources.M, "B");
  assert.equal(openingBoard(12, 1).rackOwner, null);
  for (const bad of [undefined, 6, -1, 0.2, "2"]) {
    const b = openingBoard();
    Reflect.set(b, "rackOwner", bad);
    await assert.rejects(openOrders(b, scope), /Invalid board/);
  }
});
