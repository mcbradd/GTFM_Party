import fs from "node:fs";
import z from "node:zlib";
import { classify } from "./piers.mjs";

const [root] = process.argv.slice(2);
const read = (arm, room) =>
  JSON.parse(z.gunzipSync(fs.readFileSync(root + "/discovery-" + arm + "/" + room + ".json.gz")))
    .rows;
const manifest = JSON.parse(fs.readFileSync(root + "/discovery-control/manifest.json"));
const rooms = [...manifest.rooms].sort((a, b) => a - b);
const first = (r) => Math.min(...(r?.racers ?? []).map((p) => p.finish ?? Infinity));
function close(r, cut) {
  if (!r || r.censored || !Number.isFinite(cut)) return 0;
  let s = r.racers.map((p, i) =>
    p.finish != null && p.finish <= cut ? classify(p, i, r.geometry) : null,
  );
  return Number(s.includes("left") && s.includes("right"));
}
let arms = ["control", "original", "prior9", "trial10"],
  all = new Map(rooms.map((n) => [n, Object.fromEntries(arms.map((a) => [a, read(a, n)]))]));
for (let arm of arms) {
  let sums = { fixed: 0, own: 0, base: 0, joint: 0, full: 0, wet: [0, 0], long: [0, 0] },
    effects = [];
  for (let n of rooms) {
    let a = all.get(n),
      d = 0;
    sums.full += Number(a[arm].length === 6 && a[arm].every((r) => !r.censored));
    for (let t = 0; t < 6; t++) {
      let b = a.control[t],
        r = a[arm][t];
      let cutoff = first(b) + 120;
      let fixed = close(r, cutoff),
        base = close(b, cutoff);
      sums.fixed += fixed;
      sums.base += base;
      sums.own += close(r, first(r) + 120);
      d += fixed - base;
      if (!r || r.censored || !b || b.censored) continue;
      sums.joint++;
      for (let p of r.racers)
        for (let j = 0; j < 2; j++) {
          sums.wet[j] += p.waterTicks[j];
          let range =
            j === 0
              ? [r.shore?.near, r.shore?.far]
              : [r.geometry.path.creek.left, r.geometry.path.creek.right];
          let support = (p.supports ?? []).some(
            (s) => Math.max(s[4], s[5]) >= range[0] && Math.min(s[4], s[5]) <= range[1],
          );
          if (p.waterTicks[j] > 36 && !support) sums.long[j]++;
        }
    }
    effects.push([n, d]);
  }
  let seed = 0x743abc21;
  const rng = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let strata = Array.from({ length: 7 }, (_, i) => effects.filter(([n]) => n % 7 === i)),
    boot = [];
  for (let k = 0; k < 2500; k++) {
    let x = 0;
    for (let g of strata)
      for (let i = 0; i < g.length; i++) x += g[Math.floor(rng() * g.length)][1];
    boot.push((100 * x) / (rooms.length * 6));
  }
  boot.sort((a, b) => a - b);
  console.log(arm, JSON.stringify({ ...sums, interval: [boot[62], boot[2437]] }));
}
