import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, ...groups] = process.argv.slice(2),
  output = {};
for (const group of groups) {
  const alignments = {},
    unclassified = [];
  for (const file of readdirSync(join(root, group)).filter((f) => f.endsWith(".gz"))) {
    const { rows } = JSON.parse(gunzipSync(readFileSync(join(root, group, file))));
    for (const row of rows) {
      const offset = row.geometry.upperOffset;
      alignments[offset] ??= {
        starts: { left: 0, right: 0, other: 0 },
        firsts: { left: 0, right: 0, other: 0 },
        close: 0,
        both: 0,
      };
      const a = alignments[offset];
      const sides = row.racers.map((p, i) => classify(p, i, row.geometry) ?? "other");
      const first = Math.min(...row.racers.map((p) => p.finish ?? Infinity));
      const winners = row.racers.map((p, i) => (p.finish === first ? i : -1)).filter((i) => i >= 0);
      sides.forEach((side, i) => {
        a.starts[side]++;
        if (winners.includes(i)) a.firsts[side] += 1 / winners.length;
        if (side === "other") {
          const p = row.racers[i],
            entry = p.climbs.find(
              (c) =>
                p.route[0] && c.tick > p.route[0][0] && c.before > 0 && c.after === c.before - 1,
            );
          unclassified.push({
            room: row.room,
            turn: row.turn,
            seat: i + 1,
            finish: p.finish,
            reason: !entry
              ? "no qualifying first launch"
              : (entry.failed ?? (!entry.landed ? "no landing" : "other classification condition")),
            entry,
          });
        }
      });
      const near = sides.filter(
        (s, i) => row.racers[i].finish !== null && row.racers[i].finish <= first + 120,
      );
      if (!row.censored && near.includes("left") && near.includes("right")) a.close++;
      if (sides.includes("left") && sides.includes("right")) a.both++;
    }
  }
  output[group] = { alignments, unclassified };
}
console.log(JSON.stringify(output, null, 2));
