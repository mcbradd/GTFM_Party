import assert from "node:assert/strict";
import test from "node:test";
import { chairs, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import type { Receipt } from "../../../src/games/edition/atlas/field.ts";
import { forkOpening, forkPack } from "../../../src/games/edition/atlas/forkPack.ts";
import { openOrders } from "../../../src/games/edition/atlas/orders.ts";
import { fingerprint } from "../../../src/games/edition/contracts/bytes.ts";
import { ferryRoute } from "../../../src/games/edition/maker/opening.ts";

const paths = [
  ["EMa", "EMl"],
  ["EMl", "EMw"],
  ["ETw", "ETd", "ETp"],
  ["ESb", "ESa"],
  ["EYw"],
  ["EBb", "EBa"],
];
async function arrive(
  recent: 1 | 2,
  hammerOwner: number | null = null,
  pack = forkPack("EMl"),
  expected?: Receipt,
) {
  const b = openingBoard(12, 0, 980);
  b.sources.M = "B";
  b.recent.M1BG = recent;
  b.hammerOwner = hammerOwner;
  b.cargo.M = { seat: 0, mark: "G" };
  b.positions = paths.map((p) => p[0]);
  const orders = await openOrders(b, {
    pace: "Express",
    room: 3,
    epoch: 1,
    revision: 1,
    start: 500,
    online: true,
  });
  for (const i of chairs) {
    const plan = orders.prepare(i, paths[i]);
    assert(plan);
    assert.equal(orders.lock(i, { id: 1, tick: 0, plan }, 500).reason, "sealed");
  }
  const trip = orders.reveal(500);
  assert.equal(trip?.supply.winner, "G");

  const receipt = await orders.stageField(pack.catalogue, pack.build, expected);
  assert.equal(receipt.preferred, 3 - recent);
  if (!receipt.fallback) assert.equal(receipt.chosen, receipt.preferred);
  return { orders, receipt };
}
test("G38b3 both Pin Ferry stops reconstruct the installed pair exactly and reject unapproved packs", async () => {
  for (const site of ["EMl", "EMw"]) {
    const { catalogue, build } = forkPack(site);
    for (const p of [1, 2] as const) {
      const o = await build(p);
      assert.equal(o.site, site);
      assert.equal(o.road.ticks, 1686);
      assert.equal(o.gauge.target, "fork");
      assert.equal(await fingerprint(o), catalogue[p - 1].digest);
      assert.deepEqual(o, await forkOpening(site, p, catalogue[p - 1].seed));
    }
  }
  assert.throws(() => forkPack("EMa"));
});
test("G38b3 actual crossings drive the final weather, one hammer and a fresh six-seat verdict", async () => {
  for (const recent of [1, 2] as const) {
    const { orders, receipt } = await arrive(recent);
    for (const i of chairs.slice(0, 5)) assert(orders.confirmField(i, receipt));
    await assert.rejects(orders.startFork(3950));
    assert(orders.confirmField(5, receipt));
    await assert.rejects(orders.startFork(3949));
    const run = await orders.startFork(3950);
    try {
      await assert.rejects(orders.startFork(3950));
      assert.throws(() => orders.finish([1, 1, 1, 1, 1, 1]));
      const shared = {
        target: "fork",
        value: 70,
        revision: receipt.revision,
        digest: receipt.digest,
        step: 0,
      };
      assert.throws(() => orders.runStep(shared));
      let state = run.read();
      while (!state.closed) {
        const commands = state.riders.map((r, i) => ({
          axis:
            recent === 1 && i === 1 && r.x >= 46 && state.tick < 800
              ? 0
              : ferryRoute(r, false).axis,
          jump: i < 2 && r.y >= 24 && r.x >= 49.45 && r.x < 54,
          pull: recent === 2 && r.x >= 12 && r.x < 46 && state.tick % 2 === 0,
        }));
        state = run.step(commands);
      }
      const verdict = run.result();
      assert(verdict?.next);
      assert.equal(verdict.next.hammerOwner, recent === 1 ? null : 0);
      assert.equal(verdict.next.sources.M, recent === 1 ? "A" : "C");
      assert.equal(verdict.field?.sample.value, state.water.degrees);
      assert.equal(verdict.field?.sample.step, state.tick - 1);
      assert.deepEqual(verdict.ticks, state.ticks);
      assert.deepEqual(state.ticks.slice(2), Array(4).fill(1685));
      assert.equal((state.ticks[0] ?? 0) < 1400, recent === 2);
      if (recent === 1) assert((state.ticks[1] ?? Infinity) < 1400);
      assert.throws(() => run.step([]));
    } finally {
      run.dispose();
    }
  }
});

test("G38b3 public field cannot accept a detached step or six invented finishes before physics", async () => {
  for (const recent of [1, 2] as const) {
    const { orders, receipt } = await arrive(recent);
    for (const i of chairs) assert(orders.confirmField(i, receipt));
    assert(orders.beginMake(3950));
    const sample = {
      revision: receipt.revision,
      digest: receipt.digest,
      target: "fork",
      value: 74,
      step: 0,
    };
    assert.throws(() => orders.runStep(sample));
    assert.throws(() => orders.finish([0, 0, 0, 0, 0, 0], sample));
    const run = await orders.startFork(3950);
    run.dispose();
  }
});
test("G38b3 a board must identify a real hammer owner or have an unused hammer before Orders", async () => {
  for (const bad of [undefined, 6, -1, "1", 0.5]) {
    const b = openingBoard();
    Reflect.set(b, "hammerOwner", bad);
    await assert.rejects(
      openOrders(b, { pace: "Standard", room: 1, revision: 1, epoch: 2, online: true, start: 0 }),
      /Invalid board/,
    );
  }
});
test("G38b3 substituted catalogue cannot authorize its own modified opening", async () => {
  const custom = forkPack("EMl");
  const original = custom.build;
  custom.build = async (i) => ({ ...(await original(i)), revision: 67 });
  for (const n of [1, 2] as const)
    custom.catalogue[n - 1].digest = await fingerprint(await custom.build(n));
  await assert.rejects(arrive(1, null, custom), /Unrecognized/);
});
test("G38b3 a damaged installed start can use its sibling once, then six clients must replay exactly", async () => {
  const fixed = forkPack("EMl");
  const build = async (i: 1 | 2) => {
    if (i === 1) throw Error("missing channel");
    return fixed.build(i);
  };
  const { receipt } = await arrive(2, null, { ...fixed, build });
  assert.equal(receipt.chosen, 2);
  assert.equal(receipt.fallback, "construction");
  for (const seat of chairs) {
    const tried: number[] = [];
    const replay = await arrive(
      2,
      null,
      {
        ...fixed,
        build: async (i) => {
          tried.push(i);
          return fixed.build(i);
        },
      },
      receipt,
    );
    assert.deepEqual(tried, [2]);
    assert.deepEqual(replay.receipt, receipt);
    assert(replay.orders.confirmField(seat, receipt));
  }
  const damaged = async (i: 1 | 2) => {
    if (i === 2) throw Error("cannot recover");
    return fixed.build(i);
  };
  await assert.rejects(
    arrive(2, null, { ...fixed, build: damaged }, receipt),
    /Committed opening unavailable/,
  );
  await assert.rejects(
    arrive(2, null, {
      ...fixed,
      build: async () => {
        throw Error("missing pair");
      },
    }),
    /No usable/,
  );
});
