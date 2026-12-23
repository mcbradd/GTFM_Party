import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Preserve the original import order when resolving archived room traces.

import { join } from "node:path";
import { classify } from "../level-study/piers.mjs";

const [root, out] = process.argv.slice(2);
const read = (arm, file) => JSON.parse(gunzipSync(readFileSync(join(root, arm, file))));
const result = {
  rooms: 0,
  rounds: 0,
  upstream: 0,
  downstream: 0,
  logContacts: 0,
  controlLogContacts: 0,
  verifiedClimbs: 0,
  closeOpposite: 0,
  examples: [],
};
for (const file of readdirSync(join(root, "log72"))
  .filter((x) => x.endsWith(".json.gz"))
  .sort()) {
  const a = read("control", file),
    b = read("log72", file);
  result.rooms++;
  for (const [i, row] of b.rows.entries()) {
    const old = a.rows.find((r) => r.turn === row.turn),
      g = structuredClone(row.geometry),
      c = g.path.creek,
      log = g.path.solids.find((s) => s.kind === "log");
    const upstream = (row.profile % 6) % 2 === 0,
      delta = upstream ? 72 : -72;
    const oldLog = old.geometry.path.solids.find((s) => s.kind === "log");
    assert.equal(log.x, oldLog.x + delta);
    assert.equal(log.width, 132);
    assert.equal(log.y, 274);
    assert.equal(log.bottom, 320);
    assert(upstream ? c.left - log.x - log.width === 6 : log.x - c.right === 38);
    log.x -= delta;
    g.path.sections.find((s) => s.kind === "log").x -= delta;
    assert.deepEqual(g, old.geometry);
    assert.deepEqual(row.openingState, {
      props: 0,
      parcel: false,
      switch: false,
      snacks: 0,
      builds: [0, 0, 0, 0, 0, 0],
    });
    assert.deepEqual(JSON.parse(decodeURIComponent(row.hash.split(".")[1])), [
      row.profile,
      null,
      [],
      false,
      0,
    ]);
    result.rounds++;
    result[upstream ? "upstream" : "downstream"]++;
    result.logContacts += row.racers.filter((p) => p.logSupport?.ticks > 0).length;
    result.controlLogContacts += old.racers.filter((p) => p.logSupport?.ticks > 0).length;
    const sides = row.racers.map((p, j) => classify(p, j, row.geometry));
    result.verifiedClimbs += sides.filter(Boolean).length;
    const first = Math.min(...row.racers.map((p) => p.finish ?? Infinity));
    const near = sides.filter(
      (s, j) => s && row.racers[j].finish != null && row.racers[j].finish <= first + 120,
    );
    if (near.includes("left") && near.includes("right")) result.closeOpposite++;
    if (result.examples.length < 6) {
      const j = row.racers.findIndex((p) => p.logSupport?.ticks > 0 && p.finish != null);
      if (j >= 0) {
        const p = row.racers[j];
        result.examples.push({
          room: row.room,
          turn: row.turn,
          seat: j + 1,
          logContact: p.logSupport,
          firstClimb: sides[j],
          finish: p.finish,
        });
      }
    }
  }
}
writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
