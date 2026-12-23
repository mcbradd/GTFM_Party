import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { parseAst } from "vite";

// Exercise the actual placement callbacks with a setter that returns a value.
// The observer should only move the racer, never return the setter result.
function placements(file: string) {
  const source = readFileSync(file, "utf8");
  const callbacks: string[] = [];
  JSON.stringify(parseAst(source), (_key, node) => {
    if (node?.type === "CallExpression" && node.callee.property?.name === "forEach") {
      const [fn] = node.arguments;
      callbacks.push(source.slice(fn.start, fn.end));
    }
    return node;
  });
  return callbacks;
}

function observe(source: string, context: object, expected: (i: number) => number[] | null) {
  const calls: number[][] = [];
  const move = runInNewContext(source, context);
  const body = {
    setTranslation({ x, y }: { x: number; y: number }, awake: boolean) {
      assert.equal(awake, true);
      calls.push([x, y]);
      return 7;
    },
  };
  const wanted: number[][] = [];
  const results = [];
  for (const i of [0, 1, 2, 3, 4, 5, 0]) {
    const position = expected(i);
    if (position) wanted.push(position);
    results.push(move({ body }, i));
  }
  assert.deepEqual(calls, wanted);
  assert.throws(() => move({}, 0), /setTranslation/);
  assert.deepEqual(results, Array(7).fill(undefined));
}

test("P05c six-racer cargo preserves tied and first/last pickup approaches", () => {
  const callbacks = placements("scripts/interactions/weight.mjs");
  assert.equal(callbacks.length, 1);
  for (const leader of [-1, 0, 5])
    observe(callbacks[0], { leader }, (i) => [i === leader ? 446 : 434, 120]);
});

test("P05c recognition preserves initial, pickup, approach and platform positions", () => {
  const callbacks = placements("scripts/recognition/scene.mjs");
  assert.equal(callbacks.length, 4);
  const [start, pickup, approach, platform] = callbacks;
  const at = { x: 500, y: 280 },
    piece = { w: 160 };
  observe(start, {}, (i) => [260 + i * 96, 200]);
  observe(pickup, { at, wave: 0 }, (i) => (i % 2 === 0 ? [500, 280] : null));
  observe(approach, { piece, at }, (i) => [406 - i * 24, 280]);
  observe(platform, { piece, top: 120 }, (i) => [450 + i * 20, 88]);
  observe(platform, { piece: { w: 320 }, top: 52 }, (i) => [435 + i * 26, 30]);
});
