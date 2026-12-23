import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const base = new URL("../../docs/level-design/", import.meta.url);
const read = (p) => readFileSync(new URL(p, base));
const excluded = new Set(JSON.parse(read("initial-01/excluded.json")));
for (const path of [
  "loop-01/evidence/profiles.json",
  "loop-01/extended/profiles.json",
  "loop-02/evidence/profiles.json",
  "loop-03/evidence/profiles.json",
])
  for (const p of JSON.parse(read(path))) {
    excluded.add(Math.floor(p / 6));
    if (p < 65536) excluded.add(p);
  }
for (const g of Object.values(JSON.parse(read("initial-02/evidence/receipts.json"))))
  for (const n of Object.keys(g.receipts)) excluded.add(+n);
for (const p of [
  "initial-02/trial-70e8660/receipts.json.gz",
  "initial-03/receipts.json.gz",
  "terrain-01/accept-receipts.json.gz",
])
  for (const g of Object.values(JSON.parse(gunzipSync(read(p)))))
    for (const n of g.manifest.rooms) excluded.add(n);
const [stage, st = "0", bt = "3"] = process.argv.slice(2);
assert(["discovery", "fresh"].includes(stage));
const rank = (n) =>
  createHash("sha256")
    .update("GTFM_Party terrain-02 " + stage + " " + n)
    .digest("hex");
const groups = Array.from({ length: 7 }, () => []);
for (let n = stage === "discovery" ? 0 : 32768; n < (stage === "discovery" ? 32768 : 65536); n++)
  if (!excluded.has(n)) groups[n % 7].push([rank(n), n]);
for (const g of groups) g.sort(([a], [b]) => a.localeCompare(b));
const rooms = [];
for (let i = +st; i < +st + +bt; i++) {
  const row = groups.map((g) => g[i][1]);
  row.sort((a, b) => rank("order " + a).localeCompare(rank("order " + b)));
  rooms.push(...row);
}
assert.equal(new Set(rooms).size, 7 * Number(bt));
console.log(JSON.stringify({ [stage]: rooms }));
