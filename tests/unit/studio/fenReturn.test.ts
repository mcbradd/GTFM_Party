import assert from "node:assert/strict";
import test from "node:test";
import { raceScores } from "../../../src/core/raceScores.ts";
import { type Board, chairs, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { forkPack } from "../../../src/games/edition/atlas/forkPack.ts";
import { openOrders } from "../../../src/games/edition/atlas/orders.ts";
import { hollowRoute } from "../../../src/games/edition/atlas/panel.ts";
import { panelPack } from "../../../src/games/edition/atlas/panelPack.ts";
import { spillPack } from "../../../src/games/edition/atlas/spillPack.ts";
import { wheelPack } from "../../../src/games/edition/atlas/wheelPack.ts";
import { ferryRoute } from "../../../src/games/edition/maker/opening.ts";
import { scope } from "./millOrders.ts";

const trips = [
  ["EMl"],
  ["EFb", "EFc"],
  ["ETw", "ETw", "EMl"],
  ["ESl", "ESd", "EYa", "EFc"],
  ["EYw", "EYd", "ECd", "ECs", "EMl"],
  ["EBb", "EBb", "EBb", "EBb", "EBl", "EFc"],
];

for (const [seed, expected] of [
  [21, "ABC"],
  [1, "ACB"],
] as const) {
  test(`Six makers return to the Fen in order ${expected} on board ${seed}`, async () => {
    let b: Board = openingBoard(18, 0, seed);
    let fen = "";
    for (const turn of chairs) {
      const o = await openOrders(b, { ...scope, revision: turn + 1 });
      for (const i of [...chairs].reverse()) {
        const endpoint = trips[i][turn] ?? b.positions[i];
        const q = o.desk
          .choices(i)
          .filter((q) => q.endpoint === endpoint)
          .sort((a, b) => a.cost - b.cost)[0];
        assert(q, `turn ${turn + 1} seat ${i + 1} to ${endpoint}`);
        const plan = o.prepare(i, q.path);
        assert(plan);
        assert.equal(o.lock(i, { id: 1, tick: 0, plan }, 500).reason, "sealed");
      }
      const a = o.reveal(500);
      assert(a);
      const family = a.played,
        site = a.orders[turn].quote.endpoint;
      assert.equal(a.maker, turn);
      const inFen = turn % 2 === 1;
      if (inFen) fen += family;
      assert.equal(a.landing.plate, inFen ? "F5" : "M1");
      const start = inFen
        ? { A: o.startPanel, B: o.startPad, C: o.startBloom }[family]
        : { A: o.startWheel, B: o.startFork, C: o.startSpill }[family];
      assert(start, `missing ${a.landing.plate}${family} after ${turn} crossings`);
      const make = inFen
        ? family === "A"
          ? panelPack
          : (await import("../../../src/games/edition/atlas/fenPack.ts"))[
              family === "B" ? "padPack" : "bloomPack"
            ]
        : { A: wheelPack, B: forkPack, C: spillPack }[family];
      const pack = make(site, a.supply.winner);
      const receipt = await o.stageField(pack.catalogue, pack.build);
      for (const i of chairs) assert(o.confirmField(i, receipt));
      const run = await start(3950);
      try {
        let f = run.read();
        assert.deepEqual(
          f.ticks,
          chairs.map(() => null),
        );
        const road = inFen ? hollowRoute : ferryRoute;
        while (!f.closed) f = run.step(f.riders.map((r) => road(r, false)));
        const result = run.result();
        assert(result?.next && result.field);
        assert(f.ticks.every((t) => t !== null && t >= 1319 && t < 1800));
        assert.equal(result.field.sample.step, f.tick - 1);
        assert.equal(result.next.sources[a.landing.district], result.field.base);
        assert.deepEqual(result.points, raceScores(turn, f.ticks));
        assert.deepEqual(
          result.scores,
          b.scores.map((v, i) => v + result.points[i]),
        );
        b = result.next;
      } finally {
        run.dispose();
      }
    }
    assert.equal(fen, expected);
    assert.deepEqual(b.scores, [1, 1, 1, 1, 1, 1]);
    const next = await openOrders(b, { ...scope, revision: 7 });
    assert.equal(next.desk.maker, 0);
    assert(next.desk.choices(0).some((q) => !!next.prepare(0, q.path)));
  });
}
