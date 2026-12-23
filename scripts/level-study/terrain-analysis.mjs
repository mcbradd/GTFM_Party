import fs from "node:fs";
import z from "node:zlib";
import { classify } from "../level-study/piers.mjs";

const dir = process.argv[2],
  order = [
    12067, 15949, 25096, 1514, 26170, 13762, 21775, 11646, 27173, 29018, 22208, 28449, 15318, 2968,
    6174, 15791, 30626, 27598, 14166, 5008, 2130,
  ];
const sum = {
  rooms: 0,
  complete: 0,
  rounds: 0,
  stalls: [],
  closePiers: 0,
  classified: { left: 0, right: 0, unknown: 0 },
  blocks: [],
  first: [],
  last: [],
  wet: [0, 0],
  log: 0,
};
for (let b = 0; b < 3; b++)
  sum.blocks.push({ left: 0, right: 0, unknown: 0, exposure: { left: 0, right: 0, unknown: 0 } });
for (let n = 0; n < order.length; n++) {
  const room = order[n],
    d = JSON.parse(z.gunzipSync(fs.readFileSync(dir + "/" + room + ".json.gz")));
  sum.rooms++;
  if (d.rows.length === 6 && d.rows.every((r) => !r.censored)) sum.complete++;
  for (const r of d.rows) {
    sum.rounds++;
    const first = Math.min(...r.racers.map((p) => p.finish ?? Infinity)),
      last = Math.max(...r.racers.map((p) => p.finish ?? Infinity));
    if (Number.isFinite(first)) sum.first.push(first);
    if (Number.isFinite(last)) sum.last.push(last);
    if (r.censored)
      sum.stalls.push([
        room,
        r.turn,
        r.racers.map((p, i) => (p.finish == null ? i : null)).filter((i) => i != null),
      ]);
    const sides = r.racers.map((p, i) => classify(p, i, r.geometry) ?? "unknown");
    for (let i = 0; i < 6; i++) {
      const side = sides[i];
      sum.classified[side]++;
      sum.blocks[Math.floor(n / 7)].exposure[side]++;
      sum.wet[0] += r.racers[i].waterTicks?.[0] ?? 0;
      sum.wet[1] += r.racers[i].waterTicks?.[1] ?? 0;
      if (r.racers[i].logSupport) sum.log++;
    }
    const winners = r.racers
      .map((p, i) => (p.finish === first ? i : null))
      .filter((i) => i != null);
    if (Number.isFinite(first) && winners.length)
      for (const i of winners) sum.blocks[Math.floor(n / 7)][sides[i]] += 1 / winners.length;
    if (
      sides.includes("left") &&
      sides.includes("right") &&
      ["left", "right"].every((s) =>
        r.racers.some((p, i) => sides[i] === s && p.finish != null && p.finish <= first + 120),
      )
    )
      sum.closePiers++;
  }
}
const median = (a) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)];
sum.firstMedian = median(sum.first);
sum.lastMedian = median(sum.last);
delete sum.first;
delete sum.last;
console.log(JSON.stringify(sum, null, 2));
