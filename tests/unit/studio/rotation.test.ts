import assert from "node:assert/strict";
import test from "node:test";
import { resultTicks } from "../../../src/games/edition/maker/ledger.ts";
import { ferryRoute, pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { type FrameCommand, quickRotation } from "../../../src/games/edition/maker/rotation.ts";

const seats = [0, 1, 2, 3, 4, 5];
const sample = (seat: number, action?: FrameCommand["action"]) => ({
  seat,
  seq: 1,
  input: { axis: 0, jump: false },
  action,
});
const stamp = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };

test("G27a six makers, six simultaneous crossings, first ticks, every signed total and clean rematch", async () => {
  const game = quickRotation(await pinFerry());
  const scores = seats.map(() => 0);
  const step = (commands: FrameCommand[] = []) => game.step(game.cursor(), commands);
  try {
    const first = game.cursor();
    assert.equal(game.rematch(), false);
    for (const maker of seats) {
      const { phase, contest, tick } = game.cursor();
      assert.deepEqual([phase, contest, tick], ["make", maker, 0]);
      assert.equal(game.read().sheet.edits.length, 0);
      await assert.rejects(step([sample((maker + 1) % 6, stamp)]));
      assert.equal(game.cursor().tick, 0);
      await step([sample(maker, stamp)]);
      assert.equal(game.read().sheet.proof, maker === 0);
      await assert.rejects(game.step(first, []));
      for (let i = 0; i < 4; i++) await step();
      assert.equal((game.read().proof?.tick ?? 0) > 0, maker === 0);
      await step([sample(maker, "go")]);
      assert.equal(game.cursor().phase, "count");
      assert.equal(game.read().proof, undefined);
      for (let i = 0; i < 90; i++) await step();
      assert.equal(game.cursor().phase, "run");
      for (let i = 0; i < 2400 && game.cursor().phase === "run"; i++) {
        const round = game.read().run;
        assert(round);
        const commands = round.riders.map((r, seat) => ({
          seat,
          seq: i + 1,
          input: ferryRoute(r, !maker && seat === maker),
        }));
        await step(maker % 2 ? commands : commands.reverse());
      }
      assert.equal(game.cursor().phase, "result");
      const after = game.read().ledger;
      scores[maker] += maker === 0 ? 6 : 1;
      assert.deepEqual(after.totals, scores);
      const receipt = after.receipts[maker];
      assert.deepEqual(
        receipt.ticks,
        seats.map((i) => (!maker && i === maker ? 1027 : 1685)),
      );
      assert.deepEqual(
        receipt.points,
        seats.map((i) => (i === maker ? (maker === 0 ? 6 : 1) : 0)),
      );
      await assert.rejects(step([sample(maker, "go")]));
      for (let i = 0; i < resultTicks; i++) {
        assert.equal(game.cursor().phase, "result");
        await step();
      }
    }
    assert.equal(game.cursor().phase, "complete");
    assert.deepEqual(game.read().ledger.winners, [0]);
    assert(game.rematch());
    assert.equal(game.cursor().match, 2);
    assert.equal(game.read().ledger.receipts.length, 0);
    assert.deepEqual(game.read().ledger.totals, [0, 0, 0, 0, 0, 0]);
    await assert.rejects(game.step(first, [sample(0, "go")]));
    await step([sample(0, { ...stamp, x: 53 * 1024, y: 26.5 * 1024 })]);
    assert.equal(game.read().sheet.edits.length, 0);
  } finally {
    game.dispose();
  }
});
test("G27a timeout keeps the maker's last legal stamp, six misses do not skip the maker penalty", async () => {
  const game = quickRotation(await pinFerry());
  try {
    for (let i = 0; i < 2159; i++) await game.step(game.cursor(), []);
    await game.step(game.cursor(), [sample(0, stamp)]);
    assert.equal(game.read().run?.edits.length, 1);
    for (let i = 0; i < 2490; i++) await game.step(game.cursor(), []);
    assert.deepEqual(game.read().ledger.totals, [-5, 0, 0, 0, 0, 0]);
    assert.equal(game.read().ledger.remaining, 300);
  } finally {
    game.dispose();
  }
});

test("G30a a resumed rematch protects both platforms without changing the opening", async () => {
  const stage = await pinFerry();
  for (const match of [1, 2, 3]) {
    for (const [x, y] of [
      [43, 30.25],
      [53, 26.5],
      [49, 25.5],
    ]) {
      const game = quickRotation(stage, match);
      try {
        await game.step(game.cursor(), [sample(0, { ...stamp, x: x * 1024, y: y * 1024 })]);
        assert.equal(
          game.read().sheet.edits.length,
          match === 2 && x !== 49 ? 0 : 1,
          JSON.stringify({ match, x, y }),
        );
      } finally {
        game.dispose();
      }
    }
  }
});

test("G30a six racers hit the new recovery shelf and can finish by road", async () => {
  const game = quickRotation(await pinFerry(), 2);
  const step = (commands: FrameCommand[] = []) => game.step(game.cursor(), commands);
  try {
    await step([sample(0, { ...stamp, x: 52.5 * 1024 })]);
    assert.equal(game.read().sheet.edits.length, 1);
    await step([sample(0, "go")]);
    while (game.cursor().phase === "count") await step();
    const hit = new Set<number>();
    for (let t = 0; t < 2400 && game.cursor().phase === "run"; t++) {
      const state = game.read().run;
      assert(state);
      await step(
        state.riders
          .map((r, seat) => {
            if (r.hits.some((h) => h.id === 9)) hit.add(seat);
            return {
              seat,
              seq: t + 1,
              input: { ...ferryRoute(r, false), jump: r.y >= 24 && r.x >= 49.9 && r.x < 52.5 },
            };
          })
          .reverse(),
      );
    }
    assert.equal(hit.size, 6);
    assert.equal(game.cursor().phase, "result");
    assert(game.read().ledger.receipts[0].ticks.every((t) => t !== null));
  } finally {
    game.dispose();
  }
});

test("G30b the last-edge spring cannot skip the rematch road but earlier shared springs can", async () => {
  const stage = await pinFerry();
  for (const x of [52.5, 47, 49, 50.5]) {
    const game = quickRotation(stage, 2);
    const step = (commands: FrameCommand[] = []) => game.step(game.cursor(), commands);
    try {
      await step([sample(0, { ...stamp, x: x * 1024 })]);
      assert.equal(game.read().sheet.edits.length, 1);
      await step([sample(0, "go")]);
      while (game.cursor().phase === "count") await step();
      const boosted = new Set<number>();
      const road = new Set<number>();
      for (let t = 0; t < 2400 && game.cursor().phase === "run"; t++) {
        const state = game.read().run;
        assert(state);
        const commands = state.riders.map((r, seat) => {
          if (r.vy === 570 / 40) boosted.add(seat);
          if (r.support?.id === 2) road.add(seat);
          const start = Math.min(49.9, x - (3.2 - 0.3 * seat));
          return {
            seat,
            seq: t + 1,
            input: {
              ...ferryRoute(r, false),
              jump: seat !== 5 && r.y >= 24 && r.x >= start && r.x < start + 1.25,
            },
          };
        });
        await step(t % 2 ? commands : commands.reverse());
      }
      assert.equal(game.cursor().phase, "result");
      const ticks = game.read().ledger.receipts[0].ticks;
      assert.equal(ticks[5], 1685);
      assert(ticks.every((t) => t !== null));
      assert.deepEqual(road, new Set(x === 52.5 ? seats : seats.filter((i) => !boosted.has(i))));
      assert.equal(boosted.size, x === 52.5 ? 0 : 1);
    } finally {
      game.dispose();
    }
  }
});

test("G30c the fourth match opens the early route and blocks the previous takeoff", async () => {
  const base = await pinFerry();
  for (const [match, x, fast] of [
    [2, 44.5, false],
    [2, 47, true],
    [4, 44.5, true],
    [4, 47, false],
    [4, 49, true],
    [4, 52.5, false],
    [6, 47, true],
    [8, 44.5, true],
  ] as const) {
    const game = quickRotation(base, match);
    const step = (commands: FrameCommand[] = []) => game.step(game.cursor(), commands);
    try {
      await step([sample(0, { ...stamp, x: x * 1024 })]);
      assert.equal(game.read().sheet.edits.length, 1);
      await step([sample(0, "go")]);
      while (game.cursor().phase === "count") await step();
      const high = new Set<number>(),
        low = new Set<number>(),
        road = new Set<number>();
      for (let t = 0; t < 2400 && game.cursor().phase === "run"; t++) {
        const state = game.read().run;
        assert(state);
        const commands = state.riders.map((r, seat) => {
          if (r.hits.some((h) => h.id === 8)) high.add(seat);
          if (r.hits.some((h) => h.id === 9)) low.add(seat);
          if (r.support?.id === 2) road.add(seat);
          const start = Math.min(49.9, x - (x === 44.5 ? 2.9 : 2.6));
          return {
            seat,
            seq: t + 1,
            input: {
              ...ferryRoute(r, false),
              jump: seat !== 5 && r.y >= 24 && r.x >= start && r.x < start + 1.25,
            },
          };
        });
        await step(t % 2 ? commands.reverse() : commands);
      }
      assert.equal(game.cursor().phase, "result");
      const receipt = game.read().ledger.receipts[0];
      assert.equal(receipt.ticks[5], 1685);
      assert(receipt.ticks.every((t) => t !== null));
      assert.deepEqual(
        road,
        new Set(fast ? seats.slice(1) : seats),
        JSON.stringify({ match, x, ticks: receipt.ticks }),
      );
      if (match % 4 === 0 && x === 44.5) {
        assert.deepEqual(high, new Set([0]));
        assert.deepEqual(low, high);
      }
      if (fast) {
        assert((receipt.ticks[0] ?? Infinity) < 1200);
        assert.deepEqual(
          receipt.points,
          receipt.ticks.map(
            (t, i) => Number(i === 0) + receipt.ticks.filter((b) => b! > t!).length,
          ),
        );
      }
    } finally {
      game.dispose();
    }
  }
});

test("G30d beam order changes the route for six racers without sealing the road", async () => {
  const base = await pinFerry();
  for (const [match, spot, denied] of [
    [5, 49, 47],
    [7, 47, 49],
    [9, 50.5, 47],
  ] as const) {
    for (const x of [denied, spot, 52.5]) {
      const game = quickRotation(base, match);
      const step = (commands: FrameCommand[] = []) => game.step(game.cursor(), commands);
      try {
        await step([sample(0, { ...stamp, x: x * 1024 })]);
        assert.equal(game.read().sheet.edits.length, 1);
        await step([sample(0, "go")]);
        while (game.cursor().phase === "count") await step();
        const road = new Set<number>(),
          hits = new Set<number>();
        const launches = seats.map(() => 0);
        for (let t = 0; t < 2400 && game.cursor().phase === "run"; t++) {
          const state = game.read().run;
          assert(state);
          const commands = state.riders.map((r, seat) => {
            if (r.jumped) launches[seat]++;
            if (r.hits.some((h) => h.id === 9)) hits.add(seat);
            if (r.support?.id === 2) road.add(seat);
            const start = Math.min(49.9, x - 2.9);
            return {
              seat,
              seq: t + 1,
              input: {
                ...ferryRoute(r, false),
                jump: seat !== 5 && r.y >= 24 && r.x >= start && r.x < start + 1.25,
              },
            };
          });
          await step(t % 2 ? commands : commands.reverse());
        }
        assert.equal(game.cursor().phase, "result");
        const receipt = game.read().ledger.receipts[0];
        assert.equal(receipt.ticks[5], 1685);
        assert(receipt.ticks.every((t) => t !== null));
        assert.deepEqual(launches, [1, 1, 1, 1, 1, 0]);
        assert.deepEqual(
          road,
          new Set(x === spot ? seats.slice(1) : seats),
          JSON.stringify({ match, x, ticks: receipt.ticks }),
        );
        if (x === denied) assert.deepEqual(hits, new Set([0]));
        if (x === spot)
          assert.deepEqual(
            receipt.points,
            receipt.ticks.map(
              (t, i) => Number(i === 0) + receipt.ticks.filter((b) => b! > t!).length,
            ),
          );
      } finally {
        game.dispose();
      }
    }
  }
});

test("G30d the suggested spring sends the preview maker across the upper gap", async () => {
  const base = await pinFerry();
  for (const [match, spot] of [
    [5, 49],
    [7, 47],
    [9, 50.5],
  ]) {
    const game = quickRotation(base, match);
    try {
      assert.equal(game.suggestedX(), spot);
      await game.step(game.cursor(), [sample(0, { ...stamp, x: spot * 1024 })]);
      for (let t = 0; t < 700; t++) await game.step(game.cursor(), []);
      const riders = game.read().proof?.riders;
      assert(riders);
      assert(riders[0].x > 57, JSON.stringify({ match, riders }));
      assert(riders.slice(1).every((r) => r.x < 57));
    } finally {
      game.dispose();
    }
  }
});
