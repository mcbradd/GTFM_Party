import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, ...groups] = process.argv.slice(2);
for (const group of groups) {
  let starts = { left: 0, right: 0, other: 0 },
    wins = { left: 0, right: 0, other: 0 },
    close = 0,
    both = 0,
    byTurn = Array.from({ length: 6 }, () => ({ left: 0, right: 0, other: 0 }));
  for (const f of readdirSync(join(root, group)).filter((f) => f.endsWith(".gz"))) {
    const { rows } = JSON.parse(gunzipSync(readFileSync(join(root, group, f))));
    for (const r of rows) {
      const sides = r.racers.map((p, i) => classify(p, i, r.geometry) ?? "other");
      const first = Math.min(...r.racers.map((p) => p.finish ?? Infinity));
      const winners = r.racers.map((p, i) => (p.finish === first ? i : -1)).filter((i) => i >= 0);
      sides.forEach((s, i) => {
        starts[s]++;
        byTurn[r.turn - 1][s]++;
        if (winners.includes(i)) wins[s] += 1 / winners.length;
      });
      const near = sides.filter(
        (s, i) => r.racers[i].finish !== null && r.racers[i].finish <= first + 120,
      );
      if (near.includes("left") && near.includes("right")) close++;
      if (sides.includes("left") && sides.includes("right")) both++;
    }
  }
  console.log(JSON.stringify({ group, starts, wins, closeOpposite: close, both, byTurn }));
}
