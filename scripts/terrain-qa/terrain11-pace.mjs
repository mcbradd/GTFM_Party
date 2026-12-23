import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const [root, a, b, out] = process.argv.slice(2);
const rooms = JSON.parse(readFileSync(root + "/" + a + "/manifest.json")).rooms;
const read = (g, n) =>
  JSON.parse(gunzipSync(readFileSync(root + "/" + g + "/" + n + ".json.gz"))).rows;
const median = (a) => {
  a.sort((x, y) => x - y);
  return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2;
};
let firstA = [],
  firstB = [],
  lastA = [],
  lastB = [],
  severe = [];
for (const n of rooms) {
  const x = read(a, n),
    y = read(b, n);
  for (let t = 0; t < 6; t++) {
    const p = x[t],
      q = y[t];
    if (!p || !q || p.censored || q.censored) continue;
    const aa = p.racers.map((r) => r.finish),
      bb = q.racers.map((r) => r.finish);
    firstA.push(Math.min(...aa));
    firstB.push(Math.min(...bb));
    lastA.push(Math.max(...aa));
    lastB.push(Math.max(...bb));
    for (let i = 0; i < 6; i++) {
      const u = p.racers[i],
        v = q.racers[i],
        d = v.finish - u.finish;
      if (d < 360) continue;
      const summary = (r) => ({
        finish: r.finish,
        waterTicks: r.waterTicks,
        supports: r.supports,
        firstDry: r.firstDry,
        secondDry: r.secondDry,
        millTick: r.millTick,
        roof: r.roof,
        credits: r.credits?.at(-1),
        climbs: r.climbs?.map((c) => ({
          tick: c.tick,
          failed: c.failed,
          cleared: c.cleared,
          landed: c.landed?.tick,
        })),
        lastRoute: r.route?.slice(-3),
      });
      severe.push({
        room: n,
        turn: t + 1,
        seat: i + 1,
        delay: d,
        live: summary(u),
        candidate: summary(v),
      });
    }
  }
}
const first = [median(firstA), median(firstB)],
  last = [median(lastA), median(lastB)];
writeFileSync(
  out,
  JSON.stringify(
    { first, last, firstDelta: first[1] / first[0] - 1, lastDelta: last[1] / last[0] - 1, severe },
    null,
    2,
  ) + "\n",
);
