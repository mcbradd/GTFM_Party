import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

// Preserve the original subprocess initialization order.

import { execFileSync } from "node:child_process";

const [out, panel, first, second] = process.argv.slice(2);
const sha = (s) => createHash("sha256").update(s).digest("hex");
const file = readFileSync(join(out, "observed/demo.json"));
const live = JSON.parse(file);
assert.equal(live.room, Number(live.rounds[0].layout[0]) / 6);
const manifest = JSON.parse(readFileSync(join(panel, "manifest.json")));
const tree = execFileSync("git", ["rev-parse", live.revision.sha + ":src"], {
  encoding: "utf8",
}).trim();
assert.equal(tree, manifest.src);
assert.equal(manifest.arm, "control");
const bytes = readFileSync(join(panel, live.room + ".json.gz"));
const rows = JSON.parse(gunzipSync(bytes)).rows;
assert.equal(rows.length, 6);
assert.deepEqual(live.errors, []);
for (const [maker, row] of rows.entries()) {
  const ref = live.rounds[maker];
  assert.equal(ref.maker, row.maker);
  assert.equal(row.room, live.room);
  assert.equal(row.hash, ref.hash);
  assert(!row.censored);
  assert.deepEqual(
    row.racers.map((r) => r.finish),
    ref.finishes,
  );
  assert.deepEqual(row.scores, ref.points);
  assert.deepEqual(row.totals, ref.totals);
  if (maker) assert(ref.ready - live.rounds[maker - 1].result >= 3600);
}
const hashes = {};
for (const room of manifest.rooms) {
  const name = room + ".json.gz",
    original = readFileSync(join(panel, name));
  hashes[room] = sha(original);
  for (const dir of [first, second]) assert.equal(sha(readFileSync(join(dir, name))), hashes[room]);
}
const report = {
  tree,
  observer: manifest.revision,
  production: sha(file),
  draw: live.room,
  rounds: rows.length,
  finishTicks: 36,
  latest: Math.max(...rows.flatMap((r) => r.racers.map((v) => v.finish))),
  repeatMatches: hashes,
};
writeFileSync(join(out, "parity.json"), JSON.stringify(report, null, 2));
console.log(report);
