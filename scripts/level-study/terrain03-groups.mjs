import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, anchor, ...pairs] = process.argv.slice(2);
assert(root && anchor && pairs.length);
function load(group) {
  const dir = join(root, group),
    m = JSON.parse(readFileSync(join(dir, "manifest.json")));
  return new Map(
    m.rooms.map((n) => [n, JSON.parse(gunzipSync(readFileSync(join(dir, n + ".json.gz")))).rows]),
  );
}
const live = load(anchor),
  first = (r) => Math.min(...r.racers.map((p) => p.finish ?? Infinity)),
  out = {};
const stat = () => ({
  starts: 0,
  access: 0,
  left: 0,
  right: 0,
  roof: 0,
  wet: [0, 0],
  long: [0, 0],
  finish: 0,
});
function add(s, r) {
  for (const [i, p] of r.racers.entries()) {
    s.starts++;
    s.finish += Number(p.finish !== null);
    s.roof += Number(!!p.roof);
    const side = classify(p, i, r.geometry);
    s.access += Number(!!side);
    if (side) s[side]++;
    for (let k = 0; k < 2; k++) {
      const [l, h] = k
        ? [r.geometry.path.creek.left, r.geometry.path.creek.right]
        : [r.shore.near, r.shore.far];
      const supported = (p.supports ?? []).some(
        (a) => Math.max(a[4], a[5]) >= l && Math.min(a[4], a[5]) <= h,
      );
      s.wet[k] += p.waterTicks[k];
      s.long[k] += Number(p.waterTicks[k] > 36 && !supported);
    }
  }
}
function close(r, cut) {
  if (!r || r.censored || !Number.isFinite(cut)) return 0;
  const sides = r.racers.map((p, i) =>
    p.finish !== null && p.finish <= cut ? classify(p, i, r.geometry) : null,
  );
  return Number(sides.includes("left") && sides.includes("right"));
}
for (const pair of pairs) {
  const [a, b] = pair.split(":"),
    x = load(a),
    y = load(b);
  const groups = Array.from({ length: 7 }, () => ({
    scheduled: 0,
    joint: 0,
    fixed: [0, 0],
    own: [0, 0],
    stats: [stat(), stat()],
  }));
  for (const [room, ls] of live)
    for (let t = 0; t < 6; t++) {
      const l = ls[t],
        u = x.get(room)[t],
        v = y.get(room)[t];
      const profile = room * 6 + t,
        k = (profile * 137 + Math.floor(profile / 6)) % 7,
        g = groups[k];
      g.scheduled++;
      for (const [i, r] of [u, v].entries()) {
        g.fixed[i] += close(r, first(l) + 120);
        g.own[i] += close(r, r ? first(r) + 120 : Infinity);
      }
      if (!u || !v || u.censored || v.censored) continue;
      g.joint++;
      add(g.stats[0], u);
      add(g.stats[1], v);
    }
  out[pair] = groups;
}
console.log(JSON.stringify(out, null, 2));
