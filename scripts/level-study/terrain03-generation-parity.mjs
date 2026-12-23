import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

// Compare native generation 11 against the identical geometry probe.
// Only the source generation and the private host's encoded header differ.
const [root, probe, native] = process.argv.slice(2);
assert(root && probe && native);
const read = (group, file) => JSON.parse(gunzipSync(readFileSync(join(root, group, file)))).rows;
let rounds = 0;
const files = (group) =>
  readdirSync(join(root, group))
    .filter((f) => /^\d+\.json\.gz$/.test(f))
    .sort();
assert.deepEqual(files(probe), files(native));
for (const file of files(native)) {
  const expected = read(probe, file),
    actual = read(native, file);
  assert.equal(actual.length, expected.length, file);
  for (let i = 0; i < actual.length; i++) {
    const a = actual[i],
      b = expected[i];
    assert.equal(a.geometry.generation, 11);
    assert.equal(b.geometry.generation, 10);
    assert(a.hash.startsWith("#race=7."));
    assert(b.hash.startsWith("#race=10."));
    a.geometry.generation = 10;
    a.hash = a.hash.replace("#race=7.", "#race=10.");
    for (const row of [a, b]) {
      for (const p of row.racers) if (p.cables) p.cables = p.cables.map((c) => c.slice(0, 9));
      for (const d of row.draws)
        if (d.attempt)
          for (const key of ["facing", "target", "initial", "postCheck"]) delete d.attempt[key];
    }
    assert.deepEqual(a, b, `${file} turn ${i + 1}`);
    rounds++;
  }
}
console.log(JSON.stringify({ probe, native, rooms: files(native).length, rounds }));
