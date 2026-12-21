import assert from "node:assert/strict";
import { test } from "node:test";
import { drawCast } from "../../src/games/gtfm_party/cast.ts";
import type { State } from "../../src/games/gtfm_party/types.ts";

Object.defineProperty(globalThis, "Path2D", {
  value: class {
    d: string;
    constructor(d: string) {
      this.d = d;
    }
  },
});

const gradient = { addColorStop() {} };
function record(
  time: number,
  reduced: boolean,
  done = false,
  clustered = true,
  seat = 2,
  phase: State["phase"] = "race",
) {
  const calls: unknown[][] = [];
  const ctx = new Proxy(
    {},
    {
      get:
        (_, key) =>
        (...args: unknown[]) =>
          key === "createLinearGradient" ? gradient : calls.push([key, ...args]),
      set: (_, key, value) => {
        calls.push([key, value]);
        return true;
      },
    },
  ) as CanvasRenderingContext2D;
  const state: State = {
    turn: 0,
    phase,
    left: 150,
    humans: [],
    scores: [],
    start: 0,
    end: 90,
    stamps: [],
    delta: 0,
    runners: Array.from({ length: 6 }, (_, index) => ({
      cell: clustered ? 0 : index,
      done: done && index === 2,
      wait: 0,
    })),
  };
  drawCast(ctx, state, seat, time, reduced);
  return calls;
}

test("numbers every courier and draws the local face atop a six-seat overlap", () => {
  const calls = record(0, true);
  const labels = calls.filter(([method]) => method === "fillText").map(([, label]) => label);
  assert.deepEqual(labels, ["1", "2", "4", "5", "6", "3", "×6"]);
  assert.deepEqual(
    record(0, true, false, false, -1)
      .filter(([method]) => method === "fillText")
      .map(([, label]) => label),
    ["1", "2", "3", "4", "5", "6"],
  );
});

test("keeps the gate band clear and preserves local and finish marks without motion", () => {
  const calls = record(0, true);
  let depth = 0;
  const origins = calls.filter(([method]) => {
    if (method === "save") depth++;
    if (method === "restore") depth--;
    return method === "translate" && depth === 1;
  });
  assert.equal(origins.length, 6);
  assert.ok(origins.every(([, , y]) => Number(y) >= 40));
  assert.notDeepEqual(calls, record(0, true, false, true, -1));
  assert.notDeepEqual(calls, record(0, true, true));
  assert.deepEqual(record(0, true, true), record(404, true, true));
  assert.notDeepEqual(record(0, false, true), record(404, false, true));
  assert.deepEqual(record(0, false, true, true, 2, "score"), []);
});

test("each courier has a different silhouette", () => {
  const calls = record(0, true, false, false, -1);
  // Compare the actual vector outlines for each courier, excluding the seat labels.
  const paths: string[] = [];
  let outline: unknown[] = [];
  for (const [method, data] of calls) {
    if (method === "fill" && data) outline.push(data);
    if (method === "fillText") {
      assert.ok(outline.length);
      paths.push(JSON.stringify(outline));
      outline = [];
    }
  }
  assert.equal(paths.length, 6);
  assert.equal(new Set(paths).size, 6);
});
test("the local cell has an outer tracking ring even in a crowd", () => {
  const ring = ([name, x, y, w]: unknown[]) =>
    name === "roundRect" && x === 3 && y === 3 && w === 74;
  assert.ok(record(0, true).some(ring));
  assert.ok(!record(0, true, false, true, -1).some(ring));
});
