import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const root = process.argv[3] ?? "C:/Projects/GTFM-level-evidence/terrain-04",
  out = process.argv[2];
const result = {};
for (const g of [
  "fresh-live",
  "fresh-original",
  "fresh-prior9",
  "fresh-trial10",
  "fresh-actual11",
  "fresh-actual12",
]) {
  const m = JSON.parse(readFileSync(root + "/" + g + "/manifest.json")),
    stalls = [];
  let full = 0,
    complete = 0,
    partial = 0,
    missing = 0;
  for (const n of m.rooms) {
    const rows = JSON.parse(gunzipSync(readFileSync(root + "/" + g + "/" + n + ".json.gz"))).rows;
    if (rows.length === 6 && rows.every((r) => !r.censored)) full++;
    missing += 6 - rows.length;
    for (const r of rows) {
      if (r.censored) {
        partial++;
        stalls.push([n, r.turn, r.racers.flatMap((p, i) => (p.finish == null ? [i + 1] : []))]);
      } else complete++;
    }
  }
  result[g] = { rooms: m.rooms.length, full, complete, partial, missing, stalls };
}
writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
