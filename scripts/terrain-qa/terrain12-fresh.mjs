import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

// Keep receipt verification after the original study’s file imports.

import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { classify } from "../level-study/piers.mjs";

const [root, out] = process.argv.slice(2);
const read = (g, f) => readFileSync(root + "/" + g + "/" + f);
function load(g) {
  const m = JSON.parse(read(g, "manifest.json")),
    ev = read(g, "events.jsonl").toString().trim().split(/\r?\n/).map(JSON.parse);
  assert(ev.pop().complete);
  return new Map(
    m.rooms.map((n) => {
      const bytes = read(g, n + ".json.gz");
      assert.equal(
        createHash("sha256").update(bytes).digest("hex"),
        ev.find((e) => e.room === n).sha256,
      );
      const { rows } = JSON.parse(gunzipSync(bytes));
      for (const r of rows) {
        const s = r.openingState;
        assert.equal(s.props, 0);
        assert(!s.parcel && !s.switch && !s.snacks && s.builds.every((v) => v === 0));
        assert.equal(r.racers.length, 6);
      }
      return [n, rows];
    }),
  );
}
const names = [
  "fresh-live",
  "fresh-original",
  "fresh-prior9",
  "fresh-trial10",
  "fresh-actual11",
  "fresh-actual12",
];
const groups = names.map(load),
  rooms = [...groups[0].keys()].sort((a, b) => a - b);
for (const g of groups)
  assert.deepEqual(
    [...g.keys()].sort((a, b) => a - b),
    rooms,
  );
assert.equal(rooms.length, 168);
const first = (r) => Math.min(...(r?.racers ?? []).map((p) => p.finish ?? Infinity));
function close(r, cut) {
  if (!r || r.censored || !Number.isFinite(cut)) return 0;
  const s = r.racers.map((p, i) =>
    p.finish != null && p.finish <= cut ? classify(p, i, r.geometry) : null,
  );
  return +(s.includes("left") && s.includes("right"));
}
function water(r) {
  return [0, 1].map((k) =>
    r.racers.reduce((sum, p) => {
      const [l, h] = k
        ? [r.geometry.path.creek.left, r.geometry.path.creek.right]
        : [r.shore.near, r.shore.far];
      const supported = (p.supports ?? []).some(
        (s) => Math.max(s[4], s[5]) >= l && Math.min(s[4], s[5]) <= h,
      );
      return sum + +(p.waterTicks[k] > 36 && !supported);
    }, 0),
  );
}
let result = {};
for (let k = 0; k < 5; k++) {
  let effects = [],
    fixed = [0, 0],
    own = [0, 0],
    gains = 0,
    loss = 0,
    joint = 0,
    long = [
      [0, 0],
      [0, 0],
    ],
    turn = Array.from({ length: 6 }, () => ({ n: 0, delta: [0, 0] })),
    delays = [],
    slow = [],
    severe = [],
    stalls = [],
    firsts = [[], []],
    lasts = [[], []];
  for (const n of rooms) {
    let e = 0;
    for (let t = 0; t < 6; t++) {
      const anchor = groups[0].get(n)[t],
        a = groups[k].get(n)[t],
        b = groups[5].get(n)[t],
        cut = anchor && !anchor.censored ? first(anchor) + 120 : Infinity;
      const u = close(a, cut),
        v = close(b, cut);
      fixed[0] += u;
      fixed[1] += v;
      e += v - u;
      gains += +(!u && v);
      loss += +(u && !v);
      own[0] += close(a, first(a) + 120);
      own[1] += close(b, first(b) + 120);
      if (b?.censored && !a?.censored) stalls.push([n, t + 1]);
      if (!a || !b || a.censored || b.censored) continue;
      joint++;
      turn[t].n++;
      for (const [j, r] of [a, b].entries()) {
        const times = r.racers.map((p) => p.finish).sort((x, y) => x - y);
        firsts[j].push(times[0]);
        lasts[j].push(times[5]);
        water(r).forEach((v, i) => {
          long[j][i] += v;
          turn[t].delta[i] += (j ? 1 : -1) * v;
        });
      }
      for (let i = 0; i < 6; i++) {
        const d = b.racers[i].finish - a.racers[i].finish;
        delays.push(d);
        if (a.wpm[i] < 30) slow.push(d);
        if (d >= 360) severe.push([n, t + 1, i + 1, d]);
      }
    }
    effects.push([n, e]);
  }
  let seed = 0x743abc21;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const strata = Array.from({ length: 7 }, (_, i) => effects.filter(([n]) => n % 7 === i)),
    boot = [];
  for (let d = 0; d < 10000; d++) {
    let sum = 0;
    for (const g of strata)
      for (let i = 0; i < g.length; i++) sum += g[Math.floor(rand() * g.length)][1];
    boot.push(sum / (rooms.length * 6));
  }
  boot.sort((a, b) => a - b);
  const mean = (a) => a.reduce((s, n) => s + n, 0) / a.length,
    median = (a) => {
      a.sort((x, y) => x - y);
      return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2;
    };
  result[names[k]] = {
    fixed,
    own,
    gains,
    loss,
    joint,
    long,
    turn,
    mean: mean(delays),
    slow: mean(slow),
    severe,
    stalls,
    medianFirst: firsts.map(median),
    medianLast: lasts.map(median),
    interval: [boot[249], boot[9749]],
  };
}
writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
