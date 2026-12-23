import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, base, trial] = process.argv.slice(2);
assert(root && base && trial);
const load = (g) => {
  const d = join(root, g),
    m = JSON.parse(readFileSync(join(d, "manifest.json")));
  return new Map(
    m.rooms.map((n) => [n, JSON.parse(gunzipSync(readFileSync(join(d, n + ".json.gz")))).rows]),
  );
};
const a = load(base),
  b = load(trial),
  ids = [...a.keys()].sort((x, y) => x - y);
assert.deepEqual(
  ids,
  [...b.keys()].sort((x, y) => x - y),
);
const first = (r) => Math.min(...(r?.racers ?? []).map((p) => p.finish ?? Infinity));
function paths(r, cut) {
  if (!r || r.censored) return [];
  return r.racers
    .map((p, i) => {
      const side = classify(p, i, r.geometry),
        cl = (p.climbs ?? []).find((c) => c.grip && c.cleared && c.landed);
      return {
        seat: i + 1,
        side: side ?? null,
        finish: p.finish,
        grip: cl?.tick ?? null,
        landed: cl?.landed?.tick ?? null,
      };
    })
    .filter((p) => p.finish != null && p.finish <= cut);
}
const close = (p) => p.some((x) => x.side === "left") && p.some((x) => x.side === "right");
const groups = {},
  changes = [];
for (const room of ids)
  for (let t = 0; t < 6; t++) {
    const x = a.get(room)[t],
      y = b.get(room)[t];
    if (!x || !y) continue;
    const offset = x.geometry.upperOffset,
      cut = first(x) + 120;
    const px = paths(x, cut),
      py = paths(y, cut),
      fx = close(px),
      fy = close(py);
    const ox = close(paths(x, first(x) + 120)),
      oy = close(paths(y, first(y) + 120));
    groups[offset] ??= {
      n: 0,
      fixed: [0, 0],
      own: [0, 0],
      gains: 0,
      losses: 0,
      left: [0, 0],
      right: [0, 0],
      firstDelay: 0,
    };
    const g = groups[offset];
    g.n++;
    g.fixed[0] += Number(fx);
    g.fixed[1] += Number(fy);
    g.own[0] += Number(ox);
    g.own[1] += Number(oy);
    g.gains += Number(!fx && fy);
    g.losses += Number(fx && !fy);
    for (const [i, p] of [px, py].entries()) {
      g.left[i] += p.filter((v) => v.side === "left").length;
      g.right[i] += p.filter((v) => v.side === "right").length;
    }
    if (Number.isFinite(first(x)) && Number.isFinite(first(y))) g.firstDelay += first(y) - first(x);
    if (fx !== fy || ox !== oy)
      changes.push({
        room,
        turn: t + 1,
        offset,
        cut,
        fixed: [fx, fy],
        own: [ox, oy],
        first: [first(x), first(y)],
        paths: [px, py],
      });
  }
console.log(JSON.stringify({ base, trial, groups, changes }, null, 2));
