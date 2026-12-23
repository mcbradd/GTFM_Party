import assert from "node:assert/strict";
import test from "node:test";
import {
  type FerryPrint,
  ferry,
  ferryPrint,
  ferryStep,
  ferryWorld,
  pinFerry,
} from "../../../src/games/edition/maker/opening.ts";
import { ferryPlacement } from "../../../src/games/edition/maker/placement.ts";
import { startTravel } from "../../../src/games/edition/matter/travel.ts";

const stage = await pinFerry();
const six = [0, 1, 2, 3, 4, 5];
const spring = (x: number, y = 25.5) => ({ phrase: "spring", x: x * 1024, y: y * 1024, turn: 0 });
const rider = (x: number, y = ferry.from.y) => startTravel({ x, y });
const make = (x: number) => {
  const stamp = spring(x);
  const body = ferryPrint(stage)(stamp, []);
  if (typeof body === "string") throw Error(body);
  return { stamp, body };
};
const run = (edits: FerryPrint[] = [], contest = 0) =>
  ferryPlacement(stage, { maker: 2, edits }, contest);

test("G21b six disjoint prints preserve existing bodies and simultaneous jump", async () => {
  const field = run([make(7)]);
  const riders = six.map((i) => rider(10 + i * 7));
  riders[5] = rider(46.45);
  for (const i of six.toReversed())
    assert.equal(field.request(i, 1, 0, spring(i === 5 ? 49 : riders[i].x + 2.5)), "pending");
  const before = structuredClone(riders);
  const result = field.advance(0, riders);
  assert.deepEqual(result.refused, []);
  assert.deepEqual(riders, before);
  assert.deepEqual(
    field
      .read()
      .edits.map((e) => e.body.id)
      .sort((a, b) => a - b),
    [10, 16, 19, 22, 25, 28, 31],
  );
  assert(result.accepted[0].body);
  result.accepted[0].body.x = 0;
  field.read().edits.pop();
  const snapshot = field.read();
  assert(snapshot.edits.every((e) => e.body.x > 0));
  assert.equal(snapshot.edits.length, 7);
  const world = await ferryWorld(snapshot.edits);
  try {
    for (let t = 0; t < 50; t++) {
      world.step(
        six.map((seat) => ({ seat, dx: 0, dy: 0 })),
        ({ seat }, _, surfaces) => {
          const next = ferryStep(riders[seat], { axis: 1, jump: seat === 5 && t < 30 }, surfaces);
          riders[seat] = next;
          return next;
        },
      );
      if (t === 0) assert(riders[5].jumped);
    }
    assert(riders[5].y > 27);
    assert.equal(riders[0].support?.id, 1);
  } finally {
    world.dispose();
  }
});

test("G21b equal reach rotates, closer guest wins an overlap, denied guest restamps next tick", () => {
  function play(order: number[], contest: number, closer: boolean) {
    const field = run([], contest);
    const riders = six.map(() => rider(10));
    if (closer) riders[5] = rider(10.5);
    for (const i of order) field.request(i, 1, 60, spring(i === 5 && closer ? 13.25 : 13));
    const batch = field.advance(60, riders);
    assert.equal(batch.accepted.length, 1);
    const winner = closer ? 5 : contest;
    assert.equal(batch.accepted[0].seat, winner);
    assert.equal(batch.refused.length, 5);
    for (const loss of batch.refused) {
      assert.deepEqual(loss.winner, { seat: winner, seq: 1 });
      assert.equal(loss.reason, "claimed");
    }
    const retry = (winner + 1) % 6;
    assert.equal(field.request(retry, 2, 61, spring(7.5)), "pending");
    assert.equal(field.advance(61, riders).accepted[0].id, 16 + 3 * retry);
    return field.read();
  }
  for (const contest of six)
    assert.deepEqual(play(six, contest, false), play(six.toReversed(), contest, false));
  assert.deepEqual(play(six, 0, true), play(six.toReversed(), 0, true));
});

test("G21b protect road, gates, range boundary, line of effect, capsules and projected landings", () => {
  for (const [x, y, stamp, reason] of [
    [10, 25.5, spring(14.5), "ok"],
    [10, 25.5, spring(14.5 + 1 / 1024), "range"],
    [10, 24.615, spring(13, 25), "road"],
    [2, 24.615, spring(4, 25.5), "entrance"],
    [89, 4.615, spring(92, 5.5), "exit"],
    [10, 24.615, spring(14, 26.5), "blocked"],
    [10, 24.615, spring(12), "occupied"],
    [10, 24.615, spring(10), "occupied"],
    [10, 24.615, spring(13), "short warning"],
    [10, 24.615, { ...spring(13), phrase: "springboardx" }, "Try spring"],
  ] as const) {
    const field = run(reason === "blocked" || stamp.x === 12 * 1024 ? [make(12)] : []);
    const riders = six.map(() => rider(x, y));
    if (reason === "short warning") riders[4] = { ...rider(13, 28), vy: -8 };
    field.request(1, 1, 0, stamp);
    const batch = field.advance(0, riders);
    assert.equal(batch.refused[0]?.reason ?? "ok", reason);
    assert.equal(field.read().seats[1].spent, reason === "ok" ? 1 : 0);
  }
});

test("G21b Lift checks owner, generation, grip, support and range before removing one exact ID", () => {
  const field = run([make(12)]);
  const riders = six.map(() => rider(10));
  const contact = { id: 10, local: { x: 0, y: 0 }, normal: { x: 0, y: 1 } };
  const lift = { lift: 10, generation: 1 };
  for (const [tick, reason] of ["stale", "occupied", "occupied", "range"].entries()) {
    if (tick === 1) riders[5].grip = contact;
    if (tick === 2) riders[5] = { ...rider(12, 26.24), support: contact };
    if (tick === 3) {
      riders[5] = rider(10);
      riders[2] = rider(6);
    }
    field.request(2, tick + 1, tick, tick ? lift : { ...lift, generation: 2 });
    assert.equal(field.advance(tick, riders).refused[0].reason, reason);
  }
  riders[2] = rider(10);
  for (const seat of six) field.request(seat, 5, 4, lift);
  const batch = field.advance(4, riders);
  assert.deepEqual(
    batch.accepted.map((a) => a.id),
    [10],
  );
  assert.equal(batch.refused.filter((r) => r.reason === "owner").length, 5);
  assert.equal(field.read().edits.length, 0);
  field.request(2, 6, 49, spring(12));
  assert.equal(field.advance(49, riders).accepted[0].id, 23);
  field.request(2, 7, 94, lift);
  assert.equal(field.advance(94, riders).refused[0].reason, "stale");
  field.request(2, 8, 95, { lift: 23, generation: 1 });
  assert.equal(field.advance(95, riders).accepted[0].id, 23);
  assert.equal(field.read().seats[2].spent, 3);
  assert.equal(field.read().edits.length, 0);
});

test("G21b a high spring clears six running heads but cannot interrupt a buffered jump", () => {
  const approach = () => Array.from({ length: 6 }, () => ({ ...rider(45.1), vx: 5.4, pace: 5.4 }));
  for (const jump of [false, true]) {
    const field = run();
    const riders = approach();
    if (jump) riders[0] = { ...riders[0], buffer: 5, held: true };
    for (const seat of six.toReversed()) field.request(seat, 1, 485, spring(49));
    const result = field.advance(485, riders);
    if (jump) {
      assert.equal(result.accepted.length, 0);
      assert(result.refused.every((r) => r.reason === "short warning"));
    } else {
      assert.deepEqual(
        result.accepted.map((a) => a.seat),
        [5],
      );
      assert.equal(result.refused.length, 5);
    }
  }
});
