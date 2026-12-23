import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const git = (p) => execFileSync("git", ["show", "e96494ff:" + p], { maxBuffer: 30e6 });
const excluded = new Set(JSON.parse(git("docs/level-design/terrain-04/excluded.json")));
const prior = JSON.parse(git("docs/level-design/terrain-03/prior-rooms.json"));
for (const n of prior) assert(excluded.has(n), "prior " + n);
for (const f of ["study", "diagnostic-v11", "contact-v11"]) {
  const groups = JSON.parse(
    gunzipSync(git("docs/level-design/terrain-03/evidence/" + f + ".receipts.json.gz")),
  );
  for (const g of Object.values(groups))
    for (const n of g.manifest.rooms) assert(excluded.has(n), "receipt " + n);
}
let files = 0,
  missing = [];
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else {
      const m = /^(\d+)\.jsonl?(?:\.gz)?$/.exec(e.name);
      if (!m) continue;
      files++;
      const n = Number(m[1]);
      for (const v of [n, Math.floor(n / 6)])
        if (v < 65536 && !excluded.has(v)) missing.push([p, v]);
    }
  }
}
const root = "C:/Projects/GTFM-level-evidence";
for (const e of readdirSync(root, { withFileTypes: true }))
  if (
    e.isDirectory() &&
    /^(initial-|loop-|pilot-|terrain-|qa$|release-)/.test(e.name) &&
    !e.name.startsWith("terrain-04")
  )
    walk(join(root, e.name));
const rank = (n) =>
  createHash("sha256")
    .update("GTFM_Party terrain-04 discovery " + n)
    .digest("hex");
const groups = Array.from({ length: 7 }, () => []);
for (let n = 0; n < 32768; n++) if (!excluded.has(n)) groups[n % 7].push(n);
for (const g of groups) g.sort((a, b) => rank(a).localeCompare(rank(b)) || a - b);
const rooms = [];
for (let i = 0; i < 3; i++)
  rooms.push(
    ...groups
      .map((g) => g[i])
      .sort((a, b) => rank("order " + a).localeCompare(rank("order " + b)) || a - b),
  );
assert.equal(new Set(rooms).size, 21);
assert.equal(new Set(rooms.map((n) => n % 7)).size, 7);
console.log(
  JSON.stringify({
    excluded: excluded.size,
    prior: prior.length,
    historicalFiles: files,
    missing: missing.slice(0, 20),
    missingCount: missing.length,
    discovery: rooms,
  }),
);
