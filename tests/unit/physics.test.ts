import assert from "node:assert/strict";
import test from "node:test";
import { maps } from "../../src/games/gtfm_party/maps.ts";
import { path, step } from "../../src/games/gtfm_party/physics.ts";
import type { Stamp, State } from "../../src/games/gtfm_party/types.ts";

function state(turn: number, start: number, end: number, stamps: Stamp[] = []): State {
  return {
    turn,
    phase: "race",
    left: 200,
    humans: [true, false, false, false, false, false],
    scores: [0, 0, 0, 0, 0, 0],
    start,
    end,
    stamps,
    runners: [],
    delta: 0,
  };
}

function openLane(length: number) {
  for (const [turn, map] of maps.entries()) {
    for (let first = 0; first < 91; first++) {
      if ((first % 13) + length > 13) continue;
      const cells = Array.from({ length }, (_, offset) => first + offset);
      if (cells.every((cell) => !map.walls.includes(cell))) return { turn, first };
    }
  }
  throw new Error("Expected an open lane on at least one map");
}

test("ordinary steps, mud and fire resolve with deterministic waits", () => {
  const { turn, first } = openLane(5);
  const s = state(turn, first, first + 4, [
    { cell: first + 2, word: "mud" },
    { cell: first + 3, word: "fire" },
  ]);
  assert.deepEqual(step(s, first, 1), { cell: first + 1, done: false, wait: 2 });
  assert.deepEqual(step(s, first + 1, 1), { cell: first + 2, done: false, wait: 6 });
  assert.deepEqual(step(s, first + 2, 1), { cell: first, done: false, wait: 2 });
  assert.deepEqual(step(s, first + 3, 1), { cell: s.end, done: true, wait: 2 });
  s.stamps[0].word = "water";
  assert.deepEqual(step(s, first + 2, 1), { cell: first + 3, done: false, wait: 2 });
});

test("ice slides across contiguous ice and stops at slow floor, an obstacle or the exit", () => {
  const { turn, first } = openLane(5);
  const s = state(turn, first, first + 4, [
    { cell: first + 1, word: "ice" },
    { cell: first + 2, word: "frozen tree" },
    { cell: first + 3, word: "mud" },
  ]);
  assert.deepEqual(step(s, first, 1), { cell: first + 3, done: false, wait: 6 });
  s.stamps[2].word = "rock";
  assert.deepEqual(step(s, first, 1), { cell: first + 2, done: false, wait: 2 });
  s.stamps.pop();
  s.end = first + 3;
  assert.deepEqual(step(s, first, 1), { cell: s.end, done: true, wait: 2 });
});

test("spring limits travel to three cells and resolves collision, hazard and exit along the way", () => {
  const { turn, first } = openLane(5);
  const s = state(turn, first, first + 4, [
    { cell: first + 1, word: "spring" },
    { cell: first + 3, word: "bouncy tree" },
  ]);
  assert.deepEqual(step(s, first, 1), { cell: first + 3, done: false, wait: 2 });
  s.stamps[1] = { cell: first + 2, word: "rock" };
  assert.deepEqual(step(s, first, 1), { cell: first + 1, done: false, wait: 2 });
  s.stamps[1].word = "spike";
  assert.deepEqual(step(s, first, 1), { cell: first, done: false, wait: 2 });
  s.stamps.pop();
  s.end = first + 2;
  assert.deepEqual(step(s, first, 1), { cell: s.end, done: true, wait: 2 });
});

test("permanent walls and all four edges block movement without wrapping", () => {
  const s = state(0, 0, 89);
  assert.deepEqual(step(s, 0, -1), { cell: 0, done: false, wait: 0 });
  assert.deepEqual(step(s, 0, -13), { cell: 0, done: false, wait: 0 });
  assert.deepEqual(step(s, 90, 1), { cell: 90, done: false, wait: 0 });
  assert.deepEqual(step(s, 90, 13), { cell: 90, done: false, wait: 0 });
  const wall = maps[0].walls.find((cell) => cell % 13 !== 0 && !maps[0].walls.includes(cell - 1));
  assert.notEqual(wall, undefined);
  if (wall === undefined) return;
  assert.deepEqual(step(s, wall - 1, 1), { cell: wall - 1, done: false, wait: 0 });
});

test("path reaches the exit in at most 50 ordinary moves on every map", () => {
  for (const turn of maps.keys()) {
    const s = state(turn, 0, 90);
    const route = path(s, s.start);
    assert.ok(route && route.length <= 50);
    let cell = s.start;
    for (const dir of route) {
      const next = step(s, cell, dir);
      assert.equal(next.cell, cell + dir);
      assert.equal(next.wait, 2);
      cell = next.cell;
    }
    assert.equal(cell, s.end);
  }
});

test("path excludes every non-clear terrain and recognizes quenched fire", () => {
  const s = state(0, 0, 90);
  for (const word of ["rock", "spike", "water", "ice", "star"]) {
    s.stamps = [
      { cell: 89, word },
      { cell: 77, word },
    ];
    assert.equal(path(s, s.start), null, word);
  }
  const turn = maps.findIndex((map) => [88, 89, 76].every((cell) => !map.walls.includes(cell)));
  assert.notEqual(turn, -1);
  const quenched = state(turn, 88, 90, [
    { cell: 89, word: "fire" },
    { cell: 77, word: "rock" },
  ]);
  assert.equal(path(quenched, quenched.start), null);
  quenched.stamps.push({ cell: 76, word: "water" });
  assert.deepEqual(path(quenched, quenched.start), [1, 1]);
  quenched.end = -1;
  assert.equal(path(quenched, quenched.start), null);
});
