import fs from "node:fs";
import z from "node:zlib";
import { closePiers } from "./piers.mjs";

const [base, trial] = process.argv.slice(2);
const rooms = JSON.parse(fs.readFileSync(base + "/manifest.json", "utf8")).rooms;
function read(dir, room) {
  return JSON.parse(z.gunzipSync(fs.readFileSync(dir + "/" + room + ".json.gz"))).rows;
}
function stats(rows) {
  return {
    complete: Number(rows.length === 6 && rows.every((r) => !r.censored)),
    close: rows.filter((r) => !r.censored && closePiers(r)).length,
    observed: rows.length,
    stalls: rows.filter((r) => r.censored).map((r) => r.turn),
  };
}
const pairs = rooms.map((room) => ({
  room,
  base: stats(read(base, room)),
  trial: stats(read(trial, room)),
}));
const sum = (a, k) => a.reduce((v, x) => v + x[k], 0);
const totals = Object.fromEntries(
  ["base", "trial"].map((s) => [
    s,
    Object.fromEntries(
      ["complete", "close", "observed"].map((k) => [
        k,
        sum(
          pairs.map((p) => p[s]),
          k,
        ),
      ]),
    ),
  ]),
);
let state = 19381;
function rng() {
  state = (state + 0x6d2b79f5) | 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const groups = Array.from({ length: 7 }, (_, i) => pairs.filter((p) => p.room % 7 === i));
const ds = { complete: [], close: [] };
for (let j = 0; j < 2500; j++) {
  const sample = groups.flatMap((g) =>
    Array.from({ length: g.length }, () => g[Math.floor(rng() * g.length)]),
  );
  for (const k of Object.keys(ds))
    ds[k].push(
      (100 * sample.reduce((v, p) => v + p.trial[k] - p.base[k], 0)) /
        (sample.length * (k === "close" ? 6 : 1)),
    );
}
const intervals = Object.fromEntries(
  Object.entries(ds).map(([k, v]) => {
    v.sort((a, b) => a - b);
    return [k, [v[62], v[2437]]];
  }),
);
console.log(
  JSON.stringify(
    {
      totals,
      intervals,
      changed: pairs.filter(
        (p) => p.base.complete !== p.trial.complete || p.base.close !== p.trial.close,
      ),
    },
    null,
    2,
  ),
);
