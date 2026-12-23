// Independent terrain-only room draws. Preserve previous observed room exclusions.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const base = new URL("../../docs/level-design/", import.meta.url);
const read = (path) => readFileSync(new URL(path, base));
const unzip = (path) => JSON.parse(gunzipSync(read(path)));
const excluded = new Set(JSON.parse(read("initial-01/excluded.json")));
// Earlier loop profiles encode a room and turn. Also exclude direct room IDs
// where an earlier study used a profile as a room seed.
for (const path of [
  "loop-01/evidence/profiles.json",
  "loop-01/extended/profiles.json",
  "loop-02/evidence/profiles.json",
  "loop-03/evidence/profiles.json",
]) {
  for (const profile of JSON.parse(read(path))) {
    excluded.add(Math.floor(profile / 6));
    if (profile < 65536) excluded.add(profile);
  }
}

for (const group of Object.values(JSON.parse(read("initial-02/evidence/receipts.json"))))
  for (const room of Object.keys(group.receipts)) excluded.add(Number(room));
for (const group of Object.values(unzip("initial-02/trial-70e8660/receipts.json.gz")))
  for (const room of group.manifest.rooms) excluded.add(room);
for (const group of Object.values(unzip("initial-03/receipts.json.gz")))
  for (const room of group.manifest.rooms) excluded.add(room);
const [stage, startText = "0", blocksText = "3"] = process.argv.slice(2);
assert(["discovery", "fresh"].includes(stage));
const start = Number(startText),
  blocks = Number(blocksText);
assert(Number.isInteger(start) && start >= 0 && Number.isInteger(blocks) && blocks > 0);
const rank = (x) =>
  createHash("sha256")
    .update("GTFM_Party terrain-01 " + stage + " " + x)
    .digest("hex");
const groups = Array.from({ length: 7 }, () => []);
for (
  let room = stage === "discovery" ? 0 : 32768;
  room < (stage === "discovery" ? 32768 : 65536);
  room++
)
  if (!excluded.has(room)) groups[room % 7].push([rank(room), room]);
for (const group of groups) group.sort(([a], [b]) => a.localeCompare(b));
const rooms = [];
for (let block = start; block < start + blocks; block++) {
  const row = groups.map((g) => g[block][1]);
  row.sort((a, b) => rank("order " + a).localeCompare(rank("order " + b)));
  rooms.push(...row);
}
assert.equal(new Set(rooms).size, blocks * 7);
console.log(JSON.stringify({ [stage]: rooms }));
