import assert from "node:assert/strict";
import { test } from "node:test";
import { raceScores } from "../../../src/core/raceScores.ts";
import { type Board, chairs, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { forkPack } from "../../../src/games/edition/atlas/forkPack.ts";
import { openOrders } from "../../../src/games/edition/atlas/orders.ts";
import { spillPack } from "../../../src/games/edition/atlas/spillPack.ts";
import { wheelPack } from "../../../src/games/edition/atlas/wheelPack.ts";
import { ferryRoute } from "../../../src/games/edition/maker/opening.ts";
import { scope } from "./millOrders.ts";

test("Pin Ferry to Moth Hollow and back uses three six-seat finishes without a forecast", async () => {
  let board: Board = openingBoard(18);
  for (const [turn, target] of ["EMl", "EFc", "EMl"].entries()) {
    const orders = await openOrders(board, { ...scope, revision: turn + 1 });
    for (const seat of [...chairs].reverse()) {
      const quote = orders.desk
        .choices(seat)
        .find((q) => q.endpoint === (seat === turn ? target : board.positions[seat]));
      assert(quote);
      const plan = orders.prepare(seat, quote.path);
      assert(plan);
      assert.equal(orders.lock(seat, { id: 1, tick: 0, plan }, 500).reason, "sealed");
    }
    const arrival = orders.reveal(500);
    assert(arrival);
    const fen = turn === 1;
    assert.equal(arrival.landing.plate, fen ? "F5" : "M1");
    assert.equal(arrival.maker, turn);
    if (fen)
      assert.equal(
        typeof orders.startPanel,
        "function",
        "Moth Hollow must admit a playable crossing",
      );
    const { panelPack } = fen
      ? await import("../../../src/games/edition/atlas/panelPack.ts")
      : { panelPack: undefined };
    const make = panelPack ?? { A: wheelPack, B: forkPack, C: spillPack }[arrival.played];
    const pack = make(target, arrival.supply.winner);
    const receipt = await orders.stageField(pack.catalogue, pack.build);
    const launch = fen
      ? orders.startPanel
      : { A: orders.startWheel, B: orders.startFork, C: orders.startSpill }[arrival.played];
    for (const seat of chairs.slice(0, 5)) assert(orders.confirmField(seat, receipt));
    await assert.rejects(launch(3950));
    assert(orders.confirmField(5, receipt));
    if (fen) await assert.rejects(orders.startWheel(3950));
    const run = await launch(3950);
    try {
      const route = fen
        ? (await import("../../../src/games/edition/atlas/panel.ts")).hollowRoute
        : ferryRoute;
      let frame = run.read();
      while (!frame.closed) frame = run.step(frame.riders.map((r) => route(r, false)));
      const result = run.result();
      assert(result?.next && result.field);
      assert(frame.ticks.every((t) => t !== null && t >= 1319 && t < 1800));
      assert.deepEqual(result.points, raceScores(turn, frame.ticks));
      assert.deepEqual(
        result.scores,
        result.points.map((v, i) => board.scores[i] + v),
      );
      assert.deepEqual(result.field.receipt, receipt);
      assert.equal(result.field.sample.step, frame.tick - 1);
      assert.equal(result.next.sources[fen ? "F" : "M"], result.field.base);
      assert.equal(result.next.contest, turn + 2);
      board = result.next;
    } finally {
      run.dispose();
    }
  }
  assert.deepEqual(board.visited, ["M1", "F5"]);
  assert.equal(board.atlasDraws, 3);
});
