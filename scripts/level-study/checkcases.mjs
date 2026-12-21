// Compare the control replays at matching deadlines. Each six-turn match may
// have more than one observation point. Count each unique match once.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { verify } from "./analysis.mjs";

const [before, after, result, study = "mill"] = process.argv.slice(2);
assert(["mill", "supply"].includes(study));
const read = (dir, file) => JSON.parse(readFileSync(join(dir, file), "utf8"));
const arms = [before, after].map((dir) => {
  assert.equal(read(dir, "checks.json").complete, true);
  const { revision, sourceTree, tasks, summaries, results } = read(dir, "results.json");
  const checked = {};
  for (const name of tasks.filter((t) => t.endsWith("control"))) {
    const file = readFileSync(join(dir, name + ".json.gz"));
    assert.equal(createHash("sha256").update(file).digest("hex"), summaries[name].sha256);
    const { task, seconds, all } = JSON.parse(gunzipSync(file));
    verify(all, task, 120 * seconds);
    const key = [task.profile, task.arm, task.block, seconds].join("-");
    const turns = all.map((r) => ({
      schedule: [r.hash, r.maker, r.wpm, r.policies, r.assigned],
      finish: r.racers.map((p) => p.finish),
      points: r.scores,
      totals: r.totals,
      assists: r.racers.map((p) => p.assists),
      roof: r.racers.map((p) => p.roof?.credits),
    }));
    if (checked[key]) assert.deepEqual(checked[key], turns);
    checked[key] = turns;
  }
  return { revision, sourceTree, checked, results };
});
const gained = [],
  lost = [],
  held = [];
const [a, b] = arms;
assert.deepEqual(Object.keys(a.checked), Object.keys(b.checked));
for (const [key, rows] of Object.entries(a.checked)) {
  for (const [maker, old] of rows.entries()) {
    const next = b.checked[key][maker];
    assert.deepEqual(old.schedule, next.schedule);
    for (const [seat, tick] of old.finish.entries()) {
      const now = next.finish[seat],
        id = [key, maker, seat, tick, now];
      if (tick === null && now !== null) gained.push(id);
      if (tick !== null && now === null) lost.push(id);
      if (tick !== null && now !== null) held.push(id);
    }
  }
}
const summary = {
  matches: Object.keys(a.checked).length,
  pairedFinishers: held.length,
  gained,
  lost,
};
writeFileSync(result, JSON.stringify({ summary, arms }, null, 2) + "\n", { flag: "wx" });
console.log(summary);
assert.deepEqual(lost, []);
for (const [key, maker, seat] of [
  ["187409-cross1-0-45", 1, 0],
  ["41795-cross1-0-45", 1, 0],
  ["165103-base-0-120", 5, 1],
  ["243839-base-0-45", 1, 5],
  ["80849-base-1-45", 3, 4],
  ["243839-base-0-120", 1, 5],
  ["80849-base-1-120", 3, 4],
]) {
  assert.ok(b.checked[key][maker].finish[seat]);
}
for (const timer of [45, 120]) {
  const turns = [0, 1].flatMap((block) => b.checked["103175-base-" + block + "-" + timer]);
  // The signed second study specifically targets the first study's exception.
  const recovered = study === "supply";
  assert.ok(turns[6].finish.every((t) => (t !== null) === recovered));
  assert.equal(turns.filter((r) => r.finish.some((t) => t !== null)).length, recovered ? 12 : 11);
}
