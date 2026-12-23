import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, ...groups] = process.argv.slice(2);
let out = {};
for (const group of groups) {
  const summary = {
    rooms: 0,
    full: 0,
    rounds: 0,
    censored: [],
    first: [],
    routes: {},
    logSupport: 0,
    rejections: {},
    winsBySide: {},
    finishTimes: [],
    wet: [0, 0],
  };
  for (const f of readdirSync(join(root, group)).filter((f) => f.endsWith(".gz"))) {
    const { rows } = JSON.parse(gunzipSync(readFileSync(join(root, group, f))));
    summary.rooms++;
    summary.full += Number(rows.length === 6 && !rows.at(-1).censored);
    for (const r of rows) {
      summary.rounds++;
      if (r.censored) summary.censored.push([r.room, r.turn]);
      let first = Math.min(...r.racers.map((p) => p.finish ?? Infinity));
      const sides = r.racers.map((p, i) => classify(p, i, r.geometry));
      for (const [i, p] of r.racers.entries()) {
        const side = sides[i] ?? "other";
        summary.routes[side] = (summary.routes[side] ?? 0) + 1;
        if (p.finish !== null) {
          summary.finishTimes.push(p.finish);
          if (p.finish === first) summary.winsBySide[side] = (summary.winsBySide[side] ?? 0) + 1;
        }
        if (p.logSupport) summary.logSupport++;
        for (let j = 0; j < 2; j++) summary.wet[j] += p.waterTicks[j];
      }
      if (Number.isFinite(first)) summary.first.push(first);
      for (const d of r.draws)
        if (!d.accepted) {
          let k = d.attempt?.reason ?? "rejected";
          summary.rejections[k] = (summary.rejections[k] ?? 0) + 1;
        }
    }
  }
  const median = (a) => {
    a.sort((x, y) => x - y);
    return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2;
  };
  summary.medianFirst = median(summary.first);
  summary.medianFinish = median(summary.finishTimes);
  delete summary.first;
  delete summary.finishTimes;
  out[group] = summary;
}
console.log(JSON.stringify(out, null, 2));
