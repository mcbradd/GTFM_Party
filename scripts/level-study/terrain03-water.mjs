import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [root, ...pairs] = process.argv.slice(2),
  out = {};
function read(group, file) {
  return JSON.parse(gunzipSync(readFileSync(join(root, group, file)))).rows;
}
function counts() {
  return {
    wetTicks: [0, 0],
    swimmers: [0, 0],
    supports: [0, 0],
    wetWithSupport: [0, 0],
    longUnsupported: [0, 0],
  };
}
for (const pair of pairs) {
  const [a, b] = pair.split(":");
  let joint = 0,
    stats = [counts(), counts()];
  for (const f of readdirSync(join(root, a)).filter((f) => f.endsWith(".gz"))) {
    const x = read(a, f),
      y = read(b, f);
    for (let t = 0; t < 6; t++) {
      if (!x[t] || !y[t] || x[t].censored || y[t].censored) continue;
      joint++;
      for (const [i, r] of [x[t], y[t]].entries())
        for (const p of r.racers)
          for (let k = 0; k < 2; k++) {
            const [left, right] =
              k === 0
                ? [r.shore.near, r.shore.far]
                : [r.geometry.path.creek.left, r.geometry.path.creek.right];
            const support = (p.supports ?? []).some(
              (s) => Math.max(s[4], s[5]) >= left && Math.min(s[4], s[5]) <= right,
            );
            const wet = p.waterTicks[k];
            stats[i].wetTicks[k] += wet;
            stats[i].swimmers[k] += Number(wet > 0);
            stats[i].supports[k] += Number(support);
            stats[i].wetWithSupport[k] += Number(wet > 0 && support);
            stats[i].longUnsupported[k] += Number(wet > 36 && !support);
          }
    }
  }
  out[pair] = { joint, seatStarts: joint * 6, stats };
}
console.log(JSON.stringify(out, null, 2));
