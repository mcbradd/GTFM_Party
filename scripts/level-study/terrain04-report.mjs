import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, anchor, base, trial] = process.argv.slice(2);
assert(root && anchor && base && trial, "Pass raw root, live anchor, base and trial");
function load(group) {
  const dir = join(root, group),
    manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
  const events = readFileSync(join(dir, "events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert(events.at(-1).complete);
  const rooms = new Map();
  for (const n of manifest.rooms) {
    const raw = JSON.parse(gunzipSync(readFileSync(join(dir, n + ".json.gz"))));
    assert.equal(raw.room, n);
    for (const r of raw.rows) {
      assert.deepEqual(r.openingState, {
        props: 0,
        parcel: false,
        switch: false,
        snacks: 0,
        builds: [0, 0, 0, 0, 0, 0],
      });
      assert.equal(r.racers.length, 6);
    }
    rooms.set(n, raw.rows);
  }
  assert.equal(rooms.size, manifest.rooms.length);
  return rooms;
}
const live = load(anchor),
  a = load(base),
  b = load(trial);
const ids = [...live.keys()].sort((x, y) => x - y);
for (const g of [a, b])
  assert.deepEqual(
    [...g.keys()].sort((x, y) => x - y),
    ids,
  );
const first = (r) => (r ? Math.min(...r.racers.map((p) => p.finish ?? Infinity)) : Infinity);
function close(r, cut) {
  if (!r || r.censored || !Number.isFinite(cut)) return 0;
  const s = r.racers.map((p, i) =>
    p.finish != null && p.finish <= cut ? classify(p, i, r.geometry) : null,
  );
  return Number(s.includes("left") && s.includes("right"));
}
function water(r, p, k) {
  const [left, right] = k
    ? [r.geometry.path.creek.left, r.geometry.path.creek.right]
    : [r.shore.near, r.shore.far];
  const support = (p.supports ?? []).some(
    (s) => Math.max(s[4], s[5]) >= left && Math.min(s[4], s[5]) <= right,
  );
  return {
    wet: p.waterTicks[k],
    swimmer: Number(p.waterTicks[k] > 0),
    support: Number(support),
    long: Number(p.waterTicks[k] > 36 && !support),
  };
}
const stats = () => ({
  fixed: 0,
  own: 0,
  full: 0,
  wet: [0, 0],
  swimmers: [0, 0],
  long: [0, 0],
  supports: [0, 0],
  sides: { left: 0, right: 0, other: 0 },
  both: 0,
  first: [],
  last: [],
  spread: [],
  firstSecond: [],
});
const ss = [stats(), stats()],
  effects = [],
  delays = [],
  slow = [],
  severe = [],
  stalls = [];
const tally = () => ({ gain: 0, loss: 0, both: 0, neither: 0 });
const outcomes = {
  fixed: tally(),
  own: tally(),
  ownGainsFixedClose: 0,
  ownGainsSurvivingFixed: 0,
  ownGainsLaterFirst: 0,
  turns: Array.from({ length: 6 }, () => ({ fixed: tally(), own: tally() })),
};
const byTurn = Array.from({ length: 6 }, () => ({
  n: 0,
  long: [
    [0, 0],
    [0, 0],
  ],
}));
let joint = 0;
const count = (c, x, y) => c[x ? (y ? "both" : "loss") : y ? "gain" : "neither"]++;
for (const room of ids) {
  const l = live.get(room),
    ar = a.get(room),
    br = b.get(room);
  let effect = [0, 0];
  for (const [i, rows] of [ar, br].entries())
    ss[i].full += Number(rows.length === 6 && rows.every((r) => !r.censored));
  for (let t = 0; t < 6; t++) {
    const lr = l[t],
      x = ar[t],
      y = br[t],
      cut = lr && !lr.censored ? first(lr) + 120 : Infinity;
    const f = [close(x, cut), close(y, cut)],
      o = [close(x, first(x) + 120), close(y, first(y) + 120)];
    for (const i of [0, 1]) {
      ss[i].fixed += f[i];
      ss[i].own += o[i];
      effect[i] += i === 0 ? f[1] - f[0] : o[1] - o[0];
    }
    count(outcomes.fixed, ...f);
    count(outcomes.own, ...o);
    count(outcomes.turns[t].fixed, ...f);
    count(outcomes.turns[t].own, ...o);
    if (!o[0] && o[1]) {
      outcomes.ownGainsFixedClose += f[1];
      outcomes.ownGainsSurvivingFixed += Number(!f[0] && !!f[1]);
      outcomes.ownGainsLaterFirst += Number(first(y) > first(x));
    }
    if (y?.censored && !x?.censored) stalls.push([room, t + 1]);
    if (!lr || lr.censored || !x || !y || x.censored || y.censored) continue;
    joint++;
    byTurn[t].n++;
    for (const [i, r] of [x, y].entries()) {
      const s = ss[i],
        times = r.racers.map((p) => p.finish).sort((u, v) => u - v);
      s.first.push(times[0]);
      s.last.push(times[5]);
      s.spread.push(times[5] - times[0]);
      s.firstSecond.push(times[1] - times[0]);
      const sides = [];
      r.racers.forEach((p, j) => {
        const side = classify(p, j, r.geometry) ?? "other";
        s.sides[side]++;
        sides.push(side);
        for (let k = 0; k < 2; k++) {
          const w = water(r, p, k);
          s.wet[k] += w.wet;
          s.swimmers[k] += w.swimmer;
          s.long[k] += w.long;
          s.supports[k] += w.support;
          byTurn[t].long[i][k] += w.long;
        }
      });
      s.both += Number(sides.includes("left") && sides.includes("right"));
    }
    for (let j = 0; j < 6; j++) {
      const d = y.racers[j].finish - x.racers[j].finish;
      delays.push(d);
      if (x.wpm[j] < 30) slow.push(d);
      if (d >= 360) severe.push({ room, turn: t + 1, seat: j + 1, delay: d });
    }
  }
  effects.push([room, effect]);
}
let seed = 0x743abc21;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const strata = Array.from({ length: 7 }, (_, i) => effects.filter(([r]) => r % 7 === i));
assert(strata.every((g) => g.length));
const boot = [[], []],
  scheduled = ids.length * 6;
for (let d = 0; d < 10000; d++) {
  const sum = [0, 0];
  for (const g of strata)
    for (let i = 0; i < g.length; i++) {
      const v = g[Math.floor(rand() * g.length)][1];
      sum[0] += v[0];
      sum[1] += v[1];
    }
  for (let k = 0; k < 2; k++) boot[k].push(sum[k] / scheduled);
}
const mean = (v) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : null);
const median = (v) => {
  if (!v.length) return null;
  v = [...v].sort((x, y) => x - y);
  return (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2;
};
for (const s of ss) {
  s.medianFirst = median(s.first);
  s.medianLast = median(s.last);
  s.meanSpread = mean(s.spread);
  s.meanFirstSecond = mean(s.firstSecond);
  delete s.first;
  delete s.last;
  delete s.spread;
  delete s.firstSecond;
}
for (const v of boot) v.sort((x, y) => x - y);
console.log(
  JSON.stringify(
    {
      anchor,
      base,
      trial,
      scheduled,
      joint,
      stats: ss,
      outcomes,
      stalls,
      severe,
      meanDelay: mean(delays),
      slowDelay: mean(slow),
      interval: boot.map((v) => [v[249], v[9749]]),
      longRateChange: ss[0].long.map((n, k) => (ss[1].long[k] - n) / (joint * 6)),
      turnLongRateChange: byTurn.map((t) =>
        t.long[0].map((n, k) => (t.n ? (t.long[1][k] - n) / (t.n * 6) : null)),
      ),
    },
    null,
    2,
  ),
);
