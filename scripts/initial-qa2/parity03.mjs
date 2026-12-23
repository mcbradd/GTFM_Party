import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Keep hashing after the archived file imports.

import { createHash } from "node:crypto";

const [nativePath, hostPath, output] = process.argv.slice(2);
const read = (p) => readFileSync(p);
const sha = (b) => createHash("sha256").update(b).digest("hex");
const nb = read(nativePath),
  hb = read(hostPath);
const native = JSON.parse(gunzipSync(nb)),
  host = JSON.parse(gunzipSync(hb));
assert.equal(native.src, "6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95");
assert.equal(native.room, host.room);
assert.deepEqual(native.errors, []);
const checked = native.completed.map((n) => {
  const h = host.rows.find((r) => r.maker === n.maker);
  assert(h && !h.censored);
  assert.deepEqual(
    n.finish,
    h.racers.map((r) => r.finish),
  );
  assert.deepEqual(n.scores, h.scores);
  assert.deepEqual(n.totals, h.totals);
  assert.equal(n.ticks, h.ticks);
  assert.equal(n.accepted.length, h.draws.filter((d) => d.accepted).length);
  const canonical = (items) =>
    items.map((s) => s.replace(/^(equip |fixed )/, "").replace(/^wings$/, "wing")).sort();
  assert.deepEqual(
    n.held.map(canonical),
    h.racers.map((r) => canonical(r.used)),
  );
  return {
    maker: n.maker,
    ticks: n.ticks,
    finish: n.finish,
    scores: n.scores,
    accepted: n.accepted.length,
  };
});
assert(checked.length > 0);
const receipt = {
  room: native.room,
  src: native.src,
  nativeSha: sha(nb),
  hostSha: sha(hb),
  checked,
  fullMatch: checked.length === 6,
};
writeFileSync(output, JSON.stringify(receipt, null, 2) + "\n");
