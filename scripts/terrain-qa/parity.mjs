import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Keep receipt verification after the original study’s file imports.

import { createHash } from "node:crypto";

const [np, hp, out] = process.argv.slice(2),
  nb = readFileSync(np),
  hb = readFileSync(hp);
const n = JSON.parse(gunzipSync(nb)),
  h = JSON.parse(gunzipSync(hb));
const sha = (b) => createHash("sha256").update(b).digest("hex");
assert.equal(n.src, process.env.SRC_TREE ?? "6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95");
assert.equal(n.room, h.room);
assert.deepEqual(n.errors, []);
const canonical = (a) =>
  a.map((s) => s.replace(/^(equip |fixed |long )/, "").replace(/^wings$/, "wing")).sort();
const checked = n.completed.map((r) => {
  const row = h.rows.find((q) => q.turn === r.maker + 1);
  assert(row && !row.censored);
  assert.equal(r.props, 0);
  assert.deepEqual(row.openingState, {
    props: 0,
    parcel: false,
    switch: false,
    snacks: 0,
    builds: [0, 0, 0, 0, 0, 0],
  });
  assert.equal(r.profile, row.profile);
  assert.equal(r.ticks, row.ticks);
  assert.deepEqual(
    r.finish,
    row.racers.map((p) => p.finish),
  );
  assert.deepEqual(
    r.held.map(canonical),
    row.racers.map((p) => canonical(p.used)),
  );
  return { turn: r.maker + 1, ticks: r.ticks, finish: r.finish };
});
assert(checked.length > 0);
writeFileSync(
  out,
  JSON.stringify(
    {
      room: n.room,
      src: n.src,
      nativeSha: sha(nb),
      hostSha: sha(hb),
      checked,
      fullMatch: checked.length === 6,
    },
    null,
    2,
  ) + "\n",
);
