import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [root, report, base, candidate] = process.argv.slice(2);
const severe = JSON.parse(readFileSync(report)).comparison.severe;
const read = (g, n) => JSON.parse(gunzipSync(readFileSync(join(root, g, n + ".json.gz")))).rows;
const out = severe.map((e) => {
  const a = read(base, e.room)[e.turn - 1],
    b = read(candidate, e.room)[e.turn - 1],
    i = e.seat - 1;
  const describe = (r) => ({
    finish: r.racers[i].finish,
    used: r.racers[i].used,
    water: r.racers[i].waterTicks,
    route: r.racers[i].route,
    supports: r.racers[i].supports,
    draws: r.draws
      .filter((d) => d.seat === i)
      .map((d) => ({
        phrase: d.phrase,
        tick: d.tick,
        x: d.x,
        accepted: d.accepted,
        reason: d.attempt?.reason,
        corrections: d.corrections,
      })),
  });
  return { ...e, base: describe(a), candidate: describe(b) };
});
console.log(JSON.stringify(out, null, 2));
