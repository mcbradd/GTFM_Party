import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Keep the draw subprocess after the historical file imports.

import { execFileSync } from "node:child_process";

const [evidence, out] = process.argv.slice(2);
const draw = JSON.parse(
  execFileSync(
    process.execPath,
    ["scripts/level-study/terrain02-draw.mjs", "discovery", "0", "3"],
    { encoding: "utf8" },
  ),
).discovery;
const seen = new Map();
let manifests = 0;
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "terrain-02") walk(path);
      continue;
    }
    if (e.name !== "manifest.json") continue;
    let m;
    try {
      m = JSON.parse(readFileSync(path, "utf8"));
    } catch {
      continue;
    }
    if (!Array.isArray(m.rooms)) continue;
    manifests++;
    for (const n of m.rooms) if (Number.isInteger(n)) seen.set(n, path);
  }
}
walk(evidence);
assert.equal(draw.length, 21);
assert.equal(new Set(draw).size, 21);
for (let block = 0; block < 3; block++)
  assert.equal(new Set(draw.slice(block * 7, block * 7 + 7).map((n) => n % 7)).size, 7);
const overlap = draw.filter((n) => seen.has(n)).map((n) => [n, seen.get(n)]);
writeFileSync(
  out,
  JSON.stringify({ draw, manifests, historicalRooms: seen.size, overlap }, null, 2) + "\n",
);
assert.deepEqual(overlap, []);
