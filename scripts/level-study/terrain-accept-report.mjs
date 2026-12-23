import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { closePiers } from "./piers.mjs";

const [root, base, candidate, original] = process.argv.slice(2);
assert(root && base && candidate);
function load(group) {
  const dir = join(root, group),
    manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
  const events = readFileSync(join(dir, "events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert(events.at(-1).complete);
  const rooms = new Map();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".gz"))) {
    const { room, rows } = JSON.parse(gunzipSync(readFileSync(join(dir, file))));
    assert(manifest.rooms.includes(room));
    for (const r of rows) {
      assert.deepEqual(r.openingState, {
        props: 0,
        parcel: false,
        switch: false,
        snacks: 0,
        builds: [0, 0, 0, 0, 0, 0],
      });
      assert.deepEqual(JSON.parse(decodeURIComponent(r.hash.split(".").slice(1).join("."))), [
        r.profile,
        null,
        [],
        false,
        0,
      ]);
    }
    rooms.set(room, rows);
  }
  assert.equal(rooms.size, manifest.rooms.length);
  return { manifest, rooms };
}
function assess(r, cutoff) {
  if (!r) return { close: false, observed: false };
  const { left, right } = r.geometry.path.creek,
    first = Math.min(...r.racers.map((p) => p.finish ?? Infinity));
  const riders = r.racers.map((p) =>
    (p.cables ?? []).filter(
      (c) =>
        Number.isInteger(c[2]) &&
        c[2] >= 0 &&
        c[2] < 6 &&
        c[7] > 0 &&
        !c[8] &&
        Math.max(0, Math.min(c[6], right) - Math.max(c[5], left)) >= 120,
    ),
  );
  const limit = cutoff ?? first + 120;
  const observed =
    r.racers.some((p, i) => riders[i].length && p.finish !== null && p.finish <= limit) &&
    r.racers.some((p, i) => !riders[i].length && p.finish !== null && p.finish <= limit);
  return {
    close: !r.censored && observed,
    observed,
    first,
    last: Math.max(...r.racers.map((p) => p.finish ?? 0)),
    riders: riders.filter((x) => x.length).length,
    piers: !r.censored ? closePiers(r) : 0,
  };
}
const median = (a) => {
  if (!a.length) return null;
  let b = [...a].sort((x, y) => x - y);
  return (b[(b.length - 1) >> 1] + b[b.length >> 1]) / 2;
};
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
function wet(r) {
  return r.racers.map((p) => {
    const ranges = [
      [r.geometry.path.creek.left, r.geometry.path.creek.right],
      [r.shore?.near, r.shore?.far],
    ];
    return [0, 1].map((index) => {
      const [left, right] = ranges[1 - index];
      const support = (p.supports ?? []).some(
        (s) => Math.max(s[4], s[5]) >= left && Math.min(s[4], s[5]) <= right,
      );
      return { ticks: p.waterTicks[index], long: p.waterTicks[index] > 36 && !support, support };
    });
  });
}
function compare(a, b) {
  const rooms = [...a.rooms.keys()].sort((x, y) => x - y);
  assert.deepEqual(
    rooms,
    [...b.rooms.keys()].sort((x, y) => x - y),
  );
  let observedA = 0,
    observedB = 0,
    joint = 0,
    pa = 0,
    pb = 0,
    cut = 0,
    fullA = 0,
    fullB = 0,
    riders = 0;
  const roomEffects = [],
    firstA = [],
    firstB = [],
    lastA = [],
    lastB = [],
    delay = [],
    slow = [],
    severe = [],
    wetA = [0, 0],
    wetB = [0, 0],
    longA = [0, 0],
    longB = [0, 0],
    turnLong = Array.from({ length: 6 }, () => [
      [0, 0],
      [0, 0],
    ]),
    groups = {};
  const stalls = [],
    censoredPairs = [],
    firstSecond = [[], []],
    spread = [[], []],
    pierClose = [0, 0],
    turnN = Array(6).fill(0),
    seatTimes = Array.from({ length: 6 }, () => [[], []]),
    rejections = [{}, {}];
  for (const room of rooms) {
    const ar = a.rooms.get(room),
      br = b.rooms.get(room);
    fullA += Number(ar.length === 6 && !ar.at(-1).censored);
    fullB += Number(br.length === 6 && !br.at(-1).censored);
    let effect = 0;
    for (let t = 0; t < 6; t++) {
      const x = ar[t],
        y = br[t],
        u = assess(x),
        v = assess(y);
      pa += Number(u.close);
      pb += Number(v.close);
      effect += Number(v.close) - Number(u.close);
      const profile = room * 6 + t,
        width = 610 + ((profile * 137 + Math.floor(profile / 6)) % 7) * 30;
      for (const key of [
        "turn" + (t + 1),
        "width" + width,
        width < 760 ? "policyBelow760" : "policyAtLeast760",
      ]) {
        groups[key] ??= { rounds: 0, base: 0, candidate: 0 };
        const g = groups[key];
        g.rounds++;
        g.base += Number(u.close);
        g.candidate += Number(v.close);
      }
      observedA += Number(u.observed);
      observedB += Number(v.observed);
      riders += v.riders ?? 0;
      if (y?.censored && v.observed) censoredPairs.push([room, t + 1]);
      if (y?.censored && !x?.censored) stalls.push([room, t + 1]);
      for (const [idx, row] of [x, y].entries())
        if (row)
          for (const d of row.draws) {
            const key = d.accepted ? "accepted" : (d.attempt?.reason ?? "rejected");
            rejections[idx][key] = (rejections[idx][key] ?? 0) + 1;
          }
      if (!x || !y || x.censored || y.censored) continue;
      turnN[t]++;
      for (const [idx, row] of [x, y].entries()) {
        const times = row.racers.map((p) => p.finish).sort((a, b) => a - b);
        firstSecond[idx].push(times[1] - times[0]);
        spread[idx].push(times[5] - times[0]);
        pierClose[idx] += closePiers(row);
        row.racers.forEach((p, i) => {
          seatTimes[i][idx].push(p.finish);
        });
      }
      joint++;
      cut += Number(assess(y, u.first + 120).observed);
      firstA.push(u.first);
      firstB.push(v.first);
      lastA.push(u.last);
      lastB.push(v.last);
      const wx = wet(x),
        wy = wet(y);
      for (let i = 0; i < 6; i++) {
        const d = y.racers[i].finish - x.racers[i].finish;
        delay.push(d);
        if (x.wpm[i] < 30) slow.push(d);
        if (d >= 360) severe.push({ room, turn: t + 1, seat: i + 1, delay: d, wpm: x.wpm[i] });
        for (let k = 0; k < 2; k++) {
          wetA[k] += wx[i][k].ticks;
          wetB[k] += wy[i][k].ticks;
          longA[k] += Number(wx[i][k].long);
          longB[k] += Number(wy[i][k].long);
          turnLong[t][0][k] += Number(wx[i][k].long);
          turnLong[t][1][k] += Number(wy[i][k].long);
        }
      }
    }
    roomEffects.push([room, effect]);
  }
  let seed = 0x743abc21;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const strata = Array.from({ length: 7 }, (_, i) => roomEffects.filter(([r]) => r % 7 === i));
  assert(strata.every((g) => g.length));
  const boot = [];
  for (let d = 0; d < 2500; d++) {
    let sum = 0;
    for (const g of strata)
      for (let i = 0; i < g.length; i++) sum += g[Math.floor(random() * g.length)][1];
    boot.push(sum / (rooms.length * 6));
  }
  boot.sort((x, y) => x - y);
  return {
    rooms: rooms.length,
    scheduled: rooms.length * 6,
    observedA,
    observedB,
    primaryA: pa,
    primaryB: pb,
    primaryDelta: (pb - pa) / (rooms.length * 6),
    interval: [boot[62], boot[2437]],
    joint,
    originalCutoff: cut,
    riders,
    fullA,
    fullB,
    censoredPairs,
    stalls,
    medianFirst: [median(firstA), median(firstB)],
    medianLast: [median(lastA), median(lastB)],
    meanDelay: mean(delay),
    slowMeanDelay: mean(slow),
    severe,
    wetA,
    wetB,
    longA,
    longB,
    turnLong,
    turnN,
    groups,
    pierClose,
    rejections,
    meanFirstSecond: firstSecond.map(mean),
    meanSpread: spread.map(mean),
    meanSeatFinish: seatTimes.map((pair) => pair.map(mean)),
    longRateChange: longA.map((v, i) => (longB[i] - v) / (joint * 6)),
    turnLongRateChange: turnLong.map((v, i) => v[0].map((n, k) => (v[1][k] - n) / (turnN[i] * 6))),
  };
}
const a = load(base),
  b = load(candidate);
const report = { base: a.manifest, candidate: b.manifest, comparison: compare(a, b) };
if (original) {
  const o = load(original);
  report.original = o.manifest;
  report.originalComparison = compare(o, b);
}
console.log(JSON.stringify(report, null, 2));
