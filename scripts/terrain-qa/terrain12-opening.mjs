import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

// Keep receipt verification after the original study’s file imports.

import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";

const root = "C:/Projects/GTFM-level-evidence/terrain-04";
const read = (g, f) => readFileSync(root + "/" + g + "/" + f);
const expected = JSON.parse(
  readFileSync("docs/level-design/terrain-04/qa/exclusions.json", "utf8").replace(/^\uFEFF/, ""),
).discovery;
const g = "discovery-actual12",
  m = JSON.parse(read(g, "manifest.json")),
  events = read(g, "events.jsonl").toString().trim().split(/\r?\n/).map(JSON.parse);
assert.deepEqual(m.rooms, expected);
assert(events.pop().complete);
let turns = 0;
for (const n of m.rooms) {
  const bytes = read(g, n + ".json.gz");
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    events.find((e) => e.room === n).sha256,
  );
  for (const r of JSON.parse(gunzipSync(bytes)).rows) {
    assert.deepEqual(JSON.parse(decodeURIComponent(r.hash.split(".")[1])), [
      r.profile,
      null,
      [],
      false,
      0,
    ]);
    const s = r.openingState;
    assert.equal(s.props, 0);
    assert(!s.parcel && !s.switch && !s.snacks && s.builds.every((n) => n === 0));
    assert.equal(r.racers.length, 6);
    turns++;
  }
}
console.log(
  JSON.stringify({
    rooms: m.rooms.length,
    turns,
    revision: m.revision,
    src: m.src,
    emptyOpening: true,
    hashesVerified: true,
  }),
);
