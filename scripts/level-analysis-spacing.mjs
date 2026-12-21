// #3. Secondary finish-spacing diagnostics. Missing entrants never receive a fake clock.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const mean = (numbers) =>
  numbers.length ? numbers.reduce((a, b) => a + b, 0) / numbers.length : null;
const count = (list, test) => list.filter(test).length;

function gaps(racers) {
  const times = racers
    .map((p) => p.finish)
    .filter(Number.isInteger)
    .sort((a, b) => a - b);
  const steps = times.slice(1).map((at, i) => at - times[i]);
  const strict = steps.filter((g) => g > 0);
  return [
    steps[0],
    steps.length ? Math.min(...steps) : undefined,
    strict[0],
    strict.length ? Math.min(...strict) : undefined,
  ];
}

export function interval(changes) {
  if (!changes.length) return null;
  let seed = 0x3210dcba;
  const means = Array.from({ length: 2500 }, () =>
    mean(
      changes.map(() => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return changes[Math.floor((seed / 2 ** 32) * changes.length)];
      }),
    ),
  ).sort((a, b) => a - b);
  return {
    delta: mean(changes),
    lower: means[62],
    upper: means[2437],
    up: count(changes, (n) => n > 0),
    down: count(changes, (n) => n < 0),
  };
}

export function spacing(pairs) {
  const observations = pairs.map(({ seats, id }) => {
    assert.equal(seats.length, 6);
    return { profile: id[0], a: gaps(seats.map((s) => s.a)), b: gaps(seats.map((s) => s.b)) };
  });
  const rooms = Object.groupBy(observations, (r) => r.profile);
  assert(Object.values(rooms).every((r) => r.length === 12));
  const result = { rooms: Object.keys(rooms).length, races: observations.length };
  for (const [i, key] of ["firstSecond", "closest", "firstStrict", "closestStrict"].entries()) {
    const valid = (r) => r.a[i] !== undefined && r.b[i] !== undefined;
    const matched = observations.filter(valid);
    const groups = Object.values(Object.groupBy(matched, (r) => r.profile));
    const averages = (side) => groups.map((g) => mean(g.map((r) => r[side][i])));
    const before = averages("a"),
      after = averages("b");
    result[key] = {
      matchedRooms: groups.length,
      matchedRaces: matched.length,
      before: count(observations, (r) => r.a[i] !== undefined),
      after: count(observations, (r) => r.b[i] !== undefined),
      newPairs: count(observations, (r) => r.a[i] === undefined && r.b[i] !== undefined),
      lostPairs: count(observations, (r) => r.a[i] !== undefined && r.b[i] === undefined),
      beforeMatchedTicks: mean(before),
      afterMatchedTicks: mean(after),
      pairedTicks: interval(after.map((v, j) => v - before[j])),
    };
  }
  return result;
}

if (import.meta.main) {
  const out = process.argv[2],
    reports = {};
  for (const seconds of [45, 120]) {
    const read = (ext) => readFileSync(join(out, seconds + "-supplies.json" + ext));
    const bytes = read(".gz"),
      summary = JSON.parse(read(""));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), summary.rowsSha256);
    reports[seconds] = spacing(JSON.parse(gunzipSync(bytes)));
    assert.equal(reports[seconds].races * 6, summary.summary.starts);
  }
  console.log(JSON.stringify(reports, null, 2));
}
