import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const excluded = new Set(
  JSON.parse(
    readFileSync(new URL("../../docs/level-design/terrain-03/prior-rooms.json", import.meta.url)),
  ),
);
const [stage, startText = "0", blocksText = "6"] = process.argv.slice(2);
assert(["discovery", "fresh"].includes(stage));
const start = Number(startText),
  blocks = Number(blocksText);
assert(Number.isInteger(start) && start >= 0 && Number.isInteger(blocks) && blocks > 0);
const rank = (n) =>
  createHash("sha256")
    .update("GTFM_Party terrain-03 " + stage + " " + n)
    .digest("hex");
const groups = Array.from({ length: 7 }, () => []);
for (let n = stage === "discovery" ? 0 : 32768; n < (stage === "discovery" ? 32768 : 65536); n++)
  if (!excluded.has(n)) groups[n % 7].push([rank(n), n]);
for (const g of groups) g.sort(([a], [b]) => a.localeCompare(b));
const rooms = [];
for (let i = start; i < start + blocks; i++) {
  const row = groups.map((g) => g[i][1]);
  row.sort((a, b) => rank("order " + a).localeCompare(rank("order " + b)));
  rooms.push(...row);
}
assert.equal(new Set(rooms).size, 7 * blocks);
console.log(JSON.stringify({ [stage]: rooms }));
