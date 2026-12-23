import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [root, base, candidate] = process.argv.slice(2);
assert(root && base && candidate);
const manifest = (g) => JSON.parse(readFileSync(join(root, g, "manifest.json")));
const rooms = manifest(base).rooms;
assert.deepEqual(manifest(candidate).rooms, rooms);
const rows = (g, n) => JSON.parse(gunzipSync(readFileSync(join(root, g, n + ".json.gz")))).rows;
let turns = 0;
for (const n of rooms) {
  const a = rows(base, n),
    b = rows(candidate, n);
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) {
    assert.equal(a[i].geometry.generation, 10);
    assert.equal(b[i].geometry.generation, 12);
    assert(b[i].hash.startsWith("#race=12."));
    b[i].geometry.generation = 10;
    b[i].hash = b[i].hash.replace("#race=12.", "#race=10.");
    assert.deepEqual(b[i], a[i], `room ${n} turn ${i + 1}`);
    turns++;
  }
}
console.log(JSON.stringify({ base, candidate, rooms: rooms.length, turns }));
