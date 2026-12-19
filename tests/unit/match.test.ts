import assert from "node:assert/strict";
import test from "node:test";
import { maps } from "../../src/games/gtfm_party/maps.ts";
import { act, advance, create } from "../../src/games/gtfm_party/match.ts";
import { path } from "../../src/games/gtfm_party/physics.ts";
import type { State } from "../../src/games/gtfm_party/types.ts";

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
    assert.deepEqual([s.phase, s.left, s.delta], ["score", 40, 0]);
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
    if (i === route.length - 1) s.left = 1;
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
  assert.equal(s.delta, 5);
});

test("all twelve outcomes award only the maker", () => {
  for (const done of [false, true])
    for (let others = 0; others <= 5; others++) {
      const s = build();
      tick(s, 370);
      s.runners.forEach((r, i) => {
        r.done = i === 0 ? done : i <= others;
      });
      s.left = 1;
      advance(s);
      const expected = done ? 5 - others : 0 - others;
      assert.deepEqual([s.phase, s.delta], ["score", expected]);
      assert.deepEqual(s.scores, [expected, 0, 0, 0, 0, 0]);
    }
});
