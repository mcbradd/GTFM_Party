import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { layout } from "../../scripts/stories.ts";
import { defaults, maps } from "../../src/games/gtfm_party/maps.ts";

const community = readdirSync("boards")
  .filter((f) => f.endsWith(".json"))
  .map((file) => {
    const name = file.slice(0, -5);
    return { name, walls: layout(name, JSON.parse(readFileSync(`boards/${file}`, "utf8"))) };
  });
const allBoards = [...maps, ...community];
const width = 13;
const height = 7;
const cells = Array.from({ length: width * height }, (_, cell) => cell);

function distance(a: number, b: number): number {
  return (
    Math.abs((a % width) - (b % width)) + Math.abs(Math.floor(a / width) - Math.floor(b / width))
  );
}

function flood(start: number, walls: Set<number>): Map<number, number> {
  const steps = new Map([[start, 0]]);
  const queue = [start];
  for (const cell of queue) {
    for (const next of [cell - width, cell + 1, cell + width, cell - 1]) {
      if (
        !cells.includes(next) ||
        distance(cell, next) !== 1 ||
        walls.has(next) ||
        steps.has(next)
      ) {
        continue;
      }
      steps.set(next, (steps.get(cell) ?? 0) + 1);
      queue.push(next);
    }
  }
  return steps;
}

test("distinct 91-cell boards have connected floor and preserve corner gates", () => {
  assert.equal(maps.length, 6);
  assert.equal(new Set(maps.map(({ name }) => name)).size, 6);
  assert.equal(
    new Set(allBoards.map(({ walls }) => [...walls].sort((a, b) => a - b).join(","))).size,
    allBoards.length,
  );

  for (const { name, walls } of allBoards) {
    const blocked = new Set(walls);
    assert.equal(blocked.size, walls.length, name);
    assert.ok(walls.length > 0 && walls.every((cell) => cells.includes(cell)), name);
    assert.ok(!blocked.has(0) && !blocked.has(90), name);
    assert.equal(flood(0, blocked).size, cells.length - blocked.size, name);
  }
});

test("every legal entrance has a default exit six tiles away with a safe route within 50 moves", () => {
  for (const [turn, { name, walls }] of allBoards.entries()) {
    const blocked = new Set(walls);
    for (const start of cells.filter((cell) => !blocked.has(cell))) {
      const label = `${name}, entry ${start}`;
      const exit = defaults(turn, start);
      const steps = flood(start, blocked).get(exit);
      assert.ok(distance(start, exit) >= 6, label);
      assert.ok(steps !== undefined && steps <= 50, label);
      assert.equal(defaults(turn, start), exit, label);
    }
  }
});
