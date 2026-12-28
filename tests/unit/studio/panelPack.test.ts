import assert from "node:assert/strict";
import test from "node:test";
import { chairs, type FenUses, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { openOrders, projectOrders } from "../../../src/games/edition/atlas/orders.ts";
import {
  fenStock,
  hollowRoute,
  lampX,
  panelChannel,
  panelPlan,
  panelRun,
  shadeX,
} from "../../../src/games/edition/atlas/panel.ts";
import { panelPack } from "../../../src/games/edition/atlas/panelPack.ts";
import { wheelPack } from "../../../src/games/edition/atlas/wheelPack.ts";
import { fingerprint } from "../../../src/games/edition/contracts/bytes.ts";
import { scope } from "./millOrders.ts";

const kits = ["G", "L", "S"] as const;
type Kit = (typeof kits)[number];
async function fen(kit: Kit, recent: 1 | 2, prior: Partial<FenUses> = {}) {
  const b = Object.assign(openingBoard(), prior);
  b.recent[`F5A${kit}`] = recent;
  const o = await openOrders(b, scope);
  const ends = {
    G: ["ETd", "ESa", "EYd", "EBa"],
    L: ["ETl", "ESl", "EYl", "EBl"],
    S: b.positions.slice(2),
  };
  const targets = ["EFc", "EFb", ...ends[kit]];
  for (const i of chairs) {
    const q = o.desk.choices(i).find((c) => c.endpoint === targets[i]);
    assert(q);
    const plan = o.prepare(i, q.path);
    assert(plan);
    assert.equal(o.lock(i, { id: 1, tick: 0, plan }, 500).reason, "sealed");
  }
  assert.equal(o.reveal(500)?.supply.winner, kit);
  return o;
}

test("F5 binds the landing, supply, phase and all six confirmations before opening", async () => {
  assert(!("startPanel" in (await projectOrders(openingBoard(), scope))));
  assert.throws(() => panelPack("EMl", "L"));
  for (const k of kits)
    for (const last of [1, 2] as const) {
      const o = await fen(k, last);
      const p = panelPack("EFc", k);
      for (const wrong of [wheelPack("EMl", k), panelPack("EFc", k === "G" ? "S" : "G")])
        await assert.rejects(o.stageField(wrong.catalogue, wrong.build), /catalogue/);
      const r = await o.stageField(p.catalogue, p.build);
      assert.equal(r.chosen, 3 - last);
      assert.equal(r.digest, await fingerprint(await p.build(r.chosen)));
      assert.equal(r.draw, null);
      for (const i of chairs) {
        const peer = await fen(k, last);
        assert.deepEqual(await peer.stageField(p.catalogue, p.build, r), r);
        assert(!o.confirmField(i, { ...r, digest: "0".repeat(64) }));
        assert(o.confirmField(i, r));
      }
      assert(!o.beginMake(3949));
      assert.equal(o.beginMake(3950)?.site, "EFc");
      await assert.rejects(o.startWheel(3950));
      const run = await o.startPanel(3950);
      try {
        await assert.rejects(o.startPanel(3950));
        assert.throws(() => o.finish(chairs.map(() => 0)));
      } finally {
        run.dispose();
      }
    }
});

test("only an uncommitted authority may substitute the other qualified phase", async () => {
  const p = panelPack("EFc", "L");
  const o = await fen("L", 2);
  const r = await o.stageField(p.catalogue, async (pair) =>
    pair === 1 ? { ...(await p.build(pair)), bodies: [] } : p.build(pair),
  );
  assert.equal(r.chosen, 2);
  assert(r.fallback);
  const peer = await fen("L", 2);
  await assert.rejects(
    peer.stageField(p.catalogue, async () => p.build(1), r),
    /unavailable/,
  );
  const bad = await fen("L", 2);
  await assert.rejects(
    bad.stageField(p.catalogue, async () => null),
    /No usable/,
  );
});

test("the panel, near light and shade do not refresh with another seat or a return", async () => {
  for (const k of kits) {
    const stock = fenStock[k];
    const p = panelPack("EFc", k);
    for (const prior of [false, true]) {
      const saved = prior ? { lampOwner: 2, shadeOwner: 4, [stock]: 5 } : {};
      const o = await fen(k, 2, saved);
      const receipt = await o.stageField(p.catalogue, p.build);
      for (const i of chairs) assert(o.confirmField(i, receipt));
      const scene = o.beginMake(3950);
      assert(scene);
      const names = scene.bodies.map(([name]) => name);
      for (const name of ["lamp", "shade", { G: "mirror", L: "nectar", S: "reed" }[k]])
        assert.equal(names.includes(name), !prior);
      assert.equal(receipt.digest, await fingerprint(scene));
      const run = await o.startPanel(3950);
      const plan = await panelPlan(scene.seed, k);
      try {
        let f = run.read();
        while (!f.closed)
          f = run.step(
            f.riders.map((r, i) => ({
              ...hollowRoute(r, i !== 5),
              pull: [lampX, shadeX, plan.socketX].some((x) => Math.abs(r.x - x) < 0.4),
            })),
          );
        const result = run.result();
        assert(result?.next);
        assert.equal(result.next[stock], prior ? 5 : 0);
        assert.equal(result.next.lampOwner, prior ? 2 : 0);
        assert.equal(result.next.shadeOwner, prior ? 4 : 0);
        assert.equal(f.state.launched, !prior);
        assert.equal(f.state.lamp, !prior);
        assert.equal(f.state.shade, !prior);
        assert.equal(result.field?.sample.value, f.state.load);
        assert.equal(result.next.sources.F, "B");
        assert(f.ticks.every((t) => t !== null));
      } finally {
        run.dispose();
      }
    }
  }
});

test("held commands, aerial passes, invalid packets and invalid owners cannot claim a socket", async () => {
  const p = await panelPlan(1, "S");
  for (const bad of [undefined, -1, 6, 3.2, "0"]) {
    for (const key of ["lampOwner", "shadeOwner", ...Object.values(fenStock)]) {
      const b = openingBoard();
      Reflect.set(b, key, bad);
      await assert.rejects(openOrders(b, scope), /Invalid board/);
    }
  }
  assert.throws(() => panelChannel(p, { lampOwner: 7, shadeOwner: null }));
  await assert.rejects(panelRun(p, 1, -1));
  const run = await panelRun(p, 2, null);
  try {
    const start = run.read();
    assert.throws(() =>
      run.step(chairs.map((i) => ({ axis: i === 5 ? NaN : -1, jump: false, pull: true }))),
    );
    assert.deepEqual(run.read(), start);
    let f = run.read(),
      air = false;
    while (f.tick < 320) {
      f = run.step(
        f.riders.map((r, i) => {
          const close = Math.abs(r.x - lampX) < 0.4;
          if (close && !r.support) air = true;
          return { axis: -1, jump: i === 1 && r.x < 91 && r.x > 87, pull: i !== 1 || close };
        }),
      );
    }
    assert(air);
    assert.equal(f.state.lampOwner, null);
    assert.equal(f.owner, null);
  } finally {
    run.dispose();
  }
});

test("a guest can divert all six riders without sharing a second use or taking their credit", async () => {
  const o = await fen("S", 2);
  const pack = panelPack("EFc", "S");
  const r = await o.stageField(pack.catalogue, pack.build);
  for (const i of chairs) assert(o.confirmField(i, r));
  const run = await o.startPanel(3950);
  try {
    let frame = run.read();
    const landings = new Set<number>();
    while (!frame.closed) {
      frame = run.step(
        frame.riders.map((r, i) => ({
          ...hollowRoute(r, true),
          pull: i === 3 && Math.abs(r.x - lampX) < 0.4,
        })),
      );
      frame.riders.forEach((r, i) => {
        if (r.support?.id === 9) landings.add(i);
      });
    }
    assert.equal(landings.size, 6);
    assert.equal(frame.state.nearLoad, 1000);
    const result = run.result();
    assert(result?.next);
    assert.equal(result.next.lampOwner, 3);
    assert.equal(result.next.shadeOwner, null);
    assert.equal(result.next.sources.F, "C");
    assert.equal(result.field?.sample.value, 0);
    assert.deepEqual(result.points, [1, 0, 0, 0, 0, 0]);
  } finally {
    run.dispose();
  }
});
