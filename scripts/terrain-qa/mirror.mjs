import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Preserve the original import order when resolving archived room traces.

import { join } from "node:path";

const [root, out] = process.argv.slice(2);
const read = (arm) => JSON.parse(gunzipSync(readFileSync(join(root, arm, "15318.json.gz"))));
const result = [];
for (const [base, probe] of [
  ["controlPath", "controlTarget"],
  ["mirrorPath", "mirrorTarget"],
]) {
  const a = read(base),
    b = read(probe);
  assert.equal(a.rows.length, b.rows.length);
  for (const [i, r] of a.rows.entries()) {
    const s = b.rows[i];
    assert.equal(r.ticks, s.ticks);
    assert.deepEqual(
      r.racers.map((p) => p.finish),
      s.racers.map((p) => p.finish),
    );
    assert.deepEqual(r.draws, s.draws);
    assert.deepEqual(r.geometry, s.geometry);
  }
  const last = b.rows.at(-1);
  result.push({
    base,
    probe,
    turn: last.turn,
    ticks: last.ticks,
    censored: last.censored,
    samples: last.racers.flatMap((p, i) =>
      p.finish == null ? [{ seat: i + 1, tail: p.targets.slice(-3) }] : [],
    ),
  });
}
writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
