import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
const [root, out] = process.argv.slice(2);
const get = (...path) => readFileSync(join(root, ...path));
const sha = (b) => createHash("sha256").update(b).digest("hex");
const log = get("qa", "initial-02", "control", "48116.json.gz");
const raw = JSON.parse(gunzipSync(log));
const { observed: last } = raw;
assert.deepEqual(raw.errors, []);
assert.equal(raw.lastClock, "Untimed");
assert.equal(raw.completed.length, 4);
assert.deepEqual(last.priorTotals, raw.completed.at(-1).totals);
assert(last.active && last.ticks === 14400);
const compare = {};
for (const folder of [
  "initial-01/candidate-1d54414-fresh",
  "initial-02/control-regression",
]) {
  const bytes = get(folder, "48116.json.gz");
  const { rows } = JSON.parse(gunzipSync(bytes));
  const result = {
    sha: sha(bytes),
    accepted: 0,
    placementChecks: 0,
    finishChecks: 0,
    scoredRounds: 0,
  };
  compare[folder] = result;
  assert.equal(rows.length, 5);
  for (const [index, live] of [...raw.completed, last].entries()) {
    const r = rows[index];
    for (const key of ["maker", "room", "profile", "hash", "wpm"])
      assert.deepEqual(live[key], r[key]);
    assert.deepEqual(
      live.start,
      Array(6).fill([
        { x: 135, y: 294 },
        { x: 0, y: 0 },
      ]),
    );
    assert.deepEqual(
      live.finish,
      r.racers.map((p) => p.finish),
    );
    result.finishChecks += 6;
    if (live.completed) {
      assert.deepEqual(live.scores, r.scores);
      assert.deepEqual(live.totals, r.totals);
      result.scoredRounds++;
    } else {
      assert(
        r.censored &&
          r.scores === null &&
          r.totals === null &&
          r.ticks === live.ticks,
      );
      assert.deepEqual(
        live.held.map((items) => items.length),
        r.racers.map((p) => p.assists),
      );
    }
    const submitted = r.draws
      .filter((d) => d.accepted)
      .sort((a, b) => a.submitted - b.submitted || a.seat - b.seat);
    assert.equal(submitted.length, live.accepted.length);
    for (const d of submitted) {
      const v = live.accepted.find(
        (e) => e.owner === d.seat && e.tick === d.submitted,
      );
      assert(v);
      result.accepted++;
      if (!d.placed) continue;
      result.placementChecks++;
      const { name, x, y, w, h } = d.placed;
      assert.deepEqual([v.name, v.at.x, v.at.y, v.w, v.h], [name, x, y, w, h]);
      if (v.positions)
        assert.deepEqual(
          v.positions.map(([p, g]) => [p.x, p.y, g]),
          d.pressure,
        );
    }
  }
}
const plank = last.accepted.find((v) => v.name === "fixed plank");
assert.equal(plank.at.x - plank.w / 2, plank.positions[5][0].x + 14);
const contact = (t, name) => t[9].some((e) => e[0] === name && e[6] > 0);
const samples = last.observations.map((rows, i) => {
  const first = rows.find((t) => contact(t, plank.name));
  if (!first) return null;
  const seat = i + 1;
  const show = (row) => [
    ...row.slice(0, 9),
    row[9].filter((e) => e[6] > 0).map((e) => [e[0] ?? "bank", e[6]]),
  ];
  const firstTick = rows.indexOf(first);
  const trace = {
    seat,
    first: show(first),
    next: show(rows[firstTick + 1]),
    afterSix: show(rows[firstTick + 6]),
  };
  if (last.finish[i] === null) {
    const sustained = rows.filter((t) => t[0] >= 1200 && t[0] % 600 === 0);
    assert.equal(sustained.length, 23);
    for (const t of sustained) {
      assert(contact(t, plank.name) && contact(t, null));
      assert(t[1] > 342 && t[1] < 342.1 && t[2] > 296 && t[2] < 296.2);
      assert.deepEqual(t.slice(5, 9), [0, 1, false, null]);
    }
    trace.sustained = sustained.length;
    trace.last = show(sustained.at(-1));
  }
  return trace;
});
// Compare prior, negative and positive diagnoses without altering any input.
const edgeChecks = {};
for (const arm of ["control-ray", "cap1-ray", "cap4-ray", "freight-long"]) {
  const file = get("initial-02", arm, "48116.json.gz");
  const r = JSON.parse(gunzipSync(file)).rows[4];
  const build = r.draws.find((d) => d.placed?.name === "fixed plank");
  assert.equal(build.submitted, 306);
  const edges = [0, 3, 4].map((seat) => {
    const p = r.racers[seat];
    const records = p.inlet.filter((f) => Math.abs(f[0] - p.nearTick) <= 12);
    assert(records.length >= 12 && !records.some((f) => f[7]));
    const hit = records.find((f) => f[0] >= p.nearTick && f[8] !== null);
    if (arm === "freight-long") {
      assert(
        hit && hit[0] === p.nearTick && Math.abs(hit[2] + hit[8] - 304) < 0.01,
      );
    } else if (arm === "cap4-ray") {
      assert(
        hit &&
          hit[0] === p.nearTick + 5 &&
          Math.abs(hit[2] + hit[8] - 320) < 0.01,
      );
    } else assert(!hit);
    return [
      seat + 1,
      p.nearTick,
      p.farTick ?? null,
      hit ? [hit[0], hit[1], hit[2], hit[8]] : null,
    ];
  });
  edgeChecks[arm] = {
    sha: sha(file),
    left: build.placed.x - build.placed.w / 2,
    edges,
    finish: r.racers.map((p) => p.finish),
  };
}
const receipt = {
  edgeColumns: ["seat", "nearTick", "farTick", "hit[tick,x,y,distance]"],
  edgeChecks,
  revision: raw.revision,
  src: raw.src,
  nativeLog: sha(log),
  image: sha(get("qa", "initial-02", "control", "48116.png")),
  room: raw.room,
  clock: raw.lastClock,
  compare,
  finish: last.finish,
  priorTotals: last.priorTotals,
  cards: raw.cards,
  plank,
  columns: [
    "tick",
    "x",
    "y",
    "vx",
    "vy",
    "grace",
    "direction",
    "jump",
    "rayTOI",
    "solverPairs",
  ],
  samples,
};
writeFileSync(out, JSON.stringify(receipt, null, 2) + "\n");
console.log(compare);
