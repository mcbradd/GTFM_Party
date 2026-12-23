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

// One public, deterministic stage. No seed is consumed by this pilot.
// Stock and follow change who uses the maker's pad. Deny and recover
// differ only in whether runners take the surviving shared print.
const arms = ["go", "wait", "stock", "follow", "deny", "recover", "remove", "block"] as const;
export type Arm = (typeof arms)[number];
const draw = createHash("sha256").update(JSON.stringify(ferry)).digest("hex");
const pad = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
const idle = { axis: 0, jump: false };
const seats = [0, 1, 2, 3, 4, 5];
const rank = (points: number[]) => points.map((p) => 1 + points.filter((q) => q > p).length);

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
  const shared = ["stock", "follow", "remove", "block"].includes(arm);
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
    seq++;
    const commands: FrameCommand[] = riders.map((r, seat) => {
      const aim =
        arm === "follow" ||
        arm === "recover" ||
        ((arm === "stock" || arm === "block") && seat === maker);
      // Delete the spring, not the maker’s takeoff. Use the same feedback
      // rule thereafter so a real landing on the middle deck can reroute.
      const springAttempt = (aim && edits.length > 0) || (arm === "remove" && seat === maker);
      const input = crossings[seat] === null ? ferryRoute(r, springAttempt) : idle;
      const last = controls[seat].at(-1);
      if (last?.axis !== input.axis || last.jump !== input.jump)
        controls[seat].push({ tick, axis: input.axis, jump: input.jump });
      // Reach the mark on foot. Six equal claims should spend one print.
      const action =
        claims && tick === 485
          ? pad
          : arm === "block" && seat === (maker + 1) % 6 && tick === 485
            ? { ...pad, x: 48 * 1024, y: 26.5 * 1024 }
            : undefined;
      return { seat, seq, input, action };
    });
    await step(commands);
    state = game.read().run;
    assert(state);
    for (const [seat, rider] of state.riders.entries()) {
      middle[seat] ||= rider.support?.id === 2;
      boosted[seat] ||= rider.vy > 14;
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
