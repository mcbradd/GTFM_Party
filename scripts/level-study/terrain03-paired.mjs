import assert from "node:assert/strict";
import fs from "node:fs";
import z from "node:zlib";
import { classify } from "./piers.mjs";

const [root, baseGroup, candidateGroup] = process.argv.slice(2);
function load(group) {
  let d = root + "/" + group,
    m = JSON.parse(fs.readFileSync(d + "/manifest.json")),
    out = new Map();
  for (let n of m.rooms) {
    let r = JSON.parse(z.gunzipSync(fs.readFileSync(d + "/" + n + ".json.gz")));
    out.set(n, r.rows);
  }
  return out;
}
const live = load("discovery-control"),
  a = load(baseGroup),
  b = load(candidateGroup),
  rooms = [...live.keys()].sort((a, b) => a - b);
assert.equal(a.size, rooms.length);
assert.equal(b.size, rooms.length);
const first = (r) => Math.min(...(r?.racers ?? []).map((p) => p.finish ?? Infinity));
function close(r, cut) {
  if (!r || r.censored || !Number.isFinite(cut)) return 0;
  let s = r.racers.map((p, i) =>
    p.finish != null && p.finish <= cut ? classify(p, i, r.geometry) : null,
  );
  return Number(s.includes("left") && s.includes("right"));
}
function water(r) {
  let counts = [0, 0];
  for (let p of r.racers)
    for (let k = 0; k < 2; k++) {
      let [l, h] = k
        ? [r.geometry.path.creek.left, r.geometry.path.creek.right]
        : [r.shore.near, r.shore.far];
      let supported = (p.supports ?? []).some(
        (s) => Math.max(s[4], s[5]) >= l && Math.min(s[4], s[5]) <= h,
      );
      counts[k] += Number(p.waterTicks[k] > 36 && !supported);
    }
  return counts;
}
let out = {
    scheduled: rooms.length * 6,
    joint: 0,
    fixedA: 0,
    fixedB: 0,
    ownA: 0,
    ownB: 0,
    fullA: 0,
    fullB: 0,
    longA: [0, 0],
    longB: [0, 0],
    turnLong: Array.from({ length: 6 }, () => ({ n: 0, a: [0, 0], b: [0, 0] })),
    stalls: [],
    meanDelay: 0,
    slowDelay: 0,
  },
  effects = [],
  delay = [],
  slow = [];
for (let n of rooms) {
  let x = a.get(n),
    y = b.get(n),
    l = live.get(n),
    effect = 0;
  out.fullA += Number(x.length === 6 && x.every((r) => !r.censored));
  out.fullB += Number(y.length === 6 && y.every((r) => !r.censored));
  for (let t = 0; t < 6; t++) {
    let p = x[t],
      q = y[t],
      cut = first(l[t]) + 120,
      u = close(p, cut),
      v = close(q, cut);
    out.fixedA += u;
    out.fixedB += v;
    out.ownA += close(p, first(p) + 120);
    out.ownB += close(q, first(q) + 120);
    effect += v - u;
    if (q?.censored && !p?.censored) out.stalls.push([n, t + 1]);
    if (!p || !q || p.censored || q.censored) continue;
    out.joint++;
    let wa = water(p),
      wb = water(q),
      tl = out.turnLong[t];
    tl.n += 6;
    for (let k = 0; k < 2; k++) {
      out.longA[k] += wa[k];
      out.longB[k] += wb[k];
      tl.a[k] += wa[k];
      tl.b[k] += wb[k];
    }
    for (let i = 0; i < 6; i++) {
      let d = q.racers[i].finish - p.racers[i].finish;
      delay.push(d);
      if (p.wpm[i] < 30) slow.push(d);
    }
  }
  effects.push([n, effect]);
}
let seed = 0x743abc21;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
let groups = Array.from({ length: 7 }, (_, i) => effects.filter(([n]) => n % 7 === i)),
  boot = [];
for (let k = 0; k < 2500; k++) {
  let s = 0;
  for (let g of groups) for (let i = 0; i < g.length; i++) s += g[Math.floor(rand() * g.length)][1];
  boot.push(s / out.scheduled);
}
boot.sort((a, b) => a - b);
const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
out.meanDelay = mean(delay);
out.slowDelay = mean(slow);
out.interval = [boot[62], boot[2437]];
out.delta = (out.fixedB - out.fixedA) / out.scheduled;
out.longDelta = out.longB.map((n, i) => (n - out.longA[i]) / (out.joint * 6));
out.turnLong = out.turnLong.map((t) => t.b.map((n, i) => (n - t.a[i]) / t.n));
console.log(JSON.stringify(out, null, 2));
