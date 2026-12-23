import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const stage = process.argv[2];
assert(["discovery", "fresh"].includes(stage), "Use discovery or fresh");
const docs = new URL("../../docs/level-design/terrain-04/", import.meta.url);
const read = (p) => readFileSync(new URL(p, docs), "utf8");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const textHash = (p) => hash(read(p).replace(/\r\n/g, "\n"));
if (stage === "fresh") {
  // This file is recorded after independent signoffs and native verification.
  const auth = JSON.parse(read("fresh-authorization.json"));
  assert.equal(auth.protocolSha256, textHash("protocol.md"));
  assert.equal(auth.specSha256, textHash("spec-v2.md"));
  assert.match(auth.implementation, /^[0-9a-f]{40}$/);
  assert.deepEqual([...new Set(auth.reviews.map((r) => r.role))].sort(), [
    "art",
    "design",
    "programming",
  ]);
  for (const r of auth.reviews) assert.match(r.commit, /^[0-9a-f]{40}$/);
}
const excluded = new Set(JSON.parse(read("excluded.json")));
const rank = (n) => hash(`GTFM_Party terrain-04 ${stage} ${n}`);
const lo = stage === "discovery" ? 0 : 32768;
const hi = stage === "discovery" ? 32768 : 65536;
const groups = Array.from({ length: 7 }, () => []);
for (let n = lo; n < hi; n++) if (!excluded.has(n)) groups[n % 7].push(n);
for (const g of groups) g.sort((a, b) => rank(a).localeCompare(rank(b)) || a - b);
const blocks = stage === "discovery" ? 3 : 24;
assert(groups.every((g) => g.length >= blocks));
const rooms = [];
for (let i = 0; i < blocks; i++) {
  const block = groups.map((g) => g[i]);
  block.sort((a, b) => rank(`order ${a}`).localeCompare(rank(`order ${b}`)) || a - b);
  rooms.push(...block);
}
assert.equal(new Set(rooms).size, blocks * 7);
console.log(JSON.stringify({ [stage]: rooms }));
