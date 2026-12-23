import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, anchor, ...pairs] = process.argv.slice(2);
assert(root && anchor && pairs.length);
function load(group) {
  const dir = join(root, group),
    manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
  return new Map(
    manifest.rooms.map((room) => [
      room,
      JSON.parse(gunzipSync(readFileSync(join(dir, room + ".json.gz")))).rows,
    ]),
  );
}
const live = load(anchor),
  first = (r) => Math.min(...(r?.racers ?? []).map((p) => p.finish ?? Infinity));
function close(r, cut, observed = false) {
  if (!r || (!observed && r.censored) || !Number.isFinite(cut)) return 0;
  const sides = r.racers.map((p, i) =>
    p.finish !== null && p.finish <= cut ? classify(p, i, r.geometry) : null,
  );
  return Number(sides.includes("left") && sides.includes("right"));
}
const output = {};
for (const pair of pairs) {
  const [base, trial] = pair.split(":"),
    a = load(base),
    b = load(trial);
  assert.deepEqual([...a.keys()].sort(), [...live.keys()].sort());
  assert.deepEqual([...b.keys()].sort(), [...live.keys()].sort());
  const init = () => ({ gained: 0, lost: 0, both: 0, neither: 0 });
  const s = {
    fixed: init(),
    own: init(),
    ownGainsFixedClose: 0,
    ownGainsFixedGains: 0,
    ownGainsLaterFirst: 0,
    censoredObserved: [],
    turns: Array.from({ length: 6 }, () => ({ fixed: init(), own: init() })),
    changes: [],
  };
  function tally(c, x, y) {
    c[x ? (y ? "both" : "lost") : y ? "gained" : "neither"]++;
  }
  for (const room of [...live.keys()].sort((x, y) => x - y))
    for (let t = 0; t < 6; t++) {
      const l = live.get(room)[t],
        x = a.get(room)[t],
        y = b.get(room)[t],
        cut = first(l) + 120;
      const fixed = [close(x, cut), close(y, cut)],
        own = [close(x, first(x) + 120), close(y, first(y) + 120)];
      tally(s.fixed, ...fixed);
      tally(s.own, ...own);
      tally(s.turns[t].fixed, ...fixed);
      tally(s.turns[t].own, ...own);
      if (!own[0] && own[1]) {
        s.ownGainsFixedClose += fixed[1];
        s.ownGainsFixedGains += Number(!fixed[0] && !!fixed[1]);
        s.ownGainsLaterFirst += Number(first(y) > first(x));
      }
      for (const [arm, r] of [
        [base, x],
        [trial, y],
      ])
        if (r?.censored) {
          const fixedObserved = close(r, cut, true),
            ownObserved = close(r, first(r) + 120, true);
          s.censoredObserved.push({ arm, room, turn: t + 1, fixedObserved, ownObserved });
        }
      if (fixed[0] !== fixed[1] || own[0] !== own[1])
        s.changes.push({
          room,
          turn: t + 1,
          fixed,
          own,
          first: [first(x), first(y)].map((v) => (Number.isFinite(v) ? v : null)),
        });
    }
  output[pair] = s;
}
console.log(JSON.stringify(output, null, 2));
