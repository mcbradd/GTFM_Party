import assert from "node:assert/strict";
import test from "node:test";
import { chairs, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { forkPlan, punt } from "../../../src/games/edition/atlas/fork.ts";
import { forkPack } from "../../../src/games/edition/atlas/forkPack.ts";
import { openOrders } from "../../../src/games/edition/atlas/orders.ts";
import { fingerprint } from "../../../src/games/edition/contracts/bytes.ts";
import { ferryRoute } from "../../../src/games/edition/maker/opening.ts";

import { millOrders, owner, scope } from "./millOrders.ts";

const kits = ["L", "S"] as const;
type Supply = (typeof kits)[number];

test("G38b6 willow and punt require distinct installed receipts for the actual vote and site", async () => {
  const seen = new Set<string>();
  for (const site of ["EMl", "EMw"])
    for (const kit of kits) {
      const pack = forkPack(site, kit);
      for (const p of [1, 2] as const) {
        const scene = await pack.build(p);
        assert.equal(scene.kit, kit);
        assert.equal(scene.site, site);
        assert.equal(scene.pair, p);
        const digest = await fingerprint(scene);
        assert.equal(digest, pack.catalogue[p - 1].digest);
        assert(!seen.has(digest));
        seen.add(digest);
        assert(!scene.bodies.some((b) => b[0] === "claw-hammer"));
        assert(scene.bodies.some((b) => b[0] === (kit === "S" ? "punt" : "willow")));
        assert.equal(
          scene.volumesMm.some((v) => v[0] === "punt-run"),
          kit === "S",
        );
        const orders = await millOrders("B", site, kit, p, null);
        const wrong = forkPack(site, kit === "L" ? "S" : "L");
        await assert.rejects(orders.stageField(wrong.catalogue, wrong.build), /Unrecognized/);
        const receipt = await orders.stageField(pack.catalogue, pack.build);
        assert.equal(receipt.key, `M1B${kit}`);
        assert.equal(receipt.chosen, 3 - p);
        for (const seat of chairs) assert(orders.confirmField(seat, receipt));
        const run = await orders.startFork(3950);
        assert.equal(run.read().water.puntX, kit === "S" ? punt.dock : null);
        run.dispose();
      }
    }
  assert.equal(seen.size, 8);
  assert.throws(() => forkPack("EMl", "X" as Supply));
  assert(Object.isFrozen(punt));
});

test("G38b6 only the active class is consumed and its prior owner survives another visit", async () => {
  for (const kit of kits) {
    const pack = forkPack("EMl", kit);
    for (const spent of [false, true]) {
      const orders = await millOrders("B", "EMl", kit, spent ? 1 : 2, spent ? 0 : null);
      const receipt = await orders.stageField(pack.catalogue, pack.build);
      for (const seat of chairs) assert(orders.confirmField(seat, receipt));
      const plan = await forkPlan(pack.catalogue[receipt.chosen - 1].seed, kit);
      const scene = orders.beginMake(3950);
      assert(scene);
      assert.equal(
        scene.bodies.some(([name]) => name === (kit === "L" ? "willow" : "punt")),
        !spent,
      );
      assert.equal(
        scene.volumesMm.some(([name]) => name === "punt-run"),
        kit === "S" && !spent,
      );
      assert.equal(await fingerprint(scene), receipt.digest);
      assert.equal(receipt.digest !== pack.catalogue[receipt.chosen - 1].digest, spent);
      const replay = await millOrders("B", "EMl", kit, spent ? 1 : 2, spent ? 0 : null);
      assert.deepEqual(await replay.stageField(pack.catalogue, pack.build, receipt), receipt);
      if (spent) {
        const stale = await millOrders("B", "EMl", kit, 1, 0);
        await assert.rejects(
          stale.stageField(pack.catalogue, pack.build, {
            ...receipt,
            digest: pack.catalogue[receipt.chosen - 1].digest,
          }),
        );
      }
      const run = await orders.startFork(3950);
      try {
        let s = run.read();
        while (!s.closed) {
          s = run.step(
            s.riders.map((r) => ({
              ...ferryRoute(r, false),
              pull: Math.abs(r.x - plan.socketX) < 0.45,
            })),
          );
        }
        const result = run.result();
        assert(result?.next);
        assert.equal(s.water.launched, !spent);
        assert.equal(result.next[owner[kit]], 0);
        assert.equal(result.next[kit === "S" ? "willowOwner" : "puntOwner"], null);
        assert.equal(result.next.hammerOwner, 5);
        assert.equal(result.field?.sample.value, s.water.degrees);
        assert.deepEqual(result.ticks, Array(6).fill(1685));
      } finally {
        run.dispose();
      }
    }
    for (const bad of [undefined, 6, -1, 0.5, "0", false]) {
      const b = openingBoard();
      Reflect.set(b, owner[kit], bad);
      await assert.rejects(openOrders(b, scope), /Invalid board/);
    }
    assert.equal(openingBoard(12, 1)[owner[kit]], null);
  }
});
