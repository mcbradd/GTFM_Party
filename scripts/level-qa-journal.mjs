// node scripts/level-qa-journal.mjs STUDY RECEIPT.json [--hour]
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [dir, dest] = process.argv.slice(2);
const sha = (data) => createHash("sha256").update(data).digest("hex");
const raw = (path) => readFileSync(join(dir, path));
const lines = (bytes) =>
  bytes
    .toString()
    .trim()
    .split(/\r?\n/)
    .map((s) => JSON.parse(s));
const manifest = JSON.parse(raw("manifest.json"));
const events = lines(raw("events.jsonl"));
const report = {
  revision: manifest.revision,
  manifest: sha(raw("manifest.json")),
  journal: sha(raw("events.jsonl")),
  levels: 0,
  hypotheses: 0,
  arms: {},
  activeMs: 0,
};
const limit = manifest.seconds * 120;
assert(dir && dest);
const hour = process.argv.includes("--hour");
if (hour) assert(manifest.activeTargetMs >= 3600000);
report.hourRequired = hour;
const cases = new Map();
for (const event of events) {
  if (event.type === "complete") break;
  assert(event.profile >= 0);
  const arr = cases.get(event.profile) ?? [];
  arr.push(event);
  cases.set(event.profile, arr);
}
const done = events.at(-1);
assert.equal(done.type, "complete");
assert.equal(events.filter((e) => e.type === "complete").length, 1);
assert(!events.some((e) => e.type === "error"));
let lastEnd = 0,
  n = 0;
const rooms = new Set();
for (const [profile, ev] of cases) {
  const complete = ev.at(-1);
  assert.equal(ev[0].type, "level");
  assert.equal(complete.type, "level-complete");
  assert.equal(ev[0].room, Math.floor(profile / 6));
  assert.equal(ev[0].layout, profile % 6);
  assert(!rooms.has(ev[0].room));
  rooms.add(ev[0].room);
  const gz = raw(`levels/${profile}.jsonl.gz`);
  assert.equal(sha(gz), complete.sha256);
  const matches = lines(gunzipSync(gz));
  const arms = ev.filter((e) => e.type === "observation").map((e) => e.arm);
  assert.equal(arms[0], "base");
  const baseline = matches.find((x) => x.arm === "base");
  const marked = ev.filter((e) => e.type === "hypothesis" || e.type === "ascent-hypothesis");
  assert.deepEqual(arms.toSorted(), ["base", ...marked.flatMap((h) => h.tests)].toSorted());
  assert.deepEqual(
    matches.map((m) => [m.arm, m.block]).sort(),
    arms
      .flatMap((a) => [
        [a, 0],
        [a, 1],
      ])
      .sort(),
  );
  const hypo = marked;
  const hyp = hypo.at(-1);
  report.hypotheses += hypo.length;
  for (const h of hypo) {
    const v = ev.find((e) => e.type === h.type.replace("hypothesis", "verdict"));
    assert(v);
    assert(Date.parse(v.at) >= Date.parse(h.at));
  }
  const rowsByArm = new Map(),
    time = [];
  for (const m of matches) {
    const rows = rowsByArm.get(m.arm) ?? [];
    assert.equal(m.profile, profile);
    assert.equal(m.rows.length, 6);
    const expected = JSON.parse(decodeURIComponent(baseline.rows[0].hash.slice(8)));
    if (m.bag) expected[2].push(["climbing chalk", m.bag, 305]);
    assert.deepEqual(JSON.parse(decodeURIComponent(m.rows[0].hash.slice(8))), expected);
    for (const [k, v] of Object.entries(manifest.arms[m.arm])) assert.equal(m[k], v);
    const total = Array(6).fill(0);
    report.arms[m.arm] ??= {
      races: 0,
      finish: 0,
      miss: 0,
      ties: 0,
      credited: 0,
      accepted: 0,
      draws: 0,
      launchUsed: 0,
      launchAssigned: 0,
      chalk5plusFinishes: 0,
      makerFinish: 0,
    };
    const arm = report.arms[m.arm];
    for (const [i, r] of m.rows.entries()) {
      n++;
      arm.races++;
      assert.equal(r.profile, profile);
      assert.equal(r.maker, i);
      assert.equal(r.room, ev[0].room);
      assert.equal(r.racers.length, 6);
      assert.deepEqual(r.wpm, matches[0].rows[0].wpm);
      assert.equal(r.hash, m.rows[0].hash);
      assert.equal(JSON.parse(decodeURIComponent(r.hash.slice(8)))[0], profile);
      assert.deepEqual(r.policies.toSorted(), [0, 1, 2, 3, 4, 5]);
      assert.equal(r.right - r.left, m.width ?? 610 + 30 * ((profile * 137 + r.room) % 7));
      assert(r.ticks <= limit);
      if (r.racers.some((p) => p.finish === null)) assert.equal(r.ticks, limit);
      if (r.racers[i].finish !== null) arm.makerFinish++;
      for (const [seat, p] of r.racers.entries()) {
        const t = p.finish;
        if (t === null) arm.miss++;
        else {
          arm.finish++;
          assert(p.assists >= 3);
          assert(t > 0 && t <= r.ticks && Number.isInteger(t));
          if (p.chalk >= 5) arm.chalk5plusFinishes++;
        }
        let beaten = 0;
        for (const [j, q] of r.racers.entries()) {
          if (t !== null && (q.finish === null || q.finish > t)) beaten++;
          if (t !== null && j < seat && q.finish === t) arm.ties++;
        }
        const score = beaten + (seat === i ? (t === null ? -5 : 1) : 0);
        total[seat] += score;
        assert.equal(r.scores[seat], score);
        assert.equal(r.totals[seat], total[seat]);
        if (m.kits) {
          arm.launchAssigned++;
          if (p.route[0]?.[5] === r.assigned[seat]) arm.launchUsed++;
        }
        const word = manifest.openings[r.policies[seat]];
        if (p.built[0] === word) arm.accepted++;
        if (p.used.includes(word)) arm.credited++;
        const draws = r.draws.filter((d) => d.seat === seat);
        assert.equal(draws.filter((d) => d.accepted).length, p.built.length);
        arm.draws += draws.length;
        for (const d of draws) {
          assert.equal(d.tick % 6, 0);
          if (d.submitted !== undefined) assert.equal(d.submitted, 6 * Math.ceil(d.due / 6));
        }
      }
      rows.push(r);
      for (const [start, end] of r.intervals) {
        assert(end >= start);
        assert(start >= Date.parse(ev[0].at) - 10);
        assert(end <= Date.parse(complete.at) + 10);
        if (m.arm !== "base") {
          assert(hyp);
          assert(hypo.some((h) => h.tests.includes(m.arm)));
          assert(start >= Date.parse(hyp.at) - 10);
          assert(
            end <= Date.parse(ev.find((e) => e.type === "observation" && e.arm === m.arm).at) + 10,
          );
        }
        if (hyp && m.arm === "base") assert(end <= Date.parse(hypo[0].at) + 10);
        time.push([start, end]);
      }
    }
    rowsByArm.set(m.arm, rows);
  }
  const before = report.activeMs;
  assert(time.length > 0);
  assert(Math.min(...time.map(([a]) => a)) >= lastEnd);
  for (const [a, b] of time.sort((x, y) => x[0] - y[0])) {
    if (b > lastEnd) report.activeMs += b - Math.max(a, lastEnd);
    lastEnd = Math.max(lastEnd, b);
  }
  assert(Math.abs(complete.levelMs - (report.activeMs - before)) < 0.01);
  for (const [arm, rows] of rowsByArm) {
    assert.equal(rows.length, 12);
    if (arm.startsWith("cross")) {
      for (const kit of rows[0].assigned) {
        assert.deepEqual(
          rows.map((r) => r.assigned.indexOf(kit)).toSorted(),
          [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
        );
        assert.deepEqual(
          rows.map((r) => r.policies[r.assigned.indexOf(kit)]).toSorted(),
          [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
        );
        assert.equal(rows.filter((r) => r.assigned[r.maker] === kit).length, 2);
      }
    }
    for (let j = 0; j < 6; j++) {
      assert.deepEqual(
        rows.map((r) => r.policies.indexOf(j)).toSorted(),
        [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
      );
      assert.equal(rows.filter((r) => r.policies[r.maker] === j).length, 2);
    }
  }
  report.levels++;
}
assert.equal(report.levels, done.count);
assert.equal(n, done.races);
report.races = n;
assert(Math.abs(done.activeMs - report.activeMs) < 0.01);
assert(report.activeMs >= manifest.activeTargetMs);
assert(Date.parse(done.at) - Date.parse(manifest.start) >= report.activeMs);
writeFileSync(dest, JSON.stringify(report, null, 2));
console.log(report);
