import assert from "node:assert/strict";
import test from "node:test";
import { buildBot, pilot } from "../../src/games/gtfm_party/bots.ts";
import { maps } from "../../src/games/gtfm_party/maps.ts";
import { path, step } from "../../src/games/gtfm_party/physics.ts";
import type { State } from "../../src/games/gtfm_party/types.ts";
import { parse } from "../../src/games/gtfm_party/words.ts";

function fixture(turn: number): State {
  return {
    turn,
    phase: "build",
    left: 350,
    humans: Array(6).fill(false),
    scores: Array(6).fill(0),
    start: -1,
    end: -1,
    stamps: [],
    runners: [],
    delta: 0,
  };
}

function distance(from: number, to: number): number {
  return Math.abs((from % 13) - (to % 13)) + Math.abs(Math.floor(from / 13) - Math.floor(to / 13));
}

test("each CPU maker finishes a varied legal challenge inside sixty ticks", () => {
  const words = new Set<string>();
  for (const [turn, map] of maps.entries()) {
    const state = fixture(turn);
    let finished = false;
    for (let tick = 0; tick <= 60; tick += 6) {
      state.left = 350 - tick;
      const before = structuredClone(state);
      const action = buildBot(state);
      assert.deepEqual(state, before);
      if (action?.kind === "go") {
        finished = true;
        break;
      }
      assert.equal(action?.kind, "place");
      assert(action && action.kind === "place");
      assert(action.cell >= 0 && action.cell <= 90);
      assert(!map.walls.includes(action.cell));
      if (state.start < 0) {
        assert.equal(action.word, "");
        state.start = action.cell;
        continue;
      }
      if (state.end < 0) {
        assert.equal(action.word, "");
        assert(distance(state.start, action.cell) >= 6);
        state.end = action.cell;
      } else {
        assert(action.cell !== state.start && action.cell !== state.end);
        assert(!state.stamps.some((stamp) => stamp.cell === action.cell));
        assert(parse(action.word));
        words.add(action.word);
        state.stamps.push({ cell: action.cell, word: action.word });
      }
      const route = path(state, state.start);
      assert(route && route.length <= 50);
    }
    assert(finished);
    assert(state.stamps.length >= 3 && state.stamps.length <= 5);
  }
  assert(words.size >= 8);
});

test("pilots finish a fair course with different cadences through ordinary movement", () => {
  const state = fixture(0);
  state.phase = "race";
  state.left = 200;
  state.start = 0;
  state.end = 90;
  state.stamps = [
    { cell: 1, word: "spring" },
    { cell: 4, word: "mud" },
    { cell: 6, word: "fire" },
  ];
  state.runners = Array.from({ length: 6 }, () => ({
    cell: state.start,
    wait: 0,
    done: false,
  }));
  const finishes: number[] = [];
  for (; state.left > 0; state.left--) {
    for (const [seat, runner] of state.runners.entries()) {
      runner.wait = Math.max(0, runner.wait - 1);
      const before = structuredClone(runner);
      const direction = pilot(state, seat);
      assert.deepEqual(runner, before);
      if (runner.wait || runner.done) assert.equal(direction, null);
      if (direction === null) continue;
      assert([-13, 1, 13, -1].includes(direction));
      const next = step(state, runner.cell, direction);
      state.runners[seat] = next;
      if (next.done) finishes.push(state.left);
    }
  }
  assert.equal(finishes.length, 6);
  assert(new Set(finishes).size >= 3);
  assert.equal(pilot(state, 0), null);
});
