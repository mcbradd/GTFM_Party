import assert from "node:assert/strict";
import test from "node:test";
import { pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { quickOrders } from "../../../src/games/edition/maker/orders.ts";

const stage = await pinFerry();
const seats = [0, 1, 2, 3, 4, 5];
const start = 135.375;
const at = (tick: number) => start + (tick * 1000) / 60;
const neutral = { axis: 0, jump: false };
const stamp = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
test("G27b all humans queue the same final boundary, one maker, no late entry", async () => {
  const table = quickOrders(stage, 0, seats, start);
  try {
    const frame = table.frame();
    const print = { seat: 0, seq: 1, tick: 0, input: neutral, action: stamp };
    assert.equal(table.submit(frame, { ...print, seat: 1 }, at(1)), "maker");
    assert.equal(table.submit(frame, print, at(13)), "late");
    assert.equal(table.submit(frame, print, at(13) - 0.001), "pending");
    assert.equal(table.submit(frame, { ...print, seq: 2, tick: 1 }, at(13)), "busy");
    assert.equal(await table.advance(at(13) - 0.001), undefined);
    const outcome = await table.advance(at(13));
    assert.deepEqual(outcome?.replies, [{ seat: 0, seq: 1, reason: "accepted" }]);
    assert.equal(table.read().sheet.edits.length, 1);
    assert.equal(table.submit(frame, print, at(13)), "closed");
    assert.equal(
      table.submit(frame, { ...print, tick: 13, seq: 3, action: "go" }, at(13)),
      "pending",
    );
    for (let i = 1; i <= 13; i++) await table.advance(at(i + 13));
    assert.equal(table.read().phase, "count");
    assert.equal(table.submit(frame, print, at(27)), "closed");
    assert.equal(table.frame()?.startMs, at(26));
  } finally {
    table.dispose();
  }
});
test("G27b responsive CPU make and Run use normal commands. Cover drops stale held input", async () => {
  const table = quickOrders(stage, 1, [5], start);
  try {
    let held = false,
      changed = false,
      edits = 0;
    const trace = [];
    while (table.read().phase !== "result") {
      const { phase, tick } = table.read();
      const when = table.due();
      const frame = table.frame();
      assert(frame);
      if (phase === "run" && tick === 0) {
        assert.equal(
          table.submit(
            frame,
            { seat: 5, tick, seq: 1, input: { axis: -1, jump: true } },
            frame.startMs,
          ),
          "pending",
        );
        held = true;
        table.cover(5, true);
        assert.equal(
          table.submit(frame, { seat: 5, tick, seq: 2, input: neutral }, frame.startMs),
          "closed",
        );
      }
      const step = await table.advance(when);
      assert(step);
      if (phase === "run" && tick === 0) {
        assert((table.read().run?.riders[5].x ?? 0) >= 2);
        changed = true;
      }
      // A CPU has no private return channel. Observe the accepted body.
      if (phase === "make") edits = Math.max(edits, table.read().sheet.edits.length);
      assert(step.replies.every((r) => r.seat === 5));
      trace.push(step.at);
      assert(trace.length < 4651);
    }
    assert(held && changed && edits > 0);
    const result = table.read().ledger.receipts[0];
    assert(result.ticks.every((t) => t !== null));
    for (let i = 0; i < 300; i++) await table.advance(table.due());
    assert.equal(table.read().contest, 1);
    assert.equal(table.read().phase, "make");
    assert.equal(table.read().sheet.edits.length, 0);
    assert(!JSON.stringify(table.read()).includes("draft"));
  } finally {
    table.dispose();
  }
});

test("G29a six CPU racers counter the prepared launch and recover through the shared springs", async () => {
  const table = quickOrders(stage, 0, [], start);
  try {
    const paid: number[] = [];
    const boosts = new Set<number>();
    let turned = false;
    for (let n = 0; n < 4650 && table.cursor().phase !== "result"; n++) {
      const step = await table.advance(table.due());
      assert(step);
      assert.deepEqual(step.replies, []);
      if (step.at.phase !== "run") continue;
      for (const sample of step.commands) if (sample.action) paid.push(sample.seat);
      const run = table.read().run;
      if (!run) continue;
      const rider = run.riders[2];
      turned ||= rider.vx < 0 && rider.y >= 24;
      if (rider.vy > 14) for (const hit of rider.hits) if (hit.id >= 10) boosts.add(hit.id);
    }
    assert.deepEqual(paid, [3, 2]);
    assert(turned);
    assert.equal(boosts.size, 2);
    const result = table.read().ledger.receipts[0];
    assert(result.ticks.every((t) => t !== null));
    assert.equal(result.points[2], 5);
    assert.equal(result.points[0], 1);
  } finally {
    table.dispose();
  }
});
