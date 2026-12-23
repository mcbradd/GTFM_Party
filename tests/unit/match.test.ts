import assert from "node:assert/strict";
import test from "node:test";
import { maps } from "../../src/games/gtfm_party/maps.ts";
import { act, advance, create } from "../../src/games/gtfm_party/match.ts";
import { path } from "../../src/games/gtfm_party/physics.ts";
import type { State } from "../../src/games/gtfm_party/types.ts";

const seats = [0, 1, 2, 3, 4, 5];

function tick(s: State, n: number) {
  for (let i = 0; i < n; i++) advance(s);
}
function build() {
  const s = create(Array(6).fill(true));
  tick(s, 30);
  return s;
}
function place(s: State, cell: number, word = "") {
  return act(s, s.turn, { kind: "place", cell, word });
}

test("six timed turns supply legal gates and finish once", () => {
  const s = create(Array(6).fill(true));
  for (let turn = 0; turn < 6; turn++) {
    assert.deepEqual([s.turn, s.phase, s.left, s.start, s.end], [turn, "board", 30, -1, -1]);
    tick(s, 30);
    assert.deepEqual([s.phase, s.left], ["build", 350]);
    tick(s, 350);
    assert.deepEqual([s.phase, s.left, s.start], ["ready", 20, 0]);
    assert.ok(path(s, 0)?.length);
    tick(s, 20);
    assert.deepEqual([s.phase, s.left], ["race", 200]);
    tick(s, 200);
    assert.deepEqual([s.phase, s.left, s.delta], ["score", 40, -5]);
    assert.deepEqual(
      s.scores,
      seats.map((i) => (i <= turn ? -5 : 0)),
    );
    tick(s, 40);
  }
  assert.equal(s.phase, "final");
  const end = structuredClone(s);
  advance(s);
  assert.deepEqual(s, end);
});

test("maker alone edits, keeps ordinary route and undoes in reverse", () => {
  const s = build();
  assert.ok(act(s, 1, { kind: "place", cell: 0, word: "" }));
  assert.ok(place(s, 0, "tree"));
  assert.ok(place(s, maps[0].walls[0]));
  assert.equal(place(s, 0), "");
  assert.ok(place(s, 1));
  assert.ok(act(s, 0, { kind: "go" }));
  assert.equal(place(s, 90), "");
  assert.ok(place(s, 90, "rock"));
  assert.ok(place(s, 1, "unknown"));
  const neighbors = [1, 13].filter((c) => !maps[0].walls.includes(c));
  for (const c of neighbors.slice(1)) assert.equal(place(s, c, "rock"), "");
  assert.match(place(s, neighbors[0], "rock"), /ordinary floor/i);
  assert.equal(s.stamps.length, neighbors.length - 1);
  for (let i = 0; i < 91 && s.stamps.length < 8; i++) place(s, i, "rock");
  assert.equal(s.stamps.length, 8);
  for (let i = 0; i < 91; i++) assert.ok(place(s, i, "rock"));
  for (let i = 0; i < 8; i++) assert.equal(act(s, 0, { kind: "undo" }), "");
  assert.equal(s.end, 90);
  act(s, 0, { kind: "undo" });
  assert.deepEqual([s.start, s.end], [0, -1]);
  act(s, 0, { kind: "undo" });
  assert.equal(s.start, -1);
});

test("takeover preserves the entry and completes in at most six seconds", () => {
  const s = build();
  assert.equal(place(s, 90), "");
  s.humans[0] = false;
  for (let i = 0; i < 60 && s.phase === "build"; i++) advance(s);
  assert.equal(s.phase, "ready");
  assert.equal(s.start, 90);
  assert.ok(path(s, 90)?.length);
});

test("last tick accepts a move, cooldown and finished runners reject input", () => {
  const s = build();
  tick(s, 370);
  const route = path(s, s.start);
  assert.ok(route);
  for (const [i, dir] of route.entries()) {
    if (i === route.length - 1) tick(s, s.left - 1);
    const move = { kind: "move" as const, dir };
    assert.ok(act(s, -1, move));
    assert.equal(act(s, 0, move), "");
    assert.ok(act(s, 0, move));
    if (s.left > 1) {
      advance(s);
      assert.ok(act(s, 0, move));
      advance(s);
    }
  }
  assert.ok(s.runners[0].done);
  advance(s);
  assert.equal(s.runners[0].finishTick, 200);
  assert.equal(s.delta, 6);
  assert.deepEqual(s.scores, [6, 0, 0, 0, 0, 0]);
});

// All selected racers walk the legal path in lockstep, then wait one cell
// from the exit. Classic counts moves from tick 1 through 200 inclusive.
function finish(s: State, order: number[], ticks: (number | null)[]) {
  tick(s, 30 + 350 + 20);
  assert.deepEqual([s.phase, s.left], ["race", 200]);
  const route = path(s, s.start);
  assert.ok(route?.length);
  for (const dir of route.slice(0, -1)) {
    for (const seat of order) {
      if (ticks[seat] !== null) assert.equal(act(s, seat, { kind: "move", dir }), "");
    }
    tick(s, 2);
  }
  const dir = route.at(-1);
  assert.ok(dir);
  const move = { kind: "move" as const, dir };
  for (let time = 201 - s.left; time <= 200; time++) {
    for (const seat of order) {
      if (ticks[seat] !== time) continue;
      assert.equal(act(s, seat, move), "");
      assert.ok(act(s, seat, move));
    }
    advance(s);
  }
  assert.equal(s.phase, "score");
  assert.deepEqual(
    s.runners.map((r) => r.done),
    ticks.map((t) => t !== null),
  );
  assert.deepEqual(
    s.runners.map((r) => r.finishTick ?? null),
    ticks,
  );
}

test("all 64 finish masks score each of six turns in either input order", () => {
  for (const order of [seats, seats.toReversed()]) {
    for (let mask = 0; mask < 64; mask++) {
      const s = create(Array(6).fill(true));
      const arrivals = seats.map((i) => (mask & (1 << i) ? 200 : null));
      const misses = arrivals.filter((t) => t === null).length;
      const totals = seats.map(() => 0);
      for (const maker of seats) {
        assert.equal(s.turn, maker);
        finish(s, order, arrivals);
        // With every finisher tied, only missed exits and the maker bonus pay.
        const earned = arrivals.map((at, i) => {
          if (at === null) return i === maker ? -5 : 0;
          return misses + Number(i === maker);
        });
        const label = `mask ${mask} maker ${maker} first input ${order[0]}`;
        assert.equal(s.delta, earned[maker], label);
        for (const i of seats) totals[i] += earned[i];
        assert.deepEqual(s.scores, totals, label);
        tick(s, 40);
        assert.deepEqual(s.scores, totals, label);
      }
      assert.equal(s.phase, "final");
      advance(s);
      assert.deepEqual(s.scores, totals);
    }
  }
});

test("earlier finishers beat later racers and misses, never a tied rival", () => {
  for (const order of [seats, seats.toReversed()]) {
    const s = create(Array(6).fill(true));
    finish(s, order, [196, 196, 198, 200, null, null]);
    assert.equal(s.delta, 5);
    assert.deepEqual(s.scores, [5, 4, 3, 2, 0, 0]);
  }
});
