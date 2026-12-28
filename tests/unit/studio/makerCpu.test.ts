import assert from "node:assert/strict";
import test from "node:test";
import { cpuMake, cpuRun, cpuRunner } from "../../../src/games/edition/maker/cpu.ts";
import { makeTurn } from "../../../src/games/edition/maker/edit.ts";
import {
  ferry,
  ferryForMatch,
  ferryPrint,
  ferryRoute,
  pinFerry,
} from "../../../src/games/edition/maker/opening.ts";
import { cpuStyle } from "../../../src/games/edition/maker/orders.ts";
import { ferryProof } from "../../../src/games/edition/maker/proof.ts";
import { ferryRun } from "../../../src/games/edition/maker/run.ts";
import type { Box } from "../../../src/games/edition/matter/solver.ts";
import { startTravel } from "../../../src/games/edition/matter/travel.ts";

const stage = await pinFerry();
const seats = [0, 1, 2, 3, 4, 5];
const time = (tick: number) => (tick * 1000) / 60;
const neutral = { axis: 0, jump: false };
const spring = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
const draft = (secret: string) => ({
  draft: secret,
  privateAim: { x: 99 },
  lockedOrders: [secret],
});

async function make(maker: number, seed: number) {
  const turn = makeTurn(maker, 0, ferryPrint(stage), { proof: true });
  let proof: Awaited<ReturnType<typeof ferryProof>> | undefined;
  const events: string[] = [];
  let lastChange = 0;
  try {
    for (let tick = 0; tick < 1081; tick++) {
      const event = turn.advance(time(tick));
      const sheet = turn.read();
      if (event) {
        events.push(event);
        if (event === "go") {
          assert(tick >= 720 && tick <= 1080);
          return { sheet, events };
        }
        assert(["accepted", "aim", "undone", "proof"].includes(event), event);
        lastChange = tick;
        proof?.dispose();
        proof = sheet.proof ? await ferryProof(sheet) : undefined;
      }
      const shown = proof?.step();
      const style = (maker + seed) % 6;
      const command = cpuMake(maker, tick, sheet, shown, style);
      if (tick % 12 === 0 || command) {
        const secret = { ...sheet, ...draft("unsubmitted") };
        assert.deepEqual(cpuMake(maker, tick, secret, shown, style), command);
        assert.equal(cpuMake((maker + 1) % 6, tick, sheet, shown, style), undefined);
      }
      if (command === "undo") {
        assert(shown && shown.tick > 500 && shown.riders[maker].x < 57);
        assert.equal(
          cpuMake(maker, tick, sheet, { ...shown, revision: shown.revision - 1 }, style),
          undefined,
        );
        const successful = {
          ...shown,
          riders: shown.riders.with(maker, { ...shown.riders[maker], x: 60 }),
        };
        assert.notEqual(cpuMake(maker, tick, sheet, successful, style), "undo");
      }
      if (command) assert.equal(turn.request(maker, tick, time(tick), command), "pending");
    }
    assert.fail(`Maker never committed after ${lastChange}`);
  } finally {
    proof?.dispose();
  }
}

test("G26 maker keeps one working launch, rejects stale proof and honors the original clock", async () => {
  const first = await make(0, 0);
  const second = await make(0, 1);
  assert.deepEqual(first.events, ["accepted", "go"]);
  assert.deepEqual(second.events, ["accepted", "go"]);
  assert.deepEqual(
    first.sheet.edits.map((e) => e.stamp),
    [spring],
  );
  assert.equal(second.sheet.edits.length, 1);
  const draftSheet = { ...second.sheet, revision: 1, closed: false, pending: false, proof: true };
  const failed = { revision: 1, tick: 650, riders: seats.map(() => ({ x: 45, y: 16 })) };
  assert.equal(cpuMake(0, 768, draftSheet, failed), "undo");
  assert.equal(cpuMake(0, 768, draftSheet, { ...failed, revision: 0 }), undefined);
  const reassigned = await make(5, 1);
  assert.deepEqual(reassigned.events, first.events);
  assert.deepEqual(reassigned.sheet.edits, first.sheet.edits);
});

test("G26 six racers choose ordinary travel and opportunistic stamps with rotating styles and no hidden draft", async () => {
  const results = [];
  for (const seed of [0, 1]) {
    const run = await ferryRun(
      stage,
      { maker: 4, edits: [], revision: 0, closed: true, pending: false },
      0,
    );
    try {
      let paid = 0;
      const peak = seats.map(() => 0);
      for (let tick = -90; tick < 2400; tick++) {
        const state = run.read();
        if (state.closed) {
          assert.equal(paid, 1);
          assert(state.finished.every(Boolean));
          assert(peak.some((y) => y > 28) && peak.some((y) => y < 26));
          assert.equal(
            state.seats.reduce((a, s) => a + s.spent, 0),
            1,
          );
          results.push(peak);
          break;
        }
        const commands = seats.map((seat) => cpuRun(seat, state, (seat + seed) % 6));
        for (const seat of seats.toReversed()) {
          const { action, input } = commands[seat];
          if (tick < 0 || state.finished[seat]) assert.deepEqual(input, neutral);
          if (tick % 60 === 0 || action) {
            const privateState = {
              ...state,
              ...draft("alternate"),
              seats: state.seats.map((s, i) => (i === seat ? s : { ...s, pending: !s.pending })),
            };
            assert.deepEqual(cpuRun(seat, privateState, (seat + seed) % 6), commands[seat]);
          }
          if (action) {
            assert.equal(action && "phrase" in action && action.phrase, "spring");
            assert.equal(run.request(seat, tick + 1, action), "pending");
          }
          peak[seat] = Math.max(peak[seat], state.riders[seat].y);
        }
        paid += (await run.step(commands.map((c) => c.input))).accepted.length;
      }
    } finally {
      run.dispose();
    }
  }
  assert.equal(results.length, 2);
  assert.deepEqual(results[1], [...results[0].slice(1), results[0][0]]);
});

test("G26 CPU cover uses inherited allowance, recalculates launch from the actual pad and reroutes on loss", async () => {
  const run = await ferryRun(
    stage,
    { maker: 4, edits: [], revision: 0, closed: true, pending: false },
    0,
  );
  try {
    const state = { ...run.read(), remaining: 0 };
    const body = ferryPrint(stage)(spring, []);
    if (typeof body === "string") throw Error(body);
    let jumpers = 0,
      printers = 0;
    for (const seat of seats) {
      for (let i = 0; i < 65; i++) {
        state.tick = 480 + i;
        const rider = {
          ...startTravel({ ...ferry.from, x: 44 + i * 0.09 }),
          vx: 5.4,
          pace: 5.4,
          displacement: { x: 0.09, y: 0 },
          support: { id: 1, local: { x: 0, y: 0 }, normal: { x: 0, y: 1 } },
        };
        state.riders[seat] = rider;
        const normal = cpuRun(seat, state);
        if (normal.action) {
          printers++;
          for (const change of [
            { spent: 3, remaining: 0 },
            { pending: true },
            { ready: state.tick + 1 },
          ]) {
            const covered = {
              ...state,
              seats: state.seats.with(seat, { ...state.seats[seat], ...change }),
            };
            assert.equal(cpuRun(seat, covered).action, undefined);
          }
        }
        const withSpring = cpuRun(seat, { ...state, edits: [{ stamp: spring, body }] });
        assert.equal(withSpring.action, undefined);
        if (withSpring.input.jump) {
          jumpers++;
          assert.equal(normal.input.jump, false);
          const moved: Box = { ...body, x: body.x - 1.5 };
          assert.equal(
            cpuRun(seat, { ...state, edits: [{ stamp: spring, body: moved }] }).input.jump,
            false,
          );
        }
      }
    }
    assert(printers > 0 && jumpers > 0);
  } finally {
    run.dispose();
  }
});

test("G26 late maker cover fills an empty opening without restarting the clock or replacing human edits", () => {
  const turn = makeTurn(4, 0, ferryPrint(stage), { proof: true });
  const action = cpuMake(4, 480, turn.read(), undefined, 1);
  assert.deepEqual(action, spring);
  assert(action);
  assert.equal(turn.request(4, 480, time(480), action), "pending");
  assert.equal(cpuMake(4, 492, turn.read(), undefined, 1), undefined);
  assert.equal(turn.advance(time(493)), "accepted");
  assert.equal(cpuMake(4, 504, turn.read(), undefined, 1), undefined);
  assert.equal(cpuMake(4, 2160, turn.read(), undefined, 1), undefined);
  assert.equal(cpuMake(4, 2159, turn.read(), undefined, 1), "go");
  assert.equal(turn.request(4, 2159, time(2159), "go"), "pending");
  assert.equal(turn.advance(time(2172)), "go");
  assert.deepEqual(
    turn.read().edits.map((e) => e.stamp),
    [spring],
  );
  assert.equal(cpuMake(4, 2159, turn.read(), undefined, 1), undefined);
});

test("G29a a road rival cannot overwrite a prepared launch and a late print can still win", async () => {
  const body = ferryPrint(stage)(spring, []);
  if (typeof body === "string") throw Error(body);
  for (const maker of seats) {
    const rival = (maker + 1) % 6;
    for (const late of [false, true]) {
      const edits = late ? [] : [{ stamp: spring, body }];
      const run = await ferryRun(
        stage,
        { maker, edits, revision: edits.length, closed: true, pending: false },
        maker,
      );
      try {
        const paid: number[] = [];
        let boosted = false;
        for (let frame = 0; frame < 2200; frame++) {
          const state = run.read();
          if (state.closed) break;
          const response = cpuRun(rival, state, 3, maker);
          const inputs = state.riders.map((r, i) =>
            state.remaining ? neutral : i === rival ? response.input : ferryRoute(r, i === maker),
          );
          if (response.action) {
            assert.equal(late, false);
            assert.equal(cpuRun(rival, state, 3, rival).action, undefined);
            assert.equal(
              cpuRun(
                rival,
                {
                  ...state,
                  riders: state.riders.map((r, i) => (i === rival ? r : { ...r, x: 2 })),
                },
                3,
                maker,
              ).action,
              undefined,
            );
            for (const change of [{ remaining: 0 }, { pending: true }, { ready: state.tick + 1 }]) {
              const seats = state.seats.with(rival, { ...state.seats[rival], ...change });
              assert.equal(cpuRun(rival, { ...state, seats }, 3, maker).action, undefined);
            }
          }
          for (const seat of maker % 2 ? seats.toReversed() : seats) {
            const action =
              seat === rival
                ? response.action
                : seat === maker && late && state.tick === 485
                  ? spring
                  : undefined;
            if (action) assert.equal(run.request(seat, frame + 1, action), "pending");
          }
          boosted ||= state.riders[maker].vy > 14;
          const result = await run.step(inputs);
          for (const a of result.refused) assert.equal(a.reason, "Spring already placed");
          paid.push(...result.accepted.map((r) => r.seat));
        }
        const end = run.read();
        assert.deepEqual(paid, late ? [maker] : []);
        assert(end.finished.every(Boolean));
        assert(boosted);
        assert.equal(end.receipt?.points[maker], 6);
        assert.equal(
          end.seats.reduce((total, s) => total + s.spent, 0),
          Number(late),
        );
      } finally {
        run.dispose();
      }
    }
  }
});

test("G29c a rival can beat the same maker jump across all six rotations", async () => {
  for (const maker of seats) {
    const run = await ferryRun(
      stage,
      { maker, edits: [], revision: 0, closed: true, pending: false },
      maker,
    );
    const drivers = seats.map(cpuRunner);
    const styles = seats.map((i) => cpuStyle(0, 1, maker, i));
    const paid: number[] = [];
    try {
      for (let frame = 0; frame < 2200; frame++) {
        const state = run.read();
        if (state.closed) break;
        const moves = seats.map((i) =>
          i === maker
            ? {
                input: state.remaining ? neutral : ferryRoute(state.riders[i], true),
                action: undefined,
              }
            : drivers[i](i, state, styles[i], maker),
        );
        for (const i of maker % 2 ? seats.toReversed() : seats) {
          const action = moves[i].action;
          if (action) assert.equal(run.request(i, frame + 1, action), "pending");
        }
        const result = await run.step(moves.map((m) => m.input));
        for (const a of result.refused) assert.equal(a.reason, "Spring already placed");
        paid.push(...result.accepted.map((a) => styles[a.seat]));
      }
      const end = run.read();
      assert(end.finished.every(Boolean));
      assert.equal(end.seats[maker].spent, 0);
      const receipt = end.receipt;
      assert(receipt);
      const first = Math.min(...receipt.ticks.map((t) => t ?? Infinity));
      assert.notEqual(receipt.ticks[maker], first);
      assert.equal(receipt.ticks.filter((t) => t === first).length, 1);
      assert.equal(paid.length, 1);
      assert.equal(
        end.seats.reduce((sum, p) => sum + p.spent, 0),
        1,
      );
    } finally {
      run.dispose();
    }
  }
});

test("G29c a second look requires witnessed placement, a rival and a free stamp", async () => {
  const run = await ferryRun(
    stage,
    { maker: 0, edits: [], revision: 0, closed: true, pending: false },
    0,
  );
  try {
    const body = ferryPrint(stage)(spring, []);
    if (typeof body === "string") throw Error(body);
    const state = { ...run.read(), remaining: 0 };
    const approach = (x: number) =>
      state.riders.map((r) => ({
        ...r,
        x,
        vx: 5,
        displacement: { x: 0.09, y: 0 },
        support: { id: 1, local: { x: 0, y: 0 }, normal: { x: 0, y: 1 } },
      }));
    const before = { ...state, riders: approach(44.62) };
    const after = {
      ...state,
      tick: state.tick + 6,
      riders: approach(45.14),
      edits: [{ stamp: spring, body }],
    };
    const check = (seen: typeof before, now: typeof after, maker = 0) => {
      const drive = cpuRunner();
      assert.equal(drive(5, seen, 5, maker).action, undefined);
      const move = drive(5, now, 5, maker);
      assert.equal(drive(5, seen, 5, maker).action, undefined);
      assert.equal(drive(5, now, 5, maker).action, undefined);
      return move.action;
    };
    assert.deepEqual(check(before, after), { ...spring, x: 48 * 1024, y: 26.5 * 1024 });
    assert.equal(check({ ...before, edits: after.edits }, after), undefined);
    assert.equal(check(before, after, 5), undefined);
    assert.equal(check(before, { ...after, finished: seats.map((i) => i !== 5) }), undefined);
    assert.equal(cpuRunner()(5, after, 5, 0).action, undefined);
    for (const change of [{ pending: true }, { remaining: 0 }, { ready: after.tick + 1 }]) {
      assert.equal(
        check(before, { ...after, seats: after.seats.with(5, { ...after.seats[5], ...change }) }),
        undefined,
      );
    }
  } finally {
    run.dispose();
  }
});

test("G29d jumping early cannot force all six onto the road by vetoing the first prints", async () => {
  for (const mark of [44, 44.5]) {
    for (const maker of seats) {
      const run = await ferryRun(
        stage,
        { maker, edits: [], revision: 0, closed: true, pending: false },
        maker,
      );
      const drivers = seats.map(cpuRunner);
      const styles = seats.map((i) => cpuStyle(0, 1, maker, i));
      const refused = new Set<number>();
      const paid = new Set<number>();
      const requests = seats.map(() => 0);
      try {
        for (let frame = 0; frame < 2200; frame++) {
          const s = run.read();
          if (s.closed) break;
          const r = s.riders[maker];
          const moves = seats.map((i) =>
            i === maker
              ? {
                  input: s.remaining
                    ? neutral
                    : { ...ferryRoute(r, false), jump: r.y >= 24 && r.x >= mark && r.x < 49.5 },
                  action: undefined,
                }
              : drivers[i](i, s, styles[i], maker),
          );
          for (const i of mark === 44 ? seats : seats.toReversed()) {
            const action = moves[i].action;
            if (!action) continue;
            requests[i]++;
            assert.equal(run.request(i, frame + 1, action), "pending");
          }
          const result = await run.step(moves.map((m) => m.input));
          for (const a of result.refused) refused.add(a.seat);
          for (const a of result.accepted) paid.add(a.seat);
        }
        const end = run.read();
        assert(end.finished.every(Boolean));
        assert.equal(end.seats[maker].spent, 0);
        assert(refused.size > 0);
        assert(requests.every((n) => n <= 2));
        assert(end.receipt);
        const ticks = end.receipt.ticks;
        const makerTick = ticks[maker];
        assert(makerTick !== null);
        assert(
          [...paid].some((i) => {
            const tick = ticks[i];
            return refused.has(i) && end.seats[i].spent === 1 && tick !== null && tick < makerTick;
          }),
          JSON.stringify({ maker, mark, ticks, requests, paid: [...paid] }),
        );
      } finally {
        run.dispose();
      }
    }
  }
});

test("G29e moving a spring off the default aim does not allow a duplicate paid counter", async () => {
  for (const [index, [x, y, lead]] of [
    [49.75, 25.5, 2.55],
    [48.25, 25.5, 2.55],
    [50.5, 25.5, 2.55],
    [51.75, 25.5, 2.55],
    [52.5, 25.5, 2.85],
    [53.5, 25.5, 3.6],
    [53, 24.5, 3.1],
    [54, 23, 4.1],
  ].entries()) {
    const maker = index % 6;
    const stamp = { ...spring, x: x * 1024, y: y * 1024 };
    const body = ferryPrint(stage)(stamp, []);
    if (typeof body === "string") throw Error(body);
    const edits = [{ stamp, body }];
    if (x === 49.75) {
      const high = { ...spring, x: 47 * 1024, y: 28.5 * 1024 };
      const decoy = ferryPrint(stage)(high, edits);
      if (typeof decoy === "string") throw Error(decoy);
      await assert.rejects(
        ferryRun(
          stage,
          {
            maker,
            edits: [...edits, { stamp: high, body: decoy }],
            revision: 2,
            closed: true,
            pending: false,
          },
          maker,
        ),
        /Unavailable opening/,
      );
    }
    const rival = (maker + 1) % 6;
    const run = await ferryRun(
      stage,
      { maker, edits, revision: edits.length, closed: true, pending: false },
      maker,
    );
    try {
      const paid: number[] = [];
      for (let frame = 0; frame < 2200; frame++) {
        const state = run.read();
        if (state.closed) break;
        const response = cpuRun(rival, state, 3, maker);
        const inputs = state.riders.map((r, i) =>
          state.remaining
            ? neutral
            : i === rival
              ? response.input
              : {
                  ...ferryRoute(r, false),
                  jump: i === maker && r.y >= 24 && r.x >= x - lead && r.x < x,
                },
        );
        if (response.action)
          assert.equal(run.request(rival, frame + 1, response.action), "pending");
        const result = await run.step(inputs);
        for (const a of result.refused) assert.equal(a.reason, "Spring already placed");
        paid.push(...result.accepted.map((a) => a.seat));
      }
      const end = run.read();
      assert(end.finished.every(Boolean));
      assert.deepEqual(paid, [], JSON.stringify({ x, y, ticks: end.ticks }));
      assert.equal(end.seats[rival].spent, 0);
      assert.equal(end.seats[maker].spent, 0);
      const a = end.ticks[maker],
        b = end.ticks[rival];
      assert(a !== null && b !== null && a < b, JSON.stringify({ x, y, ticks: end.ticks }));
    } finally {
      run.dispose();
    }
  }
});

test("G29e rivals can use an offshore spring from real footing and leave an unreachable one alone", async () => {
  for (const x of [49.75, 53.5, 54]) {
    const stamp = { ...spring, x: x * 1024 };
    const body = ferryPrint(stage)(stamp, []);
    if (typeof body === "string") throw Error(body);
    const run = await ferryRun(
      stage,
      { maker: 3, edits: [{ stamp, body }], revision: 1, closed: true, pending: false },
      3,
    );
    const jumps = seats.map(() => 0);
    const boosted = new Set<number>();
    try {
      for (let frame = 0; frame < 2200; frame++) {
        const s = run.read();
        if (s.closed) break;
        // Exhausted purses isolate the route choice from new prints.
        const view = { ...s, seats: s.seats.map((seat) => ({ ...seat, remaining: 0, spent: 3 })) };
        const inputs = seats.map((i) => {
          const { input, action } = cpuRun(i, view, i, 3);
          assert.equal(action, undefined);
          const r = s.riders[i];
          if (input.jump && !r.held) {
            assert.equal(r.support?.id, 1);
            jumps[i]++;
          }
          if (r.vy > 14) boosted.add(i);
          return input;
        });
        await run.step(inputs);
      }
      const end = run.read();
      assert(end.finished.every(Boolean));
      for (const i of seats) {
        const uses = i !== 3 && x < 54;
        assert.equal(jumps[i], Number(uses));
        assert.equal(boosted.has(i), uses && i === 4);
        assert.equal(end.seats[i].spent, 0);
        const t = end.ticks[i],
          road = end.ticks[3];
        assert(t !== null && road !== null);
        assert.equal(t < road, boosted.has(i) || (uses && x === 53.5));
      }
    } finally {
      run.dispose();
    }
  }
});

async function lateLanding(
  maker: number,
  delay: number,
  roadOnly = false,
  player = maker,
  learned = false,
) {
  const stamp = { ...spring, x: 52.5 * 1024 };
  const boosted = new Set<number>();
  const run = await ferryRun(
    stage,
    { maker, edits: [], revision: 0, closed: true, pending: false },
    maker,
  );
  const drivers = seats.map(cpuRunner);
  const paid: number[] = [];
  let denied = "";
  try {
    for (let frame = 0; frame < 2200; frame++) {
      const s = run.read();
      if (s.closed) break;
      for (const i of seats) if (s.riders[i].vy > 14) boosted.add(i);
      const r = s.riders[player];
      const moves = seats.map((i) =>
        i === player
          ? {
              input: s.remaining
                ? neutral
                : { ...ferryRoute(r, false), jump: r.y >= 24 && r.x >= 49.9 && r.x < 52.5 },
              action: s.tick === delay ? stamp : undefined,
            }
          : roadOnly && i === 5
            ? { input: s.remaining ? neutral : ferryRoute(s.riders[i], false), action: undefined }
            : drivers[i](i, s, cpuStyle(0, 1, maker, i), maker, learned),
      );
      for (const i of delay === 517 ? seats.toReversed() : seats) {
        const action = moves[i].action;
        if (action) {
          const status = run.request(i, frame + 1, action);
          if (i === player) denied = status;
          else assert.equal(status, "pending");
        }
      }
      const result = await run.step(moves.map((m) => m.input));
      for (const a of result.accepted) paid.push(a.seat);
      for (const a of result.refused) if (a.seat === player) denied = a.reason;
    }
    const end = run.read();
    assert(end.finished.every(Boolean));
    assert(end.receipt);
    return { end, paid, boosted, denied, points: end.receipt.points, ticks: end.receipt.ticks };
  } finally {
    run.dispose();
  }
}

test("G29f both placed and spent springs bar a late offshore duplicate", async () => {
  for (const delay of [517, 537]) {
    const { end, paid, points, boosted, denied } = await lateLanding(0, delay);
    assert.equal(
      denied,
      delay === 517 ? "Spring already placed" : "Spring already used this match",
    );
    assert.deepEqual(paid, [1]);
    assert.deepEqual(boosted, new Set([4]));
    assert.equal(end.seats[0].spent, 0);
    assert.equal(points[0], 1);
    assert.equal(points[4], 5);
  }
});

test("G29g the first contact wins even when a rival stays on the road", async () => {
  for (const roadOnly of [false, true]) {
    const { end, paid, boosted, points, denied } = await lateLanding(1, 538, roadOnly);
    assert.equal(denied, "Spring already used this match");
    assert.deepEqual(paid, [2]);
    assert.equal(end.seats[2].spent, 1);
    assert.deepEqual(boosted, new Set([3]));
    assert.equal(points[1], 1);
  }
});

test("G29i a learned fallback cannot buy another launch after the first contact", async () => {
  const { end, paid, ticks, denied, boosted } = await lateLanding(2, 538, false, 5, true);
  assert.equal(denied, "Spring already used this match");
  assert.deepEqual(paid, [3]);
  assert.deepEqual(boosted, new Set([2]));
  assert.equal(end.seats[3].spent, 1);
  assert.equal(end.seats[5].spent, 0);
  const last = ticks[5];
  assert(last !== null && ticks.some((t) => t !== null && t < last));
});

test("G30e five launch styles compete for one spring across the seventh gap", async () => {
  const course = ferryForMatch(stage, 7);
  const stamp = { ...spring, x: course.suggestedX * 1024 };
  const body = ferryPrint(course)(stamp, []);
  if (typeof body === "string") throw Error(body);
  for (const maker of seats) {
    const style = (i: number) => (i + 3 - maker + 6) % 6;
    const game = await ferryRun(
      course,
      { maker, edits: [{ stamp, body }], revision: 1, closed: true, pending: false },
      maker,
    );
    const drivers = seats.map(cpuRunner),
      road = new Set<number>(),
      boost = new Set<number>(),
      jumps = seats.map(() => 0);
    try {
      for (let f = 0; f < 2500; f++) {
        const state = game.read();
        if (state.closed) break;
        const moves = state.riders.map((r, i) => {
          if (r.support?.id === 2) road.add(i);
          if (r.jumped) jumps[i]++;
          if (r.vy > 14 && r.hits.some((h) => h.id === body.id)) boost.add(i);
          const move = drivers[i](i, state, style(i), maker, false, undefined, course.suggestedX);
          assert.equal(move.action, undefined);
          return move.input;
        });
        await game.step(moves);
      }
      const result = game.read();
      assert(result.finished.every(Boolean));
      assert.deepEqual(
        jumps,
        seats.map((i) => Number(i !== maker)),
      );
      assert.deepEqual(boost, new Set([(maker + 1) % 6]));
      assert.deepEqual(
        road,
        new Set(seats.filter((i) => !boost.has(i))),
        JSON.stringify({ maker, ticks: result.ticks }),
      );
      assert.equal(result.receipt?.points[maker], 2);
    } finally {
      game.dispose();
    }
  }
});
