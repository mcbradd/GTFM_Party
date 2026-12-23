import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Keep the draw subprocess after the historical file imports.

import { execFileSync } from "node:child_process";

const [root, out] = process.argv.slice(2),
  prior = new Set(JSON.parse(readFileSync("docs/level-design/terrain-03/prior-rooms.json")));
const draw = JSON.parse(
  execFileSync(
    process.execPath,
    ["scripts/level-study/terrain03-draw.mjs", "discovery", "0", "6"],
    { encoding: "utf8" },
  ),
).discovery;
let files = 0;
const missing = [];
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (!e.name.startsWith("terrain-03")) walk(p);
      continue;
    }
    const m = /^(\d+)\.json(?:\.gz)?$/.exec(e.name);
    if (!m) continue;
    files++;
    const n = +m[1];
    for (const room of new Set([n, Math.floor(n / 6)]))
      if (room < 65536 && !prior.has(room)) missing.push([room, p]);
  }
}
for (const e of readdirSync(root, { withFileTypes: true }))
  if (
    e.isDirectory() &&
    /^(initial-|loop-|pilot-|terrain-|qa$|release-)/.test(e.name) &&
    !e.name.startsWith("terrain-03")
  )
    walk(join(root, e.name));
assert.equal(draw.length, 42);
assert.equal(new Set(draw).size, 42);
for (let b = 0; b < 6; b++)
  assert.equal(new Set(draw.slice(b * 7, b * 7 + 7).map((n) => n % 7)).size, 7);
const overlap = draw.filter((n) => prior.has(n));
writeFileSync(
  out,
  JSON.stringify(
    {
      priorCount: prior.size,
      filesChecked: files,
      missingCount: missing.length,
      missingExamples: missing.slice(0, 5),
      draw,
      overlap,
    },
    null,
    2,
  ) + "\n",
);
assert.deepEqual(overlap, []);
assert.deepEqual(missing, []);
