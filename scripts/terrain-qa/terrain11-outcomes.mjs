import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { classify } from "../level-study/piers.mjs";

const [root, panel, out] = process.argv.slice(2);
const names =
  panel === "fresh"
    ? ["fresh-live", "fresh-original", "fresh-prior9", "fresh-trial10", "fresh-actual11"]
    : [
        "discovery-control",
        "discovery-original",
        "discovery-prior9",
        "discovery-trial10",
        "discovery-actual11-fixed",
      ];
const rooms = JSON.parse(readFileSync(root + "/" + names[0] + "/manifest.json")).rooms;
const read = (g, n) =>
  JSON.parse(gunzipSync(readFileSync(root + "/" + g + "/" + n + ".json.gz"))).rows;
const first = (r) => Math.min(...(r?.racers ?? []).map((p) => p.finish ?? Infinity));
const close = (r, c) => {
  if (!r || r.censored || !Number.isFinite(c)) return false;
  const s = r.racers.map((p, i) =>
    p.finish != null && p.finish <= c ? classify(p, i, r.geometry) : null,
  );
  return s.includes("left") && s.includes("right");
};
let result = {};
for (let j = 0; j < 4; j++)
  result[names[j]] = {
    fixed: { gain: 0, loss: 0 },
    own: { gain: 0, loss: 0 },
    ownGainsSurvivingFixed: 0,
    turns: Array.from({ length: 6 }, () => ({ gain: 0, loss: 0 })),
  };
for (const n of rooms) {
  const rows = names.map((g) => read(g, n));
  for (let j = 0; j < 4; j++)
    for (let t = 0; t < 6; t++) {
      const a = rows[j][t],
        b = rows[4][t],
        cut = first(rows[0][t]) + 120;
      const u = close(a, cut),
        v = close(b, cut),
        x = close(a, first(a) + 120),
        y = close(b, first(b) + 120),
        r = result[names[j]],
        tr = r.turns[t];
      if (!u && v) {
        r.fixed.gain++;
        tr.gain++;
      }
      if (u && !v) {
        r.fixed.loss++;
        tr.loss++;
      }
      if (!x && y) {
        r.own.gain++;
        if (v) r.ownGainsSurvivingFixed++;
      }
      if (x && !y) r.own.loss++;
    }
}
writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
