import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Preserve the original import order when resolving archived room traces.

import { join } from "node:path";
import { classify } from "../level-study/piers.mjs";

const [root, base, candidate, out] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(join(root, base, "manifest.json")));
const read = (group, room) =>
  JSON.parse(gunzipSync(readFileSync(join(root, group, room + ".json.gz")))).rows;
function side(r, cut) {
  return r.racers.map((p, i) =>
    p.finish != null && p.finish <= cut ? classify(p, i, r.geometry) : null,
  );
}
const pair = (s) => s.includes("left") && s.includes("right");
const first = (r) => Math.min(...r.racers.map((p) => p.finish ?? Infinity));
const median = (a) => {
  a.sort((x, y) => x - y);
  return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2;
};
const times = [[], [], [], []],
  long = [
    [0, 0],
    [0, 0],
  ],
  wet = [
    [0, 0],
    [0, 0],
  ],
  gains = [],
  losses = [],
  effects = [],
  turnLong = Array.from({ length: 6 }, () => [
    [0, 0],
    [0, 0],
  ]),
  turnN = Array(6).fill(0);
let joint = 0,
  oldCut = 0,
  baseCut = 0;
for (const room of manifest.rooms) {
  const a = read(base, room),
    b = read(candidate, room);
  let effect = 0;
  for (let turn = 1; turn <= 6; turn++) {
    const x = a.find((r) => r.turn === turn),
      y = b.find((r) => r.turn === turn);
    if (!x || !y || x.censored || y.censored) continue;
    joint++;
    turnN[turn - 1] += 6;
    const fa = first(x),
      fb = first(y),
      pa = pair(side(x, fa + 120)),
      pb = pair(side(y, fb + 120)),
      pc = pair(side(y, fa + 120));
    oldCut += Number(pc);
    baseCut += Number(pa);
    effect += Number(pc) - Number(pa);
    const la = Math.max(...x.racers.map((p) => p.finish)),
      lb = Math.max(...y.racers.map((p) => p.finish));
    [fa, fb, la, lb].forEach((n, i) => {
      times[i].push(n);
    });
    if (pa !== pb)
      (pb ? gains : losses).push({
        room,
        turn,
        first: [fa, fb],
        last: [la, lb],
        live: pa,
        candidate: pb,
        atLiveCutoff: pc,
      });
    for (const [j, row] of [x, y].entries())
      for (const p of row.racers) {
        const ranges = [
          [row.shore.near, row.shore.far],
          [row.geometry.path.creek.left, row.geometry.path.creek.right],
        ];
        for (const [k, [left, right]] of ranges.entries()) {
          const ticks = p.waterTicks[k],
            supported = (p.supports ?? []).some(
              (s) => Math.max(s[4], s[5]) >= left && Math.min(s[4], s[5]) <= right,
            );
          wet[j][k] += ticks;
          long[j][k] += Number(ticks > 36 && !supported);
          turnLong[turn - 1][j][k] += Number(ticks > 36 && !supported);
        }
      }
  }
  effects.push([room, effect]);
}
let seed = 0x743abc21;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const strata = Array.from({ length: 7 }, (_, i) => effects.filter(([r]) => r % 7 === i)),
  boot = [];
for (let n = 0; n < 2500; n++) {
  let s = 0;
  for (const group of strata)
    for (let j = 0; j < group.length; j++) s += group[Math.floor(rand() * group.length)][1];
  boot.push(s / (manifest.rooms.length * 6));
}
boot.sort((a, b) => a - b);
const shifts = gains.map((g) => g.first[1] - g.first[0]);
writeFileSync(
  out,
  JSON.stringify(
    {
      joint,
      baseCut,
      oldCut,
      fixedDelta: (oldCut - baseCut) / (manifest.rooms.length * 6),
      fixedInterval: [boot[62], boot[2437]],
      medianFirst: times.slice(0, 2).map(median),
      medianLast: times.slice(2).map(median),
      long,
      wet,
      longRateDelta: long[1].map((n, i) => (n - long[0][i]) / (joint * 6)),
      turnLong,
      turnN,
      turnLongRateDelta: turnLong.map((t, j) => t[1].map((n, k) => (n - t[0][k]) / turnN[j])),
      gainSummary: {
        count: gains.length,
        atLiveCutoff: gains.filter((g) => g.atLiveCutoff).length,
        slowerFirst: shifts.filter((n) => n > 0).length,
        medianFirstShift: median(shifts),
        maxFirstShift: Math.max(...shifts),
      },
      gains,
      losses,
    },
    null,
    2,
  ) + "\n",
);
