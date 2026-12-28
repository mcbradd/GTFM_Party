import assert from "node:assert/strict";
import test from "node:test";
import { cpuRunner } from "../../../src/games/edition/maker/cpu.ts";
import { ferryRoute, pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { cpuStyle, quickOrders } from "../../../src/games/edition/maker/orders.ts";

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

test("G29a a driver change cancels the retreat and a missing takeoff cannot spend a second stamp", async () => {
  for (const handover of [true, false]) {
    const table = quickOrders(stage, 0, [2], start);
    try {
      table.cover(2, true);
      let retreat = false;
      for (let n = 0; n < 3000 && table.cursor().phase !== "result"; n++) {
        const state = table.read();
        if (
          state.phase === "run" &&
          state.run &&
          state.run.riders[2].vx < 0 &&
          state.run.riders[2].y >= 24
        ) {
          retreat = true;
          if (handover) {
            assert(table.cover(2, false));
            const next = await table.advance(table.due());
            assert(next);
            assert.equal(next.commands.find((c) => c.seat === 2)?.input.axis, 0);
            assert(table.cover(2, true));
            const resumed = await table.advance(table.due());
            assert(resumed);
            assert.equal(resumed.commands.find((c) => c.seat === 2)?.input.axis, 1);
            break;
          }
          const driver = cpuRunner();
          const snapshot = state.run;
          const steer = (x: number) => {
            const rider = { ...snapshot.riders[2], x, vx: 5 };
            return driver(2, { ...snapshot, riders: snapshot.riders.with(2, rider) }, 2, 0);
          };
          assert.equal(steer(46.7).input.axis, -1);
          assert(steer(43).action);
          for (const x of [43, 44, 46.7, 43]) {
            const move = steer(x);
            assert.equal(move.action, undefined);
            assert.equal(move.input.axis, 1);
            assert.equal(move.input.jump, false);
          }
          break;
        }
        await table.advance(table.due());
      }
      assert(retreat);
    } finally {
      table.dispose();
    }
  }
});

test("G29b six CPU makers show six distinct plans, including immediate Go, with different winning routes", async () => {
  const table = quickOrders(stage, 0, [], start);
  const plans = seats.map(() => [] as string[]);
  const winners = new Set<string>();
  const paths = seats.map(() =>
    seats.map(() => ({ road: false, back: false, pads: new Set<number>() })),
  );
  try {
    for (let i = 0; i < 28000 && table.cursor().phase !== "complete"; i++) {
      const step = await table.advance(table.due());
      assert(step);
      if (step.at.phase === "run") {
        table.read().run?.riders.forEach((r, seat) => {
          const path = paths[step.at.contest][seat];
          path.road ||= r.support?.id === 2;
          path.back ||= r.vx < 0 && r.y >= 24;
          if (r.vy > 14) for (const hit of r.hits) if (hit.id >= 10) path.pads.add(hit.id);
        });
      }
      if (step.at.phase !== "make") continue;
      const command = step.commands.find((c) => c.seat === step.at.contest);
      const a = command?.action;
      if (a) plans[step.at.contest].push(typeof a === "string" ? a : JSON.stringify(a));
    }
    assert.equal(table.cursor().phase, "complete");
    const records = table.read().ledger.receipts;
    assert.equal(records.length, 6);
    for (const r of records) {
      assert(r.ticks.every((t) => t !== null));
      const first = Math.min(...r.ticks.map((t) => t ?? Infinity));
      r.ticks.forEach((tick, seat) => {
        if (tick !== first) return;
        const { road, back, pads } = paths[r.maker][seat];
        if (road && !pads.size) winners.add("road");
        if (!road && !back && pads.size) winners.add("launch");
        if (!road && back && pads.size >= 2) winners.add("recovery");
      });
    }
    assert.equal(new Set(plans.map((p) => p.join("|"))).size, 6);
    assert.equal(plans.filter((p) => p.join() === "go").length, 1);
    assert.deepEqual(winners, new Set(["road", "launch", "recovery"]));
  } finally {
    table.dispose();
  }
});

test("G29b every seat, turn and maker gets all policies and rematches shift assignments", () => {
  for (const seed of seats) {
    const rows = seats.map((turn) => seats.map((seat) => cpuStyle(seed, 1, turn, seat)));
    for (const n of seats) {
      assert.deepEqual(rows[n].toSorted(), seats);
      assert.deepEqual(rows.map((row) => row[n]).sort(), seats);
      for (const seat of seats) assert.notEqual(cpuStyle(seed, 2, n, seat), rows[n][seat]);
    }
    assert.deepEqual(rows.map((row, i) => row[i]).sort(), seats);
  }
});

test("G29i a winning offshore print teaches rivals across maker turns", async () => {
  const seat = 5;
  const table = quickOrders(stage, 2, [seat], start);
  try {
    for (let seq = 1; seq <= 32000 && table.cursor().phase !== "complete"; seq++) {
      const { phase, tick, contest } = table.cursor();
      if (phase === "run" || (phase === "make" && contest === seat && tick === 0)) {
        const frame = table.frame();
        assert(frame);
        const run = table.read().run;
        let input = neutral;
        if (phase === "run" && run && !run.remaining) {
          const r = run.riders[seat];
          input = { ...ferryRoute(r, false), jump: r.y >= 24 && r.x >= 49.9 && r.x < 52.5 };
        }
        const action =
          phase === "make"
            ? "go"
            : run?.tick === 538
              ? { ...stamp, phrase: " TrAmPoLiNe ", x: 52.5 * 1024 }
              : undefined;
        assert.equal(
          table.submit(
            frame,
            { seat, seq, tick, input, action },
            frame.startMs + (tick * 1000) / 60,
          ),
          "pending",
        );
      }
      assert(await table.advance(table.due()));
    }
    assert.equal(table.cursor().phase, "complete");
    const { receipts } = table.read().ledger;
    assert.equal(receipts.length, 6);
    assert.equal(receipts[1].ticks[seat], Math.min(...receipts[1].ticks.map((t) => t ?? Infinity)));
    assert.equal(receipts[2].points[seat], 0);
    const scores = seats.map((i) => receipts.reduce((sum, r) => sum + r.points[i], 0));
    assert(scores[seat] < Math.max(...scores));
  } finally {
    table.dispose();
  }
});

test("G29j rivals share a two-spring Run route without taking the buyer's stamps", async () => {
  for (const [seat, target] of [
    [3, 45.5],
    [3, 44.75],
    [3, 46.25],
    [2, 44.5],
    [2, 45.5],
  ]) {
    const table = quickOrders(stage, 0, [seat], start);
    let coast = false;
    let released = false;
    const contacts = seats.map(() => new Set<number>());
    try {
      for (let seq = 1; seq <= 4800 && table.cursor().phase !== "result"; seq++) {
        const { phase, tick } = table.cursor();
        if (phase === "run") {
          const frame = table.frame();
          const run = table.read().run;
          assert(frame && run);
          const r = run.riders[seat];
          for (const i of seats) {
            const rider = run.riders[i];
            if (rider.vy > 14) for (const h of rider.hits) if (h.id >= 10) contacts[i].add(h.id);
          }
          if (r.x >= 47.5 && r.y > 27) coast = true;
          if (coast && r.vy < 0 && r.y <= 29.05) released = true;
          const input = run.remaining
            ? neutral
            : {
                ...ferryRoute(r, false),
                jump: r.y >= 24 && r.vx > 0 && r.x >= target - 2.7 && r.x < target - 1.05,
              };
          if (coast && !released) input.axis = 0;
          const action =
            run.tick === 448
              ? { ...stamp, x: target * 1024 }
              : run.tick === 493
                ? { ...stamp, x: 48 * 1024, y: 26.5 * 1024 }
                : undefined;
          assert.equal(
            table.submit(
              frame,
              { seat, seq, tick, input, action },
              frame.startMs + (tick * 1000) / 60,
            ),
            "pending",
          );
        }
        assert(await table.advance(table.due()));
      }
      const run = table.read().run;
      assert(run);
      assert(run.receipt);
      assert(run.receipt.ticks.every((t) => t !== null));
      if (seat === 2 && target === 45.5) {
        assert.equal(run.seats[3].spent, 1);
        assert.equal(contacts[seat].size, 0);
        assert(run.receipt.ticks.some((t) => t !== null && t < (run.receipt?.ticks[seat] ?? 0)));
        continue;
      }
      assert.equal(run.seats[seat].spent, 2);
      assert.equal(contacts[seat].size, 2);
      // The short coast takes the same two springs. The long jumper can
      // reach the maker's original spring instead of the second purchase.
      const rival = seats.find((i) => cpuStyle(0, 1, 0, i) === 4);
      assert(rival !== undefined);
      assert.equal(run.seats[rival].spent, 0);
      assert.deepEqual(contacts[rival], contacts[seat]);
      const t = run.ticks[seat];
      const other = run.ticks[rival];
      assert(
        t !== null && other !== null && other <= t,
        JSON.stringify({ target, seat, t, other }),
      );
    } finally {
      table.dispose();
    }
  }
});

test("G29j taking over near a prepared spring does not spend a counter stamp", async () => {
  const table = quickOrders(stage, 0, [0, 3], start);
  try {
    for (let seq = 1; seq < 1000; seq++) {
      const { phase, tick } = table.cursor();
      const frame = table.frame();
      assert(frame);
      if (phase === "make" && (tick === 0 || tick === 60)) {
        const action = tick === 0 ? { ...stamp, x: 45.5 * 1024 } : "go";
        assert.equal(
          table.submit(
            frame,
            { seat: 0, seq, tick, input: neutral, action },
            frame.startMs + (tick * 1000) / 60,
          ),
          "pending",
        );
      }
      if (phase === "run") {
        const run = table.read().run;
        assert(run);
        if (run.riders[3].x >= 42) {
          assert.equal(run.edits.length, 1);
          assert(table.cover(3, true));
          const step = await table.advance(table.due());
          assert(step);
          assert.equal(step.commands.find((c) => c.seat === 3)?.action, undefined);
          assert.equal(table.read().run?.seats[3].spent, 0);
          return;
        }
        assert.equal(
          table.submit(
            frame,
            { seat: 3, seq, tick, input: { axis: 1, jump: false } },
            frame.startMs + (tick * 1000) / 60,
          ),
          "pending",
        );
      }
      assert(await table.advance(table.due()));
    }
    assert.fail("takeover position was not reached");
  } finally {
    table.dispose();
  }
});

test("G29k a winning early takeoff can be contested before a repeat", async () => {
  const table = quickOrders(stage, 0, [0], start);
  let coast = 0;
  const contested = new Set<number>();
  try {
    for (let seq = 1; seq <= 32000 && table.cursor().phase !== "complete"; seq++) {
      const { phase, tick, contest } = table.cursor();
      if (phase === "run" || (phase === "make" && contest === 0 && tick === 0)) {
        const frame = table.frame();
        assert(frame);
        const run = table.read().run;
        if (!tick) coast = 0;
        let input = neutral;
        if (phase === "run" && run && !run.remaining) {
          const r = run.riders[0];
          if (!coast && r.x >= 47 && r.y > 27) coast = 1;
          if (coast === 1 && r.vy < 0 && r.y <= 30.25) coast = 2;
          input = {
            ...ferryRoute(r, false),
            jump: r.y >= 24 && r.vx > 0 && r.x >= 41.8 && r.x < 43.45,
          };
          if (coast === 1) input.axis = 0;
        }
        const action =
          phase === "make"
            ? "go"
            : run?.tick === 448
              ? { ...stamp, x: 44.5 * 1024 }
              : run?.tick === 493
                ? { ...stamp, x: 48 * 1024, y: 26.5 * 1024 }
                : undefined;
        assert.equal(
          table.submit(
            frame,
            { seat: 0, seq, tick, input, action },
            frame.startMs + (tick * 1000) / 60,
          ),
          "pending",
        );
      }
      const step = await table.advance(table.due());
      assert(step);
      if (phase === "run" && tick < 448)
        for (const c of step.commands) {
          const a = c.action;
          if (c.seat !== 0 && typeof a === "object" && "x" in a && a.x === 44.5 * 1024)
            contested.add(contest);
        }
    }
    const { receipts } = table.read().ledger;
    assert.equal(receipts.length, 6);
    assert.equal(receipts[0].points[0], 6);
    assert(!contested.has(0));
    assert(contested.size > 0);
    const totals = seats.map((i) => receipts.reduce((sum, r) => sum + r.points[i], 0));
    assert(totals[0] < Math.max(...totals), JSON.stringify(totals));
    assert(table.rematch(start + 1_000_000));
    const frame = table.frame();
    assert(frame);
    assert.equal(
      table.submit(
        frame,
        { seat: 0, seq: 1, tick: 0, input: neutral, action: "go" },
        frame.startMs,
      ),
      "pending",
    );
    for (let n = 0; n < 1000; n++) {
      const cursor = table.cursor();
      if (cursor.phase === "run" && cursor.tick === 448) break;
      const step = await table.advance(table.due());
      assert(step);
      for (const c of step.commands) {
        const a = c.action;
        if (typeof a === "object" && "x" in a) assert.notEqual(a.x, 44.5 * 1024);
      }
    }
    assert.equal(table.cursor().phase, "run");
    assert.equal(table.cursor().tick, 448);
  } finally {
    table.dispose();
  }
});
