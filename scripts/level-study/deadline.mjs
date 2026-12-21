// Compare the same completed baseline races using two real lobby deadlines.
// No new races or extra clock credit come from this report.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { verify } from "./analysis.mjs";

function evidence(dir) {
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
  const events = readFileSync(join(dir, "events.jsonl"), "utf8").trim().split("\n");
  // An ongoing discovery run can append new records during this comparison.
  const levels = events
    .filter((line) => line.startsWith('{"type":"level-complete"') && line.endsWith("}"))
    .map(JSON.parse);
  function races({ profile, sha256 }) {
    const data = readFileSync(join(dir, "levels", `${profile}.jsonl.gz`));
    assert.equal(createHash("sha256").update(data).digest("hex"), sha256);
    const records = gunzipSync(data).toString("utf8").trim().split("\n").map(JSON.parse);
    const base = records.filter((r) => r.arm === "base").sort((a, b) => a.block - b.block);
    assert.deepEqual(
      base.map((r) => r.block),
      [0, 1],
    );
    return base.flatMap((task) => {
      assert.equal(task.profile, profile);
      verify(task.rows, task, manifest.seconds * 120);
      return task.rows;
    });
  }
  return { manifest, levels, races, complete: events.at(-1).startsWith('{"type":"complete"') };
}

const [a, b] = process.argv.slice(2).map(evidence);
assert.equal(a.manifest.sourceTree, b.manifest.sourceTree);
assert.deepEqual(a.manifest.scripts, b.manifest.scripts);
assert.ok(b.complete, "Wait for the extended panel to finish");
assert.ok(a.manifest.seconds < b.manifest.seconds && b.manifest.args.baseline);
const deadline = a.manifest.seconds * 120;
const count = b.levels.length;
assert.ok(count > 0);
assert.deepEqual(
  a.levels.slice(0, count).map((r) => r.profile),
  b.levels.map((r) => r.profile),
);
const groups = {};
function tally(group, p, q) {
  groups[group] ??= { starts: 0, finished: 0, late: 0, stillMissing: 0, latestTick: 0 };
  const r = groups[group];
  r.starts++;
  if (p.finish !== null) r.finished++;
  else if (q.finish !== null) r.late++;
  else r.stillMissing++;
  r.latestTick = Math.max(r.latestTick, q.finish ?? 0);
}
const layouts = Array(6).fill(0);
let races = 0,
  draws = 0,
  launches = 0;
const misses = [];
for (const [i, level] of b.levels.entries()) {
  const earlier = a.races(a.levels[i]),
    later = b.races(level);
  layouts[level.layout]++;
  for (const [j, r] of earlier.entries()) {
    const t = later[j];
    for (const key of ["room", "profile", "hash", "policies", "maker", "wpm", "left", "right"])
      assert.deepEqual(r[key], t[key]);
    const drafts = t.draws
      .filter((d) => d.tick < deadline)
      .map((d) => {
        if (d.submitted >= deadline) {
          delete d.submitted;
          delete d.accepted;
        }
        return d;
      });
    assert.deepEqual(r.draws, drafts);
    draws += drafts.length;
    for (const [seat, p] of r.racers.entries()) {
      const q = t.racers[seat];
      assert.equal(p.finish, q.finish !== null && q.finish <= deadline ? q.finish : null);
      assert.deepEqual(
        p.route,
        q.route.filter(([tick]) => tick <= deadline),
      );
      launches += p.route.length;
      const wpm = r.wpm[seat];
      tally("all", p, q);
      tally(wpm < 30 ? "under30" : "atLeast30", p, q);
      if (seat === r.maker) tally("maker", p, q);
      if (p.finish === null) {
        tally(`pending_${p.missed}`, p, q);
        if (q.finish === null)
          misses.push({
            profile: r.profile,
            block: Math.floor(j / 6),
            maker: r.maker,
            seat,
            wpm,
            at: q.at,
            reason: q.missed,
          });
      }
    }
    races++;
  }
}
console.log(
  JSON.stringify(
    {
      sourceTree: a.manifest.sourceTree,
      seconds: [a.manifest.seconds, b.manifest.seconds],
      levels: count,
      layouts,
      races,
      draws,
      launches,
      groups,
      misses,
    },
    null,
    2,
  ),
);
