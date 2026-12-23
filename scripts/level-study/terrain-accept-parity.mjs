import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [root] = process.argv.slice(2);
for (const [old, actual, generation] of [
  ["controlPath", "liveAcceptance", 7],
  ["minus120Path", "candidateDiscovery", 9],
]) {
  const read = (group, file) => JSON.parse(gunzipSync(readFileSync(join(root, group, file)))).rows;
  let n = 0;
  for (const file of readdirSync(join(root, old)).filter((f) => f.endsWith(".gz"))) {
    const a = read(old, file),
      b = read(actual, file);
    for (const r of b) assert.equal(r.geometry.generation, generation);
    for (const rows of [a, b])
      for (const r of rows) {
        delete r.hash;
        delete r.geometry.generation;
      }
    assert.deepEqual(a, b, file);
    n++;
  }
  console.log(old, actual, n, "identical gameplay");
}
