import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { verifyTerrain } from "./terrain-geometry.mjs";

const [root, base = "controlPath", candidate = "minus120Path"] = process.argv.slice(2);
function load(group, arm) {
  const map = new Map();
  for (const file of readdirSync(join(root, group)).filter((f) => f.endsWith(".gz"))) {
    const { rows } = JSON.parse(gunzipSync(readFileSync(join(root, group, file))));
    for (const r of rows) {
      verifyTerrain(r.geometry, r.profile, arm);
      const opening = JSON.parse(decodeURIComponent(r.hash.split(".").slice(1).join(".")));
      assert.deepEqual(opening, [r.profile, null, [], false, 0]);
      assert.deepEqual(r.openingState, {
        props: 0,
        parcel: false,
        switch: false,
        snacks: 0,
        builds: [0, 0, 0, 0, 0, 0],
      });
      map.set(r.room + "/" + r.turn, r);
    }
  }
  return map;
}
function classify(r, cutoff) {
  const { left, right } = r.geometry.path.creek;
  const riders = [];
  for (const [seat, p] of r.racers.entries())
    for (const c of p.cables ?? []) {
      const distance =
        c[7] > 0 && !c[8] ? Math.max(0, Math.min(c[6], right) - Math.max(c[5], left)) : 0;
      if (distance >= 120)
        riders.push({
          seat: seat + 1,
          from: c[5],
          to: c[6],
          distance,
          finish: p.finish,
          name: c[1],
          forwardSteps: c[7],
          reverseSteps: c[8],
        });
    }
  const ids = new Set(riders.map((p) => p.seat - 1));
  const first = Math.min(...r.racers.map((p) => p.finish ?? Infinity));
  const limit = cutoff ?? first + 120;
  const close =
    r.racers.some((p, i) => ids.has(i) && p.finish !== null && p.finish <= limit) &&
    r.racers.some((p, i) => !ids.has(i) && p.finish !== null && p.finish <= limit);
  return { riders, first: Number.isFinite(first) ? first : null, close };
}
const a = load(base, "control"),
  b = load(candidate, "minus120");
let matched = 0,
  baseClose = 0,
  candidateClose = 0,
  originalCutoff = 0,
  riderCount = 0,
  allClose = 0;
const events = [];
for (const [key, r] of b) {
  const result = classify(r);
  riderCount += result.riders.length;
  allClose += Number(result.close);
  const old = a.get(key);
  if (old && !old.censored && !r.censored) {
    matched++;
    const before = classify(old);
    baseClose += Number(before.close);
    candidateClose += Number(result.close);
    const atOld = classify(r, before.first + 120);
    originalCutoff += Number(atOld.close);
    if (result.riders.length)
      events.push({
        room: r.room,
        turn: r.turn,
        oldFirst: before.first,
        ...result,
        oldCutoffClose: atOld.close,
      });
  }
}
console.log(
  JSON.stringify(
    {
      baseRounds: a.size,
      candidateRounds: b.size,
      matched,
      baseClose,
      candidateClose,
      originalCutoff,
      riderCount,
      allClose,
      events,
    },
    null,
    2,
  ),
);
