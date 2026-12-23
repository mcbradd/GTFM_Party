import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { gunzipSync } from "node:zlib";

const root = process.argv[2];
assert(root);
const load = (g) => {
  const dir = join(root, g),
    m = JSON.parse(readFileSync(join(dir, "manifest.json")));
  return new Map(
    m.rooms.map((n) => [n, JSON.parse(gunzipSync(readFileSync(join(dir, n + ".json.gz")))).rows]),
  );
};
const live = load("discovery-live"),
  full = load("discovery-trial10");
const result = {};
for (const name of ["discovery-zero24", "discovery-other104"]) {
  const probe = load(name),
    groups = {};
  assert.deepEqual([...probe.keys()].sort(), [...live.keys()].sort());
  for (const [room, rows] of probe)
    for (let t = 0; t < 6; t++) {
      const a = live.get(room)[t],
        b = full.get(room)[t],
        p = rows[t];
      const offset = a.geometry.upperOffset;
      const changed = name === "discovery-zero24" ? offset === 0 : offset !== 0;
      const target = changed ? b : a;
      groups[offset] ??= { turns: 0, matching: 0, fields: {} };
      const g = groups[offset];
      g.turns++;
      let matches = true;
      for (const key of [
        "geometry",
        "racers",
        "ticks",
        "openingState",
        "draws",
        "shore",
        "wpm",
        "censored",
      ]) {
        const clean = (v) =>
          key === "geometry"
            ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== "generation"))
            : v;
        if (!isDeepStrictEqual(clean(p[key]), clean(target[key]))) {
          matches = false;
          g.fields[key] = (g.fields[key] ?? 0) + 1;
        }
      }
      g.matching += Number(matches);
    }
  result[name] = groups;
}
console.log(JSON.stringify(result, null, 2));
