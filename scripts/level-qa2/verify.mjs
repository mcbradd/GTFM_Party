import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve } from "node:path";
import { source } from "./control-host.mjs";
import { validate } from "./observe.mjs";

const out = resolve(process.argv[2] ?? "test-results/p2/frozen");
const load = (name) => {
  const r = JSON.parse(fs.readFileSync(resolve(out, `${name}.json`)));
  assert.equal(r.source, source);
  return r;
};
const bag = (hash) => JSON.parse(decodeURIComponent(hash.slice("#race=6.".length)));
for (const kind of ["wide", "portrait"]) {
  const { launch, detour, rows } = load(kind);
  const a = bag(launch),
    b = bag(detour);
  const near = a[2].pop(),
    far = b[2].pop();
  assert.deepEqual(a, b);
  assert.equal(near[1], 3080);
  assert.equal(far[1], 3270);
  const lookup = (key) => rows.find((r) => r.stem === `${kind}-${key}`);
  assert.equal(lookup("opening").locator, "Mill bank →");
  for (const [keys, text] of [
    [
      ["preview-launch", "placed-launch", "zoomed-launch", "cancel", "undo"],
      "Chalk · above launch",
    ],
    [["denied-preview", "denied-release"], "Cannot place · Check approach"],
    [["preview-detour", "detour", "zoomed-detour", "restored", "back"], "Chalk · beyond stone"],
    [["moving-stone", "cleared"], "Chalk · past launch"],
    [["removed"], ""],
  ]) {
    for (const k of keys) assert.equal(lookup(k).locator, text, k);
  }
}
const cases = {};
for (const key of [
  "launch-launch",
  "launch-seek",
  "detour-launch",
  "detour-seek",
  "contest0",
  "contest1",
  "late0",
  "late1",
  "aligned0",
  "aligned1",
  "outside0",
  "outside1",
]) {
  const r = load(key);
  validate(r);
  cases[key] = r;
  const funded = r.launches.filter((a) => a[1] === "climbing chalk");
  assert.deepEqual(
    funded.map((a) => a[4]),
    r.contact ? [5, 4, 3, 2, 1, 0] : [],
  );
  if (r.contact) assert(r.contact[2] === 6 && r.contact[0] < funded[0][0]);
  if (r.compared)
    assert.equal(r.compared, r.finish.includes(null) ? 5401 : Math.max(...r.finish) + 1);
}
const [a, b, c, d, w, l, , late, aligned, guest, miss] = Object.values(cases);
for (const trial of [b, c, d]) {
  assert.deepEqual(
    a.physical.filter(([t]) => t < 2948),
    trial.physical.filter(([t]) => t < 2948),
  );
  assert.deepEqual(a.used, trial.used);
  assert.deepEqual(
    a.draws.filter((r) => r[1] < 1750),
    trial.draws.filter((r) => r[1] < 1750),
  );
}
assert(a.first < a.contact[0] && a.totals[0] > b.totals[0] && a.finish[0] < b.finish[0]);
assert(!c.contact && c.finish[0] === null && d.finish[0]);
assert(b.contact[0] < b.first && d.contact[0] < d.first);
assert.deepEqual(w.finish, l.finish);
assert(w.built.includes("climbing chalk") && !l.built.includes("climbing chalk"));
assert(l.used.length === 3 && !l.used.includes("climbing chalk") && l.finish[1]);
assert(
  l.physical.some(([t, m]) => t === 2016 && m === 2) &&
    l.rows.some(([t, m]) => t === 2027 && m === 2),
);
assert.match(load("contest-1987-P2").info, /already created/);
assert.match(load("contest-1987-P2").goal, /Chalk → 184/);
assert.match(load("late-1975-P2").goal, /↑ Launch/);
assert.match(load("late-1978-P2").goal, /Chalk → 184/);
assert(
  late.physical.some(([t, m]) => t === 1969 && m === 4) &&
    late.first === 1980 &&
    !late.contact &&
    !late.finish[1],
);
assert(
  aligned.first === miss.first &&
    3100 - miss.launches[0][2] > 33 &&
    3100 - aligned.launches[0][2] < 33,
);
assert(
  !miss.contact &&
    aligned.first < aligned.contact[0] &&
    aligned.contact[0] < guest.first &&
    guest.first < guest.contact[0],
);
assert.match(load("aligned-1753-P2").goal, /↑ Launch · Chalk →/);
assert.match(load("aligned-1753-P1").goal, /Chalk ×6/);
assert.match(load("cropped-2856-P1").goal, /Chalk → \d+ · 59 above · stone/);
assert.match(load("draft-2914-P1").goal, /Finish typing/);
assert.match(load("resume-2960-P1").goal, /Jump →/);
const { rows } = load("reset");
assert.deepEqual(
  rows.map((r) => r.maker),
  [1, 2, 3, 4, 5, 0],
);
assert(rows.every((r) => r.synced && r.clear));
assert(rows.at(-1).totals.every((n) => n === 0));
console.log("Passed maker, reversal, ordinary pickups, refusal, late commitment, replay and reset");
