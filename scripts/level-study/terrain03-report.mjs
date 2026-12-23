import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, anchor, base, trial] = process.argv.slice(2);
assert(root && anchor && base && trial);
function load(group) {
  const dir = join(root, group),
    manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
  const events = readFileSync(join(dir, "events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert(events.at(-1).complete);
  const rooms = new Map();
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".gz"))) {
    const { room, rows } = JSON.parse(gunzipSync(readFileSync(join(dir, f))));
    assert(manifest.rooms.includes(room));
    for (const r of rows)
      assert.deepEqual(r.openingState, {
        props: 0,
        parcel: false,
        switch: false,
        snacks: 0,
        builds: [0, 0, 0, 0, 0, 0],
      });
    rooms.set(room, rows);
  }
  assert.equal(rooms.size, manifest.rooms.length);
  return { manifest, rooms };
}
const l = load(anchor),
  a = load(base),
  b = load(trial);
const ids = [...l.rooms.keys()].sort((x, y) => x - y);
for (const g of [a, b])
  assert.deepEqual(
    ids,
    [...g.rooms.keys()].sort((x, y) => x - y),
  );
const first = (r) => (r ? Math.min(...r.racers.map((p) => p.finish ?? Infinity)) : Infinity);
function pair(r, cut) {
  if (!r || r.censored || !Number.isFinite(cut)) return 0;
  const sides = r.racers.map((p, i) =>
    p.finish !== null && p.finish <= cut ? classify(p, i, r.geometry) : null,
  );
  return Number(sides.includes("left") && sides.includes("right"));
}
function water(r) {
  return r.racers.map((p) =>
    [0, 1].map((i) => {
      const [left, right] =
        i === 0
          ? [r.shore?.near, r.shore?.far]
          : [r.geometry.path.creek.left, r.geometry.path.creek.right];
      const support = (p.supports ?? []).some(
        (s) => Math.max(s[4], s[5]) >= left && Math.min(s[4], s[5]) <= right,
      );
      return {
        ticks: p.waterTicks[i],
        long: Number(p.waterTicks[i] > 36 && !support),
        support: Number(support),
      };
    }),
  );
}
const stats = () => ({
  fixed: 0,
  own: 0,
  observedCensored: 0,
  full: 0,
  wet: [0, 0],
  long: [0, 0],
  support: [0, 0],
  first: [],
  last: [],
  spread: [],
  firstSecond: [],
  seatTimes: Array.from({ length: 6 }, () => []),
  sides: { left: 0, right: 0, other: 0 },
  firstTies: 0,
  both: 0,
  log: 0,
});
const sa = stats(),
  sb = stats(),
  effects = [],
  delays = [],
  slow = [],
  severe = [],
  stalls = [],
  byTurn = Array.from({ length: 6 }, () => ({
    n: 0,
    long: [
      [0, 0],
      [0, 0],
    ],
  }));
let joint = 0,
  jointFixed = [0, 0],
  jointOwn = [0, 0];
for (const room of ids) {
  const lr = l.rooms.get(room),
    ar = a.rooms.get(room),
    br = b.rooms.get(room);
  let effect = [0, 0];
  sa.full += Number(ar.length === 6 && !ar.at(-1).censored);
  sb.full += Number(br.length === 6 && !br.at(-1).censored);
  for (let t = 0; t < 6; t++) {
    const live = lr[t],
      x = ar[t],
      y = br[t],
      cut = live && !live.censored ? first(live) + 120 : Infinity;
    const fixed = [pair(x, cut), pair(y, cut)],
      own = [pair(x, first(x) + 120), pair(y, first(y) + 120)];
    for (const [i, s] of [sa, sb].entries()) {
      s.fixed += fixed[i];
      s.own += own[i];
    }
    effect[0] += fixed[1] - fixed[0];
    effect[1] += own[1] - own[0];
    if (y?.censored && !x?.censored) stalls.push([room, t + 1]);
    if (!live || !x || !y || live.censored || x.censored || y.censored) continue;
    joint++;
    byTurn[t].n++;
    for (let i = 0; i < 2; i++) {
      jointFixed[i] += fixed[i];
      jointOwn[i] += own[i];
    }
    const wet = [water(x), water(y)];
    for (const [j, r] of [x, y].entries()) {
      const s = [sa, sb][j],
        times = r.racers.map((p) => p.finish).sort((a, b) => a - b);
      s.first.push(times[0]);
      s.last.push(times[5]);
      s.spread.push(times[5] - times[0]);
      s.firstSecond.push(times[1] - times[0]);
      s.firstTies += Number(times[0] === times[1]);
      let sides = [];
      r.racers.forEach((p, i) => {
        const side = classify(p, i, r.geometry) ?? "other";
        s.sides[side]++;
        sides.push(side);
        s.log += Number(!!p.logSupport);
        s.seatTimes[i].push(p.finish);
        for (let k = 0; k < 2; k++) {
          const w = wet[j][i][k];
          s.wet[k] += w.ticks;
          s.long[k] += w.long;
          s.support[k] += w.support;
          byTurn[t].long[j][k] += w.long;
        }
      });
      s.both += Number(sides.includes("left") && sides.includes("right"));
    }
    for (let i = 0; i < 6; i++) {
      const d = y.racers[i].finish - x.racers[i].finish;
      delays.push(d);
      if (x.wpm[i] < 30) slow.push(d);
      if (d >= 360) severe.push({ room, turn: t + 1, seat: i + 1, delay: d, wpm: x.wpm[i] });
    }
  }
  effects.push([room, effect]);
}
let seed = 0x743abc21;
const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const strata = Array.from({ length: 7 }, (_, i) => effects.filter(([r]) => r % 7 === i));
assert(strata.every((g) => g.length));
const boot = [[], []];
for (let d = 0; d < 2500; d++) {
  const sums = [0, 0];
  for (const g of strata)
    for (let i = 0; i < g.length; i++) {
      const v = g[Math.floor(random() * g.length)][1];
      sums[0] += v[0];
      sums[1] += v[1];
    }
  for (let k = 0; k < 2; k++) boot[k].push(sums[k] / (ids.length * 6));
}
const median = (v) => {
  if (!v.length) return null;
  v = [...v].sort((a, b) => a - b);
  return (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2;
};
const mean = (v) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : null);
for (const s of [sa, sb]) {
  s.medianFirst = median(s.first);
  s.medianLast = median(s.last);
  s.meanFirstSecond = mean(s.firstSecond);
  s.meanSpread = mean(s.spread);
  s.meanSeatFinish = s.seatTimes.map(mean);
  delete s.first;
  delete s.last;
  delete s.spread;
  delete s.firstSecond;
  delete s.seatTimes;
  delete s.observedCensored;
}
for (const v of boot) v.sort((a, b) => a - b);
const interval = boot.map((v) => [v[62], v[2437]]);
console.log(
  JSON.stringify(
    {
      anchor: l.manifest,
      base: a.manifest,
      trial: b.manifest,
      scheduled: ids.length * 6,
      joint,
      fixed: [sa.fixed, sb.fixed],
      own: [sa.own, sb.own],
      jointFixed,
      jointOwn,
      interval,
      fixedDelta: (sb.fixed - sa.fixed) / (ids.length * 6),
      ownDelta: (sb.own - sa.own) / (ids.length * 6),
      stats: [sa, sb],
      meanDelay: mean(delays),
      slowMeanDelay: mean(slow),
      severe,
      stalls,
      longRateChange: sa.long.map((v, k) => (sb.long[k] - v) / (joint * 6)),
      turnLongRateChange: byTurn.map((t) =>
        t.long[0].map((v, k) => (t.long[1][k] - v) / (t.n * 6)),
      ),
      byTurn,
    },
    null,
    2,
  ),
);
