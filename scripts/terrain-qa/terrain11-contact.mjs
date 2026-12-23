import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Preserve the original import order when resolving archived room traces.

import { join } from "node:path";
import { classify } from "../level-study/piers.mjs";

const [root, out, panel = "discovery"] = process.argv.slice(2),
  read = (g, n) =>
    JSON.parse(
      gunzipSync(
        readFileSync(
          join(
            root,
            panel === "fresh" ? (g === "discovery-control" ? "fresh-live" : "fresh-actual11") : g,
            n + ".json.gz",
          ),
        ),
      ),
    ).rows;
const rooms = JSON.parse(
  readFileSync(join(root, panel === "fresh" ? "fresh-live" : "discovery-control", "manifest.json")),
).rooms;
const first = (r) => Math.min(...r.racers.map((p) => p.finish ?? Infinity));
function contacts(r, cut) {
  if (!r || r.censored) return [];
  return r.racers.flatMap((p, i) => {
    const side = p.finish != null && p.finish <= cut ? classify(p, i, r.geometry) : null;
    if (!side) return [];
    const c = p.climbs.find(
      (c) => p.route[0] && c.tick > p.route[0][0] && c.before > 0 && c.after === c.before - 1,
    );
    return [
      {
        seat: i + 1,
        side,
        finish: p.finish,
        gripX: c.x,
        hook: c.hook,
        lower: c.lower,
        upper: c.target,
        cleared: c.cleared,
        landed: c.landed,
      },
    ];
  });
}
const pair = (a) => a.some((c) => c.side === "left") && a.some((c) => c.side === "right"),
  changes = [];
for (const room of rooms) {
  const a = read("discovery-control", room),
    b = read("discovery-actual11-fixed", room);
  for (const x of a) {
    const y = b.find((r) => r.turn === x.turn);
    if (!y || x.censored || y.censored) continue;
    const cutoff = first(x) + 120,
      old = contacts(x, cutoff),
      next = contacts(y, cutoff);
    if (pair(old) !== pair(next))
      changes.push({
        room,
        turn: x.turn,
        cutoff,
        first: [first(x), first(y)],
        live: old,
        candidate: next,
      });
  }
}
writeFileSync(out, JSON.stringify({ changes }) + "\n");
