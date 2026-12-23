import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [root, ...pairs] = process.argv.slice(2),
  result = {};
for (const pair of pairs) {
  const [a, b] = pair.split(":");
  let rounds = 0;
  const read = (g, f) => JSON.parse(gunzipSync(readFileSync(join(root, g, f)))).rows;
  function normalized(r) {
    for (const p of r.racers) if (p.cables) p.cables = p.cables.map((c) => c.slice(0, 9));
    for (const d of r.draws)
      if (d.attempt)
        for (const k of ["facing", "target", "initial", "postCheck"]) delete d.attempt[k];
    return r;
  }
  for (const f of readdirSync(join(root, b)).filter((f) => f.endsWith(".gz"))) {
    const x = read(a, f),
      y = read(b, f);
    assert.equal(x.length, y.length);
    for (let i = 0; i < x.length; i++) {
      assert.deepEqual(normalized(x[i]), normalized(y[i]), pair + " " + f + " " + i);
      rounds++;
    }
  }
  result[pair] = rounds;
}
console.log(JSON.stringify(result, null, 2));
