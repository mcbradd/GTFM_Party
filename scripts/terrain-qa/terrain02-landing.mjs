import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Preserve the original import order when resolving archived room traces.

import { join } from "node:path";
import { classify } from "../level-study/piers.mjs";

const [root, out] = process.argv.slice(2),
  read = (arm, file) => JSON.parse(gunzipSync(readFileSync(join(root, arm, file))));
const result = {
  rooms: 0,
  rounds: 0,
  moved: 0,
  foundationBedToBank: 0,
  foundationBankToBed: 0,
  bearings: 0,
  minBearingMargin: Infinity,
  climbs: 0,
  closeOpposite: 0,
  examples: [],
};
for (const file of readdirSync(join(root, "landing48"))
  .filter((x) => x.endsWith(".json.gz"))
  .sort()) {
  const a = read("control", file),
    b = read("landing48", file);
  result.rooms++;
  for (const row of b.rows) {
    const old = a.rows.find((r) => r.turn === row.turn),
      g = structuredClone(row.geometry);
    const first = g.shelves.filter((s) => s.kind === "viaduct").sort((a, b) => b.y - a.y)[0];
    assert.equal(first.width, 608);
    const shift = g.upperOffset ? 48 : 0;
    const oldFirst = old.geometry.shelves
      .filter((s) => s.kind === "viaduct")
      .sort((a, b) => b.y - a.y)[0];
    assert.equal(first.x, oldFirst.x + shift);
    assert.equal(first.bearings.length, 1);
    assert.equal(first.bearings[0].x, oldFirst.bearings[0].x + shift);
    const foot = first.bearings[0],
      c = g.path.creek;
    const wet =
      (foot.x + foot.half > 340 && foot.x - foot.half < 660) ||
      (foot.x + foot.half > c.left && foot.x - foot.half < c.right);
    assert.equal(foot.floor, wet ? 416 : 320);
    assert.equal(foot.foot, wet ? "bed" : "bank");
    if (foot.foot !== oldFirst.bearings[0].foot)
      result[foot.foot === "bank" ? "foundationBedToBank" : "foundationBankToBed"]++;
    first.x -= shift;
    foot.x -= shift;
    foot.floor = oldFirst.bearings[0].floor;
    foot.foot = oldFirst.bearings[0].foot;
    assert.deepEqual(g, old.geometry);
    assert.deepEqual(row.openingState, {
      props: 0,
      parcel: false,
      switch: false,
      snacks: 0,
      builds: [0, 0, 0, 0, 0, 0],
    });
    const real = row.geometry;
    for (const s of real.shelves)
      for (const b of s.bearings) {
        if (b.foot === "bank" || b.foot === "bed") continue;
        const parents = real.shelves.filter(
          (p) =>
            p.kind === b.foot &&
            p.y === b.floor &&
            b.x - b.half >= p.x &&
            b.x + b.half <= p.x + p.width,
        );
        assert(parents.length);
        result.bearings++;
        if (
          parents.includes(
            real.shelves.filter((s) => s.kind === "viaduct").sort((a, b) => b.y - a.y)[0],
          )
        ) {
          const p = parents.find((p) => p.y === b.floor);
          result.minBearingMargin = Math.min(
            result.minBearingMargin,
            b.x - b.half - p.x,
            p.x + p.width - b.x - b.half,
          );
        }
      }
    result.rounds++;
    if (shift) result.moved++;
    const sides = row.racers.map((p, i) => classify(p, i, real));
    result.climbs += sides.filter(Boolean).length;
    const firstFinish = Math.min(...row.racers.map((p) => p.finish ?? Infinity));
    const close = sides.filter(
      (s, i) => s && row.racers[i].finish != null && row.racers[i].finish <= firstFinish + 120,
    );
    if (close.includes("left") && close.includes("right")) result.closeOpposite++;
    if (result.examples.length < 6 && shift && close.length) {
      result.examples.push({ room: row.room, turn: row.turn, shift, close });
    }
  }
}
writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
