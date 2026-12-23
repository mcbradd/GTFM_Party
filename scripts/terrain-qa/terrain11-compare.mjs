import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Keep receipt verification after the original study’s file imports.

import { createHash } from "node:crypto";
import { join } from "node:path";
import { classify } from "../level-study/piers.mjs";

const [root, out, panel = "discovery"] = process.argv.slice(2),
  sha = (b) => createHash("sha256").update(b).digest("hex");
function load(group) {
  if (panel === "fresh")
    group = {
      "discovery-control": "fresh-live",
      "discovery-actual11-fixed": "fresh-actual11",
      "discovery-prior9": "fresh-prior9",
      "discovery-original": "fresh-original",
      "discovery-trial10": "fresh-trial10",
    }[group];
  const read = (f) => readFileSync(join(root, group, f)),
    m = JSON.parse(read("manifest.json"));
  const events = read("events.jsonl").toString().trim().split(/\r?\n/).map(JSON.parse);
  assert(events.pop().complete);
  const rooms = new Map();
  for (const room of m.rooms) {
    const bytes = read(room + ".json.gz");
    assert.equal(sha(bytes), events.find((e) => e.room === room).sha256);
    const data = JSON.parse(gunzipSync(bytes));
    assert.equal(data.room, room);
    for (const r of data.rows) {
      assert.deepEqual(JSON.parse(decodeURIComponent(r.hash.split(".")[1])), [
        r.profile,
        null,
        [],
        false,
        0,
      ]);
      const s = r.openingState;
      assert.equal(s.props, 0);
      assert(!s.parcel && !s.switch && !s.snacks && s.builds.every((n) => n === 0));
    }
    rooms.set(room, data.rows);
  }
  return rooms;
}
const live = load("discovery-control"),
  candidate = load("discovery-actual11-fixed");
const first = (r) => Math.min(...r.racers.map((p) => p.finish ?? Infinity));
function pair(r, cut) {
  if (!r || r.censored) return false;
  const sides = r.racers.map((p, i) =>
    p.finish != null && p.finish <= cut ? classify(p, i, r.geometry) : null,
  );
  return sides.includes("left") && sides.includes("right");
}
const mean = (a) => a.reduce((s, n) => s + n, 0) / a.length;
function compare(base) {
  assert.deepEqual([...base.keys()].sort(), [...candidate.keys()].sort());
  let fixedA = 0,
    fixedB = 0,
    movingB = 0,
    joint = 0,
    fullA = 0,
    fullB = 0;
  const effects = [],
    delays = [],
    slow = [],
    severe = [],
    stalls = [],
    long = [
      [0, 0],
      [0, 0],
    ],
    turnLong = Array.from({ length: 6 }, () => [
      [0, 0],
      [0, 0],
    ]),
    turnN = Array(6).fill(0);
  for (const room of [...base.keys()].sort((a, b) => a - b)) {
    const ar = base.get(room),
      br = candidate.get(room);
    let effect = 0;
    fullA += Number(ar.length === 6 && !ar.at(-1).censored);
    fullB += Number(br.length === 6 && !br.at(-1).censored);
    for (let turn = 1; turn <= 6; turn++) {
      const x = ar.find((r) => r.turn === turn),
        y = br.find((r) => r.turn === turn);
      if (y?.censored && !x?.censored) stalls.push([room, turn]);
      const liveRow = live.get(room).find((r) => r.turn === turn),
        cut = liveRow ? first(liveRow) + 120 : -Infinity,
        u = pair(x, cut),
        v = pair(y, cut);
      fixedA += Number(u);
      fixedB += Number(v);
      movingB += Number(pair(y, y ? first(y) + 120 : -Infinity));
      effect += Number(v) - Number(u);
      if (!x || !y || x.censored || y.censored) continue;
      joint++;
      turnN[turn - 1] += 6;
      for (let i = 0; i < 6; i++) {
        const d = y.racers[i].finish - x.racers[i].finish;
        delays.push(d);
        if (x.wpm[i] < 30) slow.push(d);
        if (d >= 360) severe.push([room, turn, i + 1, d]);
      }
      for (const [j, r] of [x, y].entries())
        for (const p of r.racers)
          for (const [k, [l, h]] of [
            [r.shore.near, r.shore.far],
            [r.geometry.path.creek.left, r.geometry.path.creek.right],
          ].entries()) {
            const support = (p.supports ?? []).some(
              (s) => Math.max(s[4], s[5]) >= l && Math.min(s[4], s[5]) <= h,
            );
            const n = Number(p.waterTicks[k] > 36 && !support);
            long[j][k] += n;
            turnLong[turn - 1][j][k] += n;
          }
    }
    effects.push([room, effect]);
  }
  let seed = 0x743abc21;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const groups = Array.from({ length: 7 }, (_, i) => effects.filter(([r]) => r % 7 === i)),
    boot = [];
  for (let i = 0; i < 2500; i++) {
    let n = 0;
    for (const g of groups)
      for (let j = 0; j < g.length; j++) n += g[Math.floor(rand() * g.length)][1];
    boot.push(n / (effects.length * 6));
  }
  boot.sort((a, b) => a - b);
  return {
    rooms: effects.length,
    scheduled: effects.length * 6,
    joint,
    fullA,
    fullB,
    fixedA,
    fixedB,
    movingB,
    delta: (fixedB - fixedA) / (effects.length * 6),
    interval: [boot[62], boot[2437]],
    meanDelay: mean(delays),
    slowDelay: mean(slow),
    severe,
    stalls,
    long,
    longDelta: long[1].map((n, k) => (n - long[0][k]) / (joint * 6)),
    turnLongDelta: turnLong.map((t, i) => t[1].map((n, k) => (n - t[0][k]) / turnN[i])),
  };
}
const result = { live: compare(live) };
for (const [key, group] of [
  ["prior9", "discovery-prior9"],
  ["original", "discovery-original"],
  ["v10", "discovery-trial10"],
])
  result[key] = compare(load(group));
writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
