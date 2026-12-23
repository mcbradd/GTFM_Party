// #3. Unchanged Demo rooms, independent of boot order and host timing.
import { readFileSync } from "node:fs";

// Rank the eligible rooms.

import { createHash } from "node:crypto";

// Validate the sample.

import assert from "node:assert/strict";

const historical = JSON.parse(
  readFileSync(new URL("../docs/level-design/initial-01/excluded.json", import.meta.url)),
);
export function draw(stage, start = 0, blocks = 3, extra = []) {
  assert(stage === "discovery" || stage === "fresh");
  assert(Number.isInteger(start) && start >= 0 && Number.isInteger(blocks) && blocks >= 1);
  const training = stage === "discovery";
  const first = training ? 0 : 32768,
    last = training ? 32768 : 49152;
  const exclude = new Set([...historical, ...extra]);
  const salt = training ? 2943787997 : 3289488020;
  const rank = (k) =>
    createHash("sha256")
      .update("GTFM_Party #3 Demo " + salt + " " + k)
      .digest("hex");
  const groups = Array.from({ length: 7 }, () => []);
  for (let room = first; room < last; room++)
    if (!exclude.has(room)) groups[room % 7].push([rank(room), room]);
  for (const group of groups) group.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const rooms = [];
  for (let b = start; b < start + blocks; b++) {
    const row = groups.map((g) => g[b][1]);
    rooms.push(...row.sort((a, b) => (rank("order " + a) < rank("order " + b) ? -1 : 1)));
  }
  assert.equal(new Set(rooms).size, blocks * 7);
  return rooms;
}
if (import.meta.main) {
  const [stage, start = 0, blocks = 3, ...excluded] = process.argv.slice(2);
  console.log(
    JSON.stringify({ [stage]: draw(stage, Number(start), Number(blocks), excluded.map(Number)) }),
  );
}
