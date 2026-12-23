import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ferry, ferryRoute, pinFerry } from "../../src/games/edition/maker/opening.ts";
import {
  type FrameCommand,
  quickRotation,
  type Rotation,
} from "../../src/games/edition/maker/rotation.ts";
import type { Rider } from "../../src/games/edition/matter/travel.ts";

// One public, deterministic stage. No seed is consumed by this pilot.
// Stock and follow change who uses the maker's pad. Deny and recover
// differ only in whether runners take the surviving shared print.
const arms = [
  "go",
  "wait",
  "stock",
  "follow",
  "deny",
  "recover",
  "remove",
  "block",
  "direct",
  "retreat",
  "copy",
  "without",
] as const;
export type Arm = (typeof arms)[number];
const draw = createHash("sha256").update(JSON.stringify(ferry)).digest("hex");
const pad = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
const counter = { ...pad, x: 48 * 1024, y: 26.5 * 1024 };
const second = { ...pad, x: 45.5 * 1024 };
const idle = { axis: 0, jump: false };
const seats = [0, 1, 2, 3, 4, 5];
const rank = (points: number[]) => points.map((p) => 1 + points.filter((q) => q > p).length);

// Pairs relative to the maker. Two hold Right, two jump at the lip,
// two reverse as soon as they pass each edge. Before the post existed
// the first four could run straight through to the exit.
function directRoute(offset: number) {
  let turning = false;
  return (r: Rider, stopped: boolean) => {
    if (offset < 4) {
      if (stopped && r.support?.id === 2) turning = true;
      if (turning) return ferryRoute(r, false);
      return { axis: 1, jump: offset >= 2 && r.x >= 49.95 && r.y >= 24 };
    }
    if (r.x >= 50.1 && r.y > 23) turning = true;
    if (r.x <= 29.9) turning = false;
    return { axis: turning ? -1 : 1, jump: false };
  };
}

// The upper spring first becomes visible after the counter resolves.
// Reverse, print a takeoff to its left, then coast down onto the counter.
// All six run the same feedback rule in copy. Only the maker buys the pad.
function retreatRoute() {
  let phase: "approach" | "back" | "return" | "coast" | "exit" = "approach";
  return (r: Rider, blocked: boolean) => {
    if (phase === "approach" && blocked && r.x >= 46.6) phase = "back";
    const print = phase === "back" && r.x <= 43;
    if (print) phase = "return";
    if (phase === "return" && r.x >= 47.5 && r.y > 27) phase = "coast";
    if (phase === "coast" && r.vy < 0 && r.y <= 29.05) phase = "exit";
    const input = ferryRoute(r, false);
    if (phase === "back") input.axis = -1;
    if (phase === "return") input.jump = r.y >= 24 && r.vx > 0 && r.x >= 42.8 && r.x < 44.45;
    if (phase === "coast") input.axis = 0;
    return { input, print };
  };
}

async function contest(game: Rotation, arm: Arm, reverse: boolean) {
  const maker = game.cursor().contest;
  const events: {
    phase: string;
    tick: number;
    seat: number;
    reason: string;
    action: FrameCommand["action"];
  }[] = [];
  const controls = seats.map(() => [] as { tick: number; axis: number; jump: boolean }[]);
  const crossings: (number | null)[] = seats.map(() => null);
  const middle = seats.map(() => false);
  const boosted = seats.map(() => false);
  const post = seats.map<number | null>(() => null);
  const boosts = seats.map(() => [] as { tick: number; id: number }[]);
  const direct = seats.map((i) => directRoute((i + 6 - maker) % 6));
  const retreat = seats.map(retreatRoute);
  const before = game.read().ledger;
  let seq = 0;
  async function step(commands: FrameCommand[] = []) {
    const at = game.cursor();
    const replies = await game.step(at, reverse ? commands.toReversed() : commands);
    for (const { seat, reason } of replies.toSorted((a, b) => a.seat - b.seat)) {
      const action = commands.find((c) => c.seat === seat)?.action;
      if (action === undefined) throw Error("Reply without request");
      events.push({ phase: at.phase, tick: at.tick, seat, action, reason });
    }
  }
  const respond = arm === "retreat" || arm === "copy" || arm === "without";
  const contested = arm === "block" || respond;
  const shared = contested || ["stock", "follow", "remove"].includes(arm);
  const makeTicks = arm === "go" ? 1 : 121;
  for (let tick = 0; tick < makeTicks; tick++) {
    const action =
      tick === makeTicks - 1
        ? "go"
        : shared && tick === 0
          ? pad
          : arm === "remove" && tick === 60
            ? "undo"
            : undefined;
    await step(action ? [{ seat: maker, seq: ++seq, input: idle, action }] : []);
  }
  assert.equal(game.cursor().phase, "count");
  const opening = game.read().sheet.edits;
  assert.equal(opening.length, Number(shared && arm !== "remove"));
  for (let t = 0; t < 90; t++) await step();
  assert.equal(game.cursor().phase, "run");
  let state = game.read().run;
  assert(state);
  const claims = arm === "deny" || arm === "recover";
  while (game.cursor().phase === "run") {
    const { tick, riders, edits } = state;
    const blocked =
      contested && edits.some((e) => e.stamp.x === counter.x && e.stamp.y === counter.y);
    seq++;
    const commands: FrameCommand[] = riders.map((r, seat) => {
      const aim =
        arm === "follow" ||
        arm === "recover" ||
        ((arm === "stock" || arm === "block") && seat === maker);
      // Delete the spring, not the maker’s takeoff. Use the same feedback
      // rule thereafter so a real landing on the middle deck can reroute.
      const springAttempt = (aim && edits.length > 0) || (arm === "remove" && seat === maker);
      const response =
        respond && (arm === "copy" || seat === maker) ? retreat[seat](r, blocked) : undefined;
      const input =
        crossings[seat] !== null
          ? idle
          : arm === "direct"
            ? direct[seat](r, post[seat] !== null)
            : (response?.input ?? ferryRoute(r, springAttempt));
      const last = controls[seat].at(-1);
      if (last?.axis !== input.axis || last.jump !== input.jump)
        controls[seat].push({ tick, axis: input.axis, jump: input.jump });
      // Reach the mark on foot. Six equal claims should spend one print.
      const action =
        claims && tick === 485
          ? pad
          : contested && seat === (maker + 1) % 6 && tick === 485
            ? counter
            : response?.print && arm !== "without" && seat === maker
              ? second
              : undefined;
      return { seat, seq, input, action };
    });
    await step(commands);
    state = game.read().run;
    assert(state);
    for (const [seat, rider] of state.riders.entries()) {
      middle[seat] ||= rider.support?.id === 2;
      if (rider.hits.some((h) => h.id === 7)) post[seat] ??= tick;
      if (rider.vy > 14) {
        const spring = rider.hits.find((h) => h.id >= 10);
        assert(spring, "Missing spring contact");
        boosts[seat].push({ tick, id: spring.id });
        boosted[seat] = true;
      }
      // Independent first crossing read from physical position after the step.
      if (rider.x >= ferry.to.x && Math.abs(rider.y - ferry.to.y) < 0.05) crossings[seat] ??= tick;
    }
  }
  const after = game.read().ledger;
  const receipt = after.receipts[maker];
  assert.deepEqual(receipt.ticks, crossings);
  const spent = state.seats.map((s) => s.spent);
  if (claims) {
    const winner = (maker + 485) % 6;
    assert.deepEqual(
      spent,
      seats.map((i) => Number(i === winner)),
    );
    assert.equal(events.filter((e) => e.reason === "claimed").length, 5);
  }
  if (arm === "block") assert.equal(spent[(maker + 1) % 6], 1);
  while (game.cursor().phase === "result") await step();
  return {
    arm,
    maker,
    makeTicks,
    runTicks: state.tick,
    controls,
    events,
    opening,
    edits: state.edits,
    spent,
    middle,
    boosted,
    boosts,
    post,
    ticks: crossings,
    points: [...receipt.points],
    before: before.totals,
    totals: after.totals,
    ranksBefore: before.ranks,
    ranksAfter: after.ranks,
  };
}
export async function ferryTrial(orders: readonly Arm[], reverse = false) {
  if (orders.length !== 6 || !Array.from(orders).every((arm) => arms.includes(arm)))
    throw Error("Six tactics required");
  const game = quickRotation(await pinFerry());
  try {
    const rounds = [];
    for (const arm of orders) rounds.push(await contest(game, arm, reverse));
    assert.equal(game.cursor().phase, "complete");
    return { draw, rounds, qualification: { starts: 1, qualified: false } };
  } finally {
    game.dispose();
  }
}
type Trial = Awaited<ReturnType<typeof ferryTrial>>;
function verifyRoutes(row: Trial["rounds"][number]) {
  const { arm, maker } = row;
  const accepted = row.events.filter((e) => e.phase === "run" && e.reason === "accepted");
  assert.deepEqual(
    row.spent,
    seats.map((i) => accepted.filter((e) => e.seat === i).length),
  );
  if (arm === "direct") {
    for (const [i, tick] of row.ticks.entries()) {
      assert(tick !== null && row.middle[i] && !row.boosted[i]);
      const offset = (i + 6 - maker) % 6;
      if (offset >= 4) continue;
      const stop = row.post[i];
      const turn = row.controls[i].find((c) => c.axis < 0);
      assert(stop !== null && turn && turn.tick > stop, "Turned before touching the post");
      assert.equal(
        row.controls[i].some((c) => c.jump),
        offset >= 2,
      );
    }
    return;
  }
  if (arm !== "retreat" && arm !== "copy" && arm !== "without") return;
  const rival = (maker + 1) % 6;
  const purchases = [{ seat: rival, action: counter }];
  if (arm !== "without") purchases.push({ seat: maker, action: second });
  assert.deepEqual(
    accepted.map(({ seat, action }) => ({ seat, action })),
    purchases,
  );
  const removed = arm === "without";
  assert.deepEqual(
    row.edits.map((e) => e.stamp),
    [pad, ...purchases.map((p) => p.action)],
  );
  for (const seat of arm === "copy" ? seats : [maker]) {
    assert(row.ticks[seat] !== null);
    assert.equal(row.ticks[seat], row.ticks[maker]);
    assert.deepEqual(row.controls[seat], row.controls[maker]);
    assert.equal(row.middle[seat], removed);
    assert.equal(row.boosted[seat], !removed);
    // First the paid retreat pad, then the rival's overhead counter.
    assert.deepEqual(
      row.boosts[seat].map((b) => b.id),
      removed ? [] : [row.edits[2].body.id, row.edits[1].body.id],
    );
    assert.deepEqual(row.boosts[seat], row.boosts[maker]);
  }
}

export function verifyTrial(orders: readonly Arm[], trial: Trial, repeat: Trial) {
  assert.deepEqual(trial, repeat);
  assert.equal(trial.draw, draw);
  assert.deepEqual(trial.qualification, { starts: 1, qualified: false });
  assert.equal(trial.rounds.length, 6);
  assert.deepEqual(
    trial.rounds.map((r) => r.arm),
    orders,
  );
  let totals = seats.map(() => 0);
  for (const [maker, row] of trial.rounds.entries()) {
    assert.equal(row.maker, maker);
    assert.equal(row.ticks.length, 6);
    verifyRoutes(row);
    assert.deepEqual(row.before, totals);
    assert.deepEqual(row.ranksBefore, rank(totals));
    const points = row.ticks.map((t, i) => {
      if (t === null) return i === maker ? -5 : 0;
      assert(Number.isInteger(t) && t >= 0 && t < 2400);
      return Number(i === maker) + row.ticks.filter((q) => q === null || q > t).length;
    });
    assert.deepEqual(row.points, points);
    totals = totals.map((n, i) => n + points[i]);
    assert.deepEqual(row.totals, totals);
    assert.deepEqual(row.ranksAfter, rank(totals));
  }
}

if (import.meta.main) {
  const dir = resolve("test-results", `ferry-trial-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  console.log("Pin Ferry only", draw, dir);
  for (const arm of arms) {
    const orders = Array<Arm>(6).fill(arm);
    const trial = await ferryTrial(orders);
    writeFileSync(resolve(dir, `${arm}.json`), JSON.stringify(trial));
    verifyTrial(orders, trial, await ferryTrial(orders, true));
    const { ticks, points, spent } = trial.rounds[0];
    console.log(arm, { ticks, points, spent });
  }
  console.log("Unqualified. Only one start, one tool and no alternative obstacle orders.");
}
