// Validate Initial 02 signed gates. Compare only untouched Demo controls on frozen sources.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { comparison, panel } from "./level-accept-inlet.mjs";
import { archive } from "./level-analysis-demo.mjs";
import { draw } from "./level-analysis-demo-draw.mjs";

const [root, out] = process.argv.slice(2);
const src = {
  6: "fe5c0c5bf6017ae9e4efaf0c8a2922bff2fc5004",
  7: "6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95",
  8: "051a0e8216a733550eefba8738e053962584c6a7",
};
const bytes = (dir, name) => readFileSync(join(root, dir, name));
const rows = (dir, room) => JSON.parse(gunzipSync(bytes(dir, `${room}.json.gz`))).rows;
const hash = (b) => createHash("sha256").update(b).digest("hex");
const receipts = {},
  extended = [],
  parity = {},
  traces = [],
  reservations = [],
  episodes = [];
const names = { discovery: "", stress: "-extra", diagnostic: "-regression" };
const _count = (a, f) => a.filter(f).length;
const sum = (a, f) => a.reduce((s, v) => s + f(v), 0);
const sets = {
  discovery: draw("discovery", 3, 3),
  stress: draw("discovery", 6, 6),
  diagnostic: [48116, 47611, 48012, 42812],
};
const raw = {},
  arms = {};
function record(dir, k, ids, limit = 14400, partial = false) {
  const manifest = JSON.parse(bytes(dir, "manifest.json"));
  assert.equal(manifest.src, src[k]);
  assert.equal(manifest.arm, "control");
  assert.equal(manifest.censor, limit);
  assert(manifest.shore && manifest.attribution);
  assert.deepEqual(manifest.rooms, ids);
  const log = bytes(dir, "events.jsonl").toString().trim().split("\n").map(JSON.parse);
  if (!partial) {
    const end = log.pop();
    assert(end.complete && end.rooms === ids.length && log.length === ids.length);
  }
  assert.equal(new Set(log.map((p) => p.room)).size, log.length);
  for (const e of log) {
    assert(ids.includes(e.room));
    assert.equal(hash(bytes(dir, `${e.room}.json.gz`)), e.sha256);
  }
  receipts[dir] = { manifest, partial, log };
  return log;
}
function check(k, key, ids) {
  const dir = `v${k}-${key}${k === 7 && key === "fresh" ? "-replay" : ""}`;
  record(dir, k, ids);
  let verified = 0;
  const matches = panel(join(root, dir), ids, src[k], "control");
  for (const m of matches) {
    const current = rows(dir, m.room);
    if (key !== "fresh" && k !== 6) {
      const original = rows((k === 7 ? "control" : "freight") + names[key], m.room);
      const stripped = structuredClone(current);
      for (const r of stripped) {
        if (k === 8) {
          r.geometry.generation = 7;
          r.hash = r.hash.replace("#race=8.", "#race=7.");
        } else delete r.shore.walkEnd;
        for (const p of r.racers) delete p.inlet;
        for (const d of r.draws) delete d.attempt;
      }
      assert.deepEqual(stripped, original);
      verified += current.length;
    }
    for (const r of current) {
      for (const d of r.draws)
        if (d.submitted != null) {
          assert(d.attempt.position && Number.isFinite(d.attempt.position.x));
          if (!d.accepted) assert(d.attempt.reason);
        }
      raw[k][r.profile] = r;
    }
  }
  parity[dir] = verified;
  return matches;
}

function checkExtensions(k, key, ids) {
  const dir = `v${k}-${key}`;
  record(dir, k, ids, 57600);
  for (const id of ids) {
    const observed = rows(dir, id),
      r = observed.at(-1);
    assert(r.censored && r.ticks === 57600 && r.scores === null && r.totals === null);
    assert.deepEqual(
      r.racers.map((p) => p.finish),
      raw[k][r.profile].racers.map((p) => p.finish),
    );
    r.racers.forEach((p, i) => {
      const prefix = raw[k][r.profile].racers[i].samples;
      assert.deepEqual(p.samples?.slice(0, prefix?.length), prefix);
      if (p.finish) return;
      assert.equal(new Set(p.samples.slice(-70).map((v) => JSON.stringify(v.slice(1)))).size, 1);
      const failed = r.draws.filter((d) => d.seat === i && d.accepted === false);
      extended.push({
        k,
        id,
        turn: r.maker + 1,
        seat: i + 1,
        at: p.at,
        assist: p.assists,
        failed: failed.map((d) => [
          d.phrase,
          d.submitted,
          d.attempt.position,
          d.attempt.reason,
          d.attempt.options,
        ]),
        used: p.used,
      });
    });
  }
}

for (const k of [6, 7, 8]) {
  raw[k] = {};
  arms[k] = {};
  for (const [key, ids] of Object.entries(sets)) arms[k][key] = check(k, key, ids);
  arms[k].known = arms[k].discovery.concat(arms[k].stress);
  checkExtensions(k, "long", [
    17598,
    18536,
    ...(k === 8 ? [] : [48116]),
    47611,
    48012,
    ...(k === 6 ? [42812] : []),
  ]);
}
assert.equal(parity["v8-discovery"] + parity["v8-stress"] + parity["v8-diagnostic"], 393);
const rescue = raw[8][48116 * 6 + 4];
const plank = rescue.draws.find((d) => d.seat === 3 && d.submitted === 306);
assert(
  Math.abs(plank.placed.x - plank.placed.w / 2 - 356) < 1 &&
    Math.abs(plank.pressure[5][0] - 342) < 1,
);
assert.deepEqual(rescue.scores, [2, 0, 4, 1, 6, 3]);
assert.deepEqual(
  rescue.racers.map((p) => p.finish),
  [4422, 5994, 3698, 4800, 3684, 3858],
);
assert(raw[8][48116 * 6 + 5].totals);
for (const [i, t, contact] of [
  [0, 640, 675],
  [3, 394, 431],
  [4, 314, 349],
]) {
  const p = rescue.racers[i],
    steps = p.inlet.filter((v) => v[0] >= t && v[0] <= t + 12);
  assert(Math.abs(steps[0][1] - 338) < 1 && Math.abs(steps[0][8] - 24.9284) < 0.001);
  assert.equal(steps[1][5], 10);
  assert(steps.every((v) => !v[7]));
  assert.equal(p.supports.find((v) => v[0] === "fixed plank" && v[1] === 3)[2], contact);
  assert.equal(p.credits.find((v) => v[1].includes("plank"))?.[0], i === 3 ? 431 : undefined);
  traces.push({ seat: i + 1, steps, support: p.supports, credits: p.credits });
}

// Only after confirming the archived implementation parity, assess the independent runs.
const fresh = draw("fresh", 6, 6, [41119, 46812]);
for (const k of [6, 7, 8]) {
  arms[k].fresh = check(k, "fresh", fresh);
  checkExtensions(k, "fresh-long", k === 6 ? [42783, 40194, 34262, 36353] : [42783, 40194, 36353]);
}
for (const [dir, other, k] of [
  ["v7-fresh", "v7-fresh-replay", 7],
  ["v8-fresh-replay", "v8-fresh", 8],
]) {
  // A normal clean replay only needs the complete set under the measured primary directory.
  if (!readOptional(dir)) continue;
  for (const e of record(dir, k, fresh, 14400, k === 7))
    assert.equal(e.sha256, hash(bytes(other, `${e.room}.json.gz`)));
}
function readOptional(dir) {
  try {
    return bytes(dir, "manifest.json");
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
}
function auditSeats(key) {
  for (const m of arms[8][key])
    for (const r of m.races) {
      const old = raw[7][r.id],
        q = raw[8][r.id];
      if (!old) continue;
      for (const d of q.draws.filter((d) => d.accepted === false)) {
        const prior = old.draws.find(
          (v) => v.accepted && v.seat === d.seat && v.phrase === d.phrase,
        );
        if (!prior) continue;
        const f = d.attempt.tests?.[0],
          actor = {
            key,
            room: q.room,
            turn: r.turn + 1,
            seat: d.seat + 1,
            word: d.phrase,
            tick: d.submitted,
            prior: prior.submitted,
            pos: d.attempt.position,
            was: prior.attempt.position,
            reason: d.attempt.reason,
            options: d.attempt.options,
          };
        if (f && !f.cable && f.target.x === 500) {
          // The unchanged solver tests a 64-unit radius, requires 12 units of bearing and
          // reserves every racer's 28x48 box. A single body can exclude the whole interval.
          const covers = (y, max) =>
            f.bodies.flatMap((b, i) =>
              b && Math.abs(b.y - y) < 24 + f.h && b.x - 14 - f.w < 436 && b.x + 14 + f.w > max
                ? [i + 1]
                : [],
            );
          actor.originalHeight = covers(312, 564);
          actor.raisedHeight = covers(296, 340 + f.w - 12);
          actor.bodies = f.bodies;
          actor.halfWidth = f.w;
          assert(actor.originalHeight.length && actor.raisedHeight.length);
        }
        reservations.push(actor);
      }
      if (q.censored || old.censored) continue;
      for (const [i, p] of old.racers.entries()) {
        const t = q.racers[i],
          delay = t.finish - p.finish;
        const totals = (who) => who.draws.filter((v) => v.seat === i);
        const a = totals(old),
          b = totals(q);
        episodes.push({
          key,
          room: q.room,
          turn: r.turn + 1,
          seat: i + 1,
          wpm: q.wpm[i],
          delay,
          same: a.map((d) => d.phrase).join("/") === b.map((d) => d.phrase).join("/"),
          drafts: b.length - a.length,
          corrections: sum(b, (d) => d.corrections) - sum(a, (d) => d.corrections),
          typing: t.typing - p.typing,
          far: t.farTick - p.farTick,
          bank: t.bankTick - p.bankTick,
          mill: t.millTick - p.millTick,
          roof: t.roof.tick - p.roof.tick,
          beat: q.scores[i] - old.scores[i],
        });
      }
    }
}
function safeguards({ current: c, earlier: o }, independent) {
  const { before: a, after: b, matched: m } = c,
    N = b.opportunities;
  const classified = b.left + b.right;
  const launch = ["straight", "steering", "line"];
  const pace = (v) => v.starts > 0 && v.delayTicks <= 60 * v.starts;
  return {
    retain: (b.split - a.split) * 20 >= -N,
    improve: (b.split - o.before.split) * 20 >= N,
    both: classified > 0 && Math.min(b.left, b.right) * 5 >= classified,
    medians: ["firstMedian", "lastMedian"].every((k) => m.candidate[k] * 20 <= m.base[k] * 21),
    all: pace(c.starts),
    maker: pace(c.maker),
    slow: pace(c.slow),
    slowChanged: pace(c.slowChanged),
    water: [c.starts, c.changed].every((v) => v.wetDelta * 100 <= 3 * v.starts),
    waterTurns: [1, 5, 6].every((t) => c.byTurn[t].wetDelta * 20 <= c.byTurn[t].starts),
    denied: c.starts.rejectionOK,
    firsts: launch.every((k) => {
      const wins = b.families[k].wins;
      return wins * 10 >= b.wins - 1e-9 && wins * 3 <= b.wins * 2 + 1e-9;
    }),
    matched: launch.every((k) => {
      const g = c.originalGroups.family[k];
      return (g.before.close - g.after.close) * 20 <= g.before.starts;
    }),
    recurrence: independent ? c.d1.starts > 0 && !c.d1.exceeds : undefined,
    noNewLoss: c.unmatched.every((x) => !x.before?.some((v, i) => v && !x.after?.[i])),
  };
}
const reports = {};
for (const key of ["discovery", "stress", "diagnostic", "known", "fresh"]) {
  const assess = (k) => comparison(arms[k][key], arms[8][key], key !== "diagnostic");
  const current = assess(7),
    earlier = assess(6);
  delete earlier.alerts;
  reports[key] = { current, earlier };
  if (key !== "known") auditSeats(key);
}
const limits = { known: safeguards(reports.known, false), fresh: safeguards(reports.fresh, true) };
const x = reports.fresh.current,
  known = reports.known.current;
const primary =
  (x.after.inlet - x.before.inlet) * 20 >= x.after.opportunities &&
  x.intervals.inlet.lower > 0 &&
  known.after.inlet > known.before.inlet &&
  x.matched.inlet.priorCutoff > x.matched.inlet.before;
const failed = Object.values(limits).flatMap((g) =>
  Object.entries(g)
    .filter(([, ok]) => ok === false)
    .map(([k]) => k),
);
const rescueEvidence = {
  plank,
  points: rescue.scores,
  totals: raw[8][48116 * 6 + 5].totals,
  traces,
};
archive(
  {
    ...reports,
    receipts,
    detail: { episodes, extended, reservations, parity, rescueEvidence, primary, limits, failed },
  },
  out,
);
console.log({ primary, limits, failed });
