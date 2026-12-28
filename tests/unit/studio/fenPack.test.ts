import assert from "node:assert/strict";
import test from "node:test";
import { chairs, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import {
  bloomChannel,
  bloomRun,
  notch,
  pad,
  padChannel,
  padRun,
  rinseX,
  shutterX,
} from "../../../src/games/edition/atlas/fen.ts";
import { bloomPack, padPack } from "../../../src/games/edition/atlas/fenPack.ts";
import { openOrders, projectOrders } from "../../../src/games/edition/atlas/orders.ts";
import { fenStock, hollowRoute, panelPlan } from "../../../src/games/edition/atlas/panel.ts";
import { panelPack, stock } from "../../../src/games/edition/atlas/panelPack.ts";
import { fingerprint } from "../../../src/games/edition/contracts/bytes.ts";
import { fen } from "./fenOrders.ts";
import { scope } from "./millOrders.ts";

const kits = ["G", "L", "S"] as const;
const returns = [
  {
    family: "B",
    create: padPack,
    launch: "startPad",
    wrong: "startBloom",
    op: "rinseOwner",
    lever: "rinse",
    at: rinseX,
  },
  {
    family: "C",
    create: bloomPack,
    launch: "startBloom",
    wrong: "startPad",
    op: "shutterOwner",
    lever: "shutter",
    at: shutterX,
  },
] as const;
for (const { family, create, launch, wrong, op, lever, at } of returns) {
  test(`F5${family} accepts only the installed scene and one receipt shared by all six`, async () => {
    assert(!(launch in (await projectOrders(openingBoard(), scope))));
    assert.throws(() => create("EMl", "G"));
    for (const kit of kits)
      for (const last of [1, 2] as const) {
        const orders = await fen(kit, last, {}, family);
        const p = create("EFc", kit);
        for (const fake of [
          panelPack("EFc", kit),
          create("EFc", kit === "G" ? "L" : "G"),
          (family === "B" ? bloomPack : padPack)("EFc", kit),
        ])
          await assert.rejects(orders.stageField(fake.catalogue, fake.build), /catalogue/);
        const receipt = await orders.stageField(p.catalogue, p.build);
        assert.equal(receipt.key, `F5${family}${kit}`);
        assert.equal(receipt.chosen, 3 - last);
        assert.equal(receipt.digest, await fingerprint(await p.build(receipt.chosen)));
        for (const i of chairs) {
          const fresh = await fen(kit, last, {}, family);
          assert.deepEqual(await fresh.stageField(p.catalogue, p.build, receipt), receipt);
          assert(!orders.confirmField(i, { ...receipt, preferred: last }));
          if (i === 5) await assert.rejects(orders[launch](3950));
          assert(orders.confirmField(i, receipt));
        }
        await assert.rejects(orders[wrong](3950));
        await assert.rejects(orders[launch](3949));
        const run = await orders[launch](3950);
        try {
          await assert.rejects(orders[launch](3950));
          assert.throws(() => orders.finish(chairs.map(() => 0)));
          assert.equal(run.read().state.tick, 0);
        } finally {
          run.dispose();
        }
        const fallback = await fen(kit, last, {}, family);
        const alt = await fallback.stageField(p.catalogue, async (pair) =>
          pair === last ? p.build(pair) : null,
        );
        assert.equal(alt.chosen, last);
        assert.equal(alt.fallback, "construction");
        const stale = await fen(kit, last, {}, family);
        await assert.rejects(
          stale.stageField(
            p.catalogue,
            async (pair) => (pair === last ? null : p.build(pair)),
            alt,
          ),
          /unavailable/,
        );
        const invalid = await fen(kit, last, {}, family);
        await assert.rejects(
          invalid.stageField(p.catalogue, async () => null),
          /No usable/,
        );
      }
  });

  test(`F5${family} records the final physical state and retains prior operators across all three kits`, async () => {
    for (const kit of kits) {
      const key = fenStock[kit];
      const p = create("EFc", kit);
      for (const prior of [false, true]) {
        const saved = prior ? { [key]: 1, [op]: 5 } : {};
        const o = await fen(kit, 2, saved, family);
        const receipt = await o.stageField(p.catalogue, p.build);
        assert.equal(receipt.digest === p.catalogue[0].digest, !prior);
        const changed = await fen(kit, 2, { [key]: 3, [op]: 2 }, family);
        await assert.rejects(changed.stageField(p.catalogue, p.build, receipt), /Different/);
        for (const i of chairs) assert(o.confirmField(i, receipt));
        const scene = o.beginMake(3950);
        assert(scene);
        const names = scene.bodies.map(([name]) => name);
        for (const name of [lever, stock[kit], ...(kit === "S" ? ["raft"] : [])])
          assert.equal(names.includes(name), !prior);
        assert.equal(await fingerprint(scene), receipt.digest);
        const plan = await panelPlan(scene.seed, kit);
        const run = await o[launch](3950);
        try {
          let f = run.read();
          while (!f.closed)
            f = run.step(
              f.riders.map((r, i) => ({
                ...hollowRoute(r, false),
                pull:
                  (i >= 2 && Math.abs(r.x - at) < 0.4) ||
                  (i >= 3 && Math.abs(r.x - plan.socketX) < 0.4),
              })),
            );
          const result = run.result();
          assert(result?.next && result.field);
          assert.deepEqual(
            result.ticks,
            chairs.map(() => 1600),
          );
          assert.equal(result.next[key], prior ? 1 : 3);
          assert.equal(result.next[op], prior ? 5 : 2);
          assert.equal(f.state.launched, !prior);
          assert.equal(result.field.sample.step, 1600);
          if ("padY" in f.state) {
            assert.equal(result.field.sample.value, Math.round((notch - f.state.padY) * 1000));
            assert.equal(result.next.sources.F, prior || kit === "G" ? "C" : "A");
          } else {
            assert.equal(result.field.sample.value, Math.round(f.state.growth * 1000));
            assert.equal(result.next.sources.F, prior ? "B" : "A");
          }
          assert.throws(() => run.step([]), /Closed/);
        } finally {
          run.dispose();
        }
      }
    }
  });

  test(`F5${family} malformed and held input cannot claim a lever or a class`, async () => {
    const machine = family === "B" ? padRun : bloomRun;
    const plan = await panelPlan(0, "L");
    for (const bad of [undefined, -1, 6, 0.5, "1"]) {
      const b = openingBoard();
      Reflect.set(b, op, bad);
      await assert.rejects(openOrders(b, scope), /Invalid board/);
    }
    await assert.rejects(machine(plan, 0, null, 7), /Fen operator/);
    await assert.rejects(machine(plan, 0, -1, null), /supply owner/);
    const run = await machine(plan, 0, null);
    try {
      let f = run.read();
      while (f.tick < 330) {
        if (f.tick === 90) {
          assert.throws(() =>
            run.step(
              chairs.map((i) => ({ axis: i === 4 ? Infinity : -1, jump: false, pull: true })),
            ),
          );
          assert.deepEqual(run.read(), f);
        }
        f = run.step(f.riders.map((r) => ({ ...hollowRoute(r, false), pull: true })));
      }
      assert.equal(f.owner, null);
      assert.equal("rinseOwner" in f.state ? f.state.rinseOwner : f.state.shutterOwner, null);
    } finally {
      run.dispose();
    }
  });
}

test("A rising pad carries grounded feet and never refreshes a held jump", async () => {
  const plan = await panelPlan(0, "G");
  const run = await padRun(plan, 0, null);
  try {
    let f = run.read(),
      rise = 0,
      departures = 0;
    while (f.tick < 810) {
      const prev = f;
      f = run.step(f.riders.map((r) => ({ ...hollowRoute(r, true), axis: r.x < 50.1 ? 0 : -1 })));
      const r = f.riders[0];
      if (r.jumped) departures++;
      if (f.tick >= 510) {
        assert.equal(r.support?.id, pad.id);
        assert(Math.abs(r.y - f.state.padY - pad.height / 2 - 0.615) < 0.002);
        rise += Math.max(0, r.y - prev.riders[0].y);
      }
    }
    assert.equal(departures, 1);
    assert(rise > 2.8);
  } finally {
    run.dispose();
  }
});

test("Depleted wash and shutter controls stay spent across changes in light", async () => {
  const plan = await panelPlan(0, "G");
  const frog = padChannel(plan),
    bloom = bloomChannel(plan);
  for (let i = 0; i < 3600; i++) {
    const guest = i === 0 ? 2 : 4;
    const f = frog.step(guest, false),
      b = bloom.step(guest, false);
    assert.equal(f.rinseOwner, 2);
    assert.equal(b.shutterOwner, 2);
    if (i > 520) assert.equal(f.tank, 0);
  }
});
