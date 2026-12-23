import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, out, ...pairs] = process.argv.slice(2),
  result = {};
function read(g, f) {
  return JSON.parse(gunzipSync(readFileSync(join(root, g, f)))).rows;
}
for (const pair of pairs) {
  const [base, trial] = pair.split(":"),
    details = [];
  for (const f of readdirSync(join(root, base)).filter((f) => f.endsWith(".gz"))) {
    const a = read(base, f),
      b = read(trial, f);
    for (let t = 0; t < 6; t++) {
      if (!a[t] || !b[t] || a[t].censored || b[t].censored) continue;
      for (let i = 0; i < 6; i++) {
        const x = a[t].racers[i],
          y = b[t].racers[i],
          delay = y.finish - x.finish;
        if (delay < 360) continue;
        const detail = (p, r) => ({
          finish: p.finish,
          side: classify(p, i, r.geometry),
          firstDry: p.firstDry,
          secondDry: p.secondDry,
          waterTicks: p.waterTicks,
          climbs: p.climbs,
          route: p.route,
          supports: p.supports,
          cables: p.cables,
          path: p.path?.filter((v, j, ar) => j % 4 === 0 || v[3] !== ar[j - 1]?.[3]),
        });
        details.push({
          room: a[t].room,
          turn: t + 1,
          seat: i + 1,
          delay,
          wpm: a[t].wpm[i],
          base: detail(x, a[t]),
          trial: detail(y, b[t]),
          baseDraws: a[t].draws,
          trialDraws: b[t].draws,
        });
      }
    }
  }
  result[pair] = details;
}
writeFileSync(out, gzipSync(JSON.stringify(result)));
