import assert from "node:assert/strict";
import test from "node:test";
import vectors from "../../../scripts/edition/cases/A2/vectors.json" with { type: "json" };
import { openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { projectOrders } from "../../../src/games/edition/atlas/orders.ts";
import { fingerprint } from "../../../src/games/edition/contracts/bytes.ts";
import { drawWord } from "../../../src/games/edition/contracts/c1.ts";
import type { Opening } from "../../../src/games/edition/contracts/c3.ts";

// Independent C3 construction fixtures. These two shapes are not shipped starts.
async function pair() {
  const scenes = [1, 2].map((pair) => ({
    ...structuredClone(vectors.C3.opening),
    pair,
    seed: 10 + pair,
  })) as unknown as Opening[];
  const catalogue = await Promise.all(
    scenes.map(async (scene) => ({ seed: scene.seed, digest: await fingerprint(scene) })),
  );
  const build = async (index: 1 | 2) => structuredClone(scenes[index - 1]);
  return { catalogue, build, scenes };
}
async function seal(last?: 1 | 2, contest = 1, pace: "Standard" | "Express" = "Standard") {
  const b = openingBoard(12, 0, 980);
  b.contest = contest;
  b.workshops.M = { seat: 5, receiver: 2, recipe: 8 };
  b.cargo.M = { seat: 0, mark: "G" };
  if (last) b.recent.M1BG = last;
  const maker = (contest - 1) % 6;
  const paths = [
    ["EMa", "EMl"],
    ["EMl", "EMw"],
    ["ETw", "ETd", "ETp"],
    ["ESb", "ESa"],
    ["EYw"],
    ["EBb", "EBa"],
  ];
  const idx = (seat: number) => (seat + 6 - maker) % 6;
  b.positions = b.positions.map((_, i) => paths[idx(i)][0]);
  const scope = { pace, room: 9, epoch: 1, revision: 1, start: 500, online: true };
  const orders = await projectOrders(
    b,
    scope,
    (_d, _s, receiver, recipe) => receiver === 1 && recipe === 99,
  );
  for (let i = 0; i < 6; i++) {
    const j = idx(i);
    const plan = orders.prepare(
      i,
      paths[j],
      j === 1
        ? { kind: "Workshop", receiver: 1, recipe: 99 }
        : j === 2
          ? { kind: "Dispatch", district: "M", mark: "S" }
          : null,
    );
    assert(plan);
    assert.equal(orders.lock(i, { id: 1, tick: 0, plan }, 500).reason, "sealed");
  }
  const journey = orders.reveal(500);
  assert(journey);
  assert.equal(journey.supply.winner, "G");
  return { orders, journey, b };
}
test("G36 both clocks require six matching field receipts and a fully elapsed Arrival", async () => {
  const { catalogue, build } = await pair();
  for (const pace of ["Standard", "Express"] as const) {
    const { orders } = await seal(2, 1, pace);
    const at = pace === "Standard" ? 6950 : 3950;
    assert.equal(orders.publicState().readyAt, at);
    assert.throws(() => orders.finish([0, 1, 2, 3, 4, 5]));
    const receipt = await orders.stageField(catalogue, build);
    for (let i = 0; i < 5; i++) assert(orders.confirmField(i, receipt));
    assert(orders.confirmField(1, receipt));
    assert(!orders.confirmField(5, { ...receipt, key: "M2BG" }));
    assert(!orders.confirmField(6, receipt));
    assert.equal(orders.beginMake(at), undefined);
    assert(orders.confirmField(5, receipt));
    assert.equal(orders.beginMake(at - 0.001), undefined);
    const field = orders.beginMake(at);
    assert(field);
    assert.equal(await fingerprint(field), receipt.digest);
    field.bodies.length = 0;
    assert.deepEqual(orders.beginMake(at + 200), await build(receipt.chosen));
    await assert.rejects(
      (await seal(2, 1, pace === "Standard" ? "Express" : "Standard")).orders.stageField(
        catalogue,
        build,
        receipt,
      ),
    );
  }
});
test("G36 all six clients reconstruct the exact pair and draw only on an unused tie", async () => {
  const { catalogue, build } = await pair();
  const expected = await drawWord(980, "atlas", 0);
  const receipt = await (await seal()).orders.stageField(catalogue, build);
  assert.equal(receipt.chosen, (expected % 2) + 1);
  assert.deepEqual(receipt.draw, { index: 0, word: expected });
  assert.equal(receipt.fallback, null);
  assert.equal(receipt.key, "M1BG");
  for (let i = 0; i < 6; i++) {
    const { orders } = await seal();
    const calls: number[] = [];
    const replay = await orders.stageField(
      catalogue,
      async (index) => {
        calls.push(index);
        return build(index);
      },
      receipt,
    );
    assert.deepEqual(replay, receipt);
    assert.deepEqual(calls, [receipt.chosen]);
    assert.deepEqual(
      await orders.stageField(catalogue, async () => {
        throw Error("no reroll");
      }),
      receipt,
    );
  }
  for (const previous of [1, 2] as const) {
    const { orders } = await seal(previous);
    const other = await orders.stageField(catalogue, build);
    assert.equal(other.draw, null);
    assert.equal(other.chosen, 3 - previous);
  }
});
test("G36 one precommit sibling substitution only, no alternate on replay or a broken pair", async () => {
  const { catalogue, build } = await pair();
  const { orders } = await seal(2);
  const calls: number[] = [];
  const swapped = await orders.stageField(catalogue, async (i) => {
    calls.push(i);
    if (i === 1) throw Error("missing");
    return build(i);
  });
  assert.deepEqual(calls, [1, 2]);
  assert.equal(swapped.fallback, "construction");
  assert.equal(swapped.chosen, 2);
  assert.deepEqual(await (await seal(2)).orders.stageField(catalogue, build, swapped), swapped);
  await assert.rejects(
    (await seal(2)).orders.stageField(
      catalogue,
      async (i) => {
        assert.equal(i, 2);
        return build(1);
      },
      swapped,
    ),
  );
  await assert.rejects(
    (await seal(2)).orders.stageField(catalogue, build, { ...swapped, chosen: 1 }),
  );
  await assert.rejects((await seal(2)).orders.stageField([catalogue[0], catalogue[0]], build));
  for (const flaw of ["gate", "plate", "family", "kit", "bounds", "digest"]) {
    const { catalogue, build, scenes } = await pair();
    for (const o of scenes) {
      if (flaw === "gate") o.gates[1][3] = false;
      if (flaw === "plate") o.plate = "M2";
      if (flaw === "family") o.encounter = "A";
      if (flaw === "kit") o.kit = "L";
      if (flaw === "bounds") o.gates[1][4][0] = 200000;
      if (flaw !== "digest") catalogue[o.pair - 1].digest = await fingerprint(o);
      else o.revision++;
    }
    const { orders } = await seal();
    await assert.rejects(orders.stageField(catalogue, build), flaw);
    assert.throws(() => orders.finish([1, 1, 1, 1, 1, 1]));
  }
});
test("G36 a stale callback cannot reveal or open a field before the last confirmed lock", async () => {
  const d = await projectOrders(openingBoard(), {
    room: 1,
    epoch: 2,
    revision: 1,
    pace: "Express",
    start: 500,
    online: true,
  });
  for (let i = 0; i < 6; i++) {
    const plan = d.prepare(i, d.desk.fallback(i).path);
    assert(plan);
    assert.equal(d.lock(i, { id: 1, tick: 840, plan }, 14500).reason, "sealed");
  }
  assert.equal(d.reveal(500), undefined);
  assert.equal(d.reveal(14499), undefined);
  assert(d.reveal(14500));
  assert.equal(d.publicState().readyAt, 17950);
});
test("G37 preserve every committed threshold crossing and reject prior contest evidence on identical terrain", async () => {
  const { catalogue, build } = await pair();
  const prior = await (await seal(2, 7)).orders.stageField(catalogue, build);
  for (const [values, active] of [
    [[0, 0, 60, 51], true],
    [[0, 60, 45, 51], false],
    [[0, 60, null, 51], false],
  ] as const) {
    const { orders } = await seal(2);
    const r = await orders.stageField(catalogue, build);
    assert.equal(prior.digest, r.digest);
    assert.notEqual(prior.revision, r.revision);
    const sample = { revision: r.revision, digest: r.digest, step: 0, target: "fork", value: 0 };
    assert.throws(() => orders.runStep(sample));
    for (let i = 0; i < 6; i++) assert(orders.confirmField(i, r));
    assert(orders.beginMake(6950));
    assert.throws(() => orders.runStep({ ...sample, revision: prior.revision }));
    assert.throws(() => orders.runStep({ ...sample, step: 1 }));
    let state: ReturnType<typeof orders.runStep> | undefined;
    for (const [step, value] of values.entries())
      state = orders.runStep({ ...sample, step, value });
    assert.equal(state?.active, active);
    const last = { ...sample, step: 3, value: 51 };
    assert.throws(() => orders.finish([0, 1, 1, 2, 2, 3], { ...last, revision: prior.revision }));
    const v = orders.finish([0, 1, 1, 2, 2, 3], last);
    assert.equal(v.field?.active, active);
    assert.equal(v.field?.base, active ? "C" : "A");
    assert.throws(() => orders.runStep({ ...last, step: 4 }));
  }
});
test("G37 final witnessed mechanism selects from the played family separately from new deliveries", async () => {
  for (const [value, next] of [
    [60, "C"],
    [45, "A"],
    [51, "A"],
    [null, "A"],
  ] as const) {
    const { catalogue, build } = await pair();
    const { orders, journey } = await seal(2);
    const receipt = await orders.stageField(catalogue, build);
    for (let i = 0; i < 6; i++) assert(orders.confirmField(i, receipt));
    assert(orders.beginMake(6950));
    const ticks = [2, 3, 3, 5, 6, 10];
    const sample = {
      revision: receipt.revision,
      step: 10,
      digest: receipt.digest,
      target: "fork",
      value,
    };
    for (let step = 0; step <= 10; step++) orders.runStep({ ...sample, step });
    for (const invalid of [
      { ...sample, step: 9 },
      { ...sample, step: 11 },
      { ...sample, target: "wheel" },
      { ...sample, digest: "wrong" },
      { ...sample, value: 3.14 },
    ])
      assert.throws(() => orders.finish(ticks, invalid));
    assert.throws(() => orders.finish(ticks));
    const v = orders.finish(ticks, sample);
    assert.deepEqual(orders.finish(ticks, sample), v);
    assert.throws(() => orders.finish(ticks, { ...sample, value: 12 }));
    assert(v.next);
    assert.equal(v.next.sources.M, next);
    assert.equal(v.next.recent.M1BG, 1);
    assert.equal(v.next.atlasDraws, 0);
    assert.equal(v.next.workshops.M.recipe, 99);
    assert.deepEqual(v.next.cargo.M, { seat: 2, mark: "S" });
    assert.equal(v.next.previous, "M");
    assert.deepEqual(v.next.scores, [6, 3, 3, 2, 1, 0]);
    assert.deepEqual(
      v.next.positions,
      journey.orders.map((o) => o.quote.endpoint),
    );
    assert.deepEqual(
      v.next.fares,
      journey.orders.map((o) => Math.min(4, o.purse[2] + 1)),
    );
    assert.equal(v.field?.played, "B");
    assert.equal(v.field?.next, "A");
  }
});
test("G37 final tick, changes in tide and last contest never open a phantom trip", async () => {
  for (const contest of [3, 12]) {
    const { catalogue, build } = await pair();
    const { orders } = await seal(undefined, contest);
    const r = await orders.stageField(catalogue, build);
    for (let i = 0; i < 6; i++) assert(orders.confirmField(i, r));
    assert(orders.beginMake(6950));
    const ticks = [1, 2, 3, 4, 2399, null];
    const sample = {
      revision: r.revision,
      digest: r.digest,
      step: 2399,
      target: "fork",
      value: 90,
    };
    for (let step = 0; step <= 2399; step++) orders.runStep({ ...sample, step });
    assert.throws(() => orders.finish(ticks, { ...sample, step: 2398 }));
    const v = orders.finish(ticks, sample);
    if (contest === 12) {
      assert.equal(v.next, null);
      assert.equal(v.field?.next, null);
    } else {
      assert(v.next);
      assert.equal(v.next.atlasDraws, 1);
      assert.equal(v.next.recent.M1BG, r.chosen);
      const later = await projectOrders(v.next, {
        room: 2,
        epoch: 1,
        revision: 2,
        start: 1000,
        online: true,
      });
      assert.equal(later.desk.tide, "high");
      assert.equal(later.desk.maker, 3);
      assert(later.desk.choices(3).every((q) => q.endpoint[1] !== "M"));
    }
  }
});
