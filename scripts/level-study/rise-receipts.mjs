// Compact signed comparison evidence. Preserve both independent blocks and the
// prespecified combined estimate. Validate all paired fingerprints and controls.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { spacing } from "../level-analysis-spacing.mjs";
import { seatSummary } from "./seat-summary.mjs";

const [dir, out, candidate, hud, first = "576"] = process.argv.slice(2);
assert(candidate && out);
const prior = "161b435";
const preview = "f250fe4";
const read = (...names) => readFileSync(join(dir, ...names));
const json = (...names) => JSON.parse(read(...names));
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const previous = ["..", "loop-02-panels"];
const fingerprints = {};
const reports = {};
const seats = {};
const sources = {};
const extensions = {};
function record(table, key, value) {
  if (key in table) assert.equal(table[key], value);
  table[key] = value;
}
// Directional bounds from the same paired resamples. The original estimator
// enumerates integer profile keys in ascending order before drawing rooms.
function bounds(rows, finished) {
  const changes = new Map();
  for (const {
    id: [profile],
    seats,
  } of rows) {
    const net = seats.reduce((n, s) => n + Number(s.gained) - Number(s.lost), 0);
    changes.set(profile, (changes.get(profile) ?? 0) + net);
  }
  const scores = [...changes.keys()].sort((a, b) => a - b).map((k) => changes.get(k));
  let state = 0x3210dcba;
  const draws = Array.from({ length: 2500 }, () => {
    let sum = 0;
    for (let i = 0; i < scores.length; i++) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      sum += scores[Math.floor((state / 2 ** 32) * scores.length)];
    }
    return sum / (72 * scores.length);
  }).sort((a, b) => a - b);
  assert(Math.abs(finished.lower - draws[62]) < 0.000001);
  assert(Math.abs(finished.upper - draws[2437]) < 0.000001);
  return { lower95: draws[125], upper95: draws[2374], affected: scores.filter(Boolean).length };
}

function places(rows) {
  const count = Array.from({ length: 6 }, () => ({
    gained: 0,
    net: 0,
    passed: 0,
    byNewFinisher: 0,
    slower: 0,
    slowerTicks: 0,
  }));
  const ties = [];
  const tick = (p) => p.finish ?? Infinity;
  for (const { id, seats } of rows) {
    const firstTie = (k) => {
      const times = seats.map((s) => s[k].finish).filter(Number.isInteger);
      return times.filter((t) => t === Math.min(...times)).length > 1;
    };
    if (firstTie("a") !== firstTie("b")) ties.push({ id, seats });
    for (const { a, b, gained } of seats) {
      const c = count[a.seat];
      c.gained += Number(gained);
      c.net += b.beats - a.beats;
      if (a.completed && b.completed && b.finish > a.finish) {
        c.slower++;
        c.slowerTicks += b.finish - a.finish;
      }
      for (const other of seats) {
        if (tick(a) < tick(other.a) && tick(b) >= tick(other.b)) {
          c.passed++;
          c.byNewFinisher += Number(other.gained);
        }
      }
    }
  }
  return { count, ties };
}
function collect(pair, panel, scope, seconds, offset) {
  const [a, b] = pair;
  const name = ["report", a, b, panel, scope].join("-");
  const path = offset ? [name, String(offset)] : [name];
  const file = (suffix) => seconds + "-" + suffix;
  const metrics = json(...path, file("comparison.json"));
  const supplies = json(...path, file("supplies.json"));
  const bytes = read(...path, file("supplies.json.gz"));
  assert.equal(sha(bytes), supplies.rowsSha256);
  assert.equal(sha(read(...path, file("exceptions.json.gz"))), metrics.exceptions);
  assert.deepEqual(metrics.replays, supplies.fingerprints);
  assert.equal(metrics.offset, offset);
  assert.equal(supplies.scope, scope);
  for (const [i, id] of pair.entries()) {
    const legacy = !offset && ["a8dddaf", "6515e70"].includes(id);
    const prefix = legacy && id === "a8dddaf" ? id + "-2" : id;
    const folder = [prefix, offset ? "fresh" + offset : panel, scope].join("-");
    const done = json(...(legacy ? previous : []), folder, "complete.json");
    assert.equal(done.revision, i ? supplies.to : supplies.from);
    assert(done.revision.startsWith(id));
    assert.equal(done.sourceTree, supplies.sourceTrees[i]);
    assert.equal(done.races, 1296);
    record(fingerprints, folder + "-" + seconds, metrics.replays[i]);
    record(sources, done.revision, done.sourceTree);
  }
  const pairs = JSON.parse(gunzipSync(bytes));
  const starts = pairs.flatMap((r) => r.seats);
  const lost = starts.filter((s) => s.lost);
  const lostPickup = starts.filter((s) => s.a.received && !s.b.received);
  const credits = starts.filter((s) => s.a.credited >= 3 && s.b.credited < 3);
  assert.equal(lost.length, supplies.summary.lost);
  assert.equal(lostPickup.length, supplies.summary.lostPickup);
  assert.equal(credits.length, metrics.details.lostQualifyingCredit);
  const report = { metrics, supplies, lost, lostPickup, credits };
  return { report, pairs };
}

for (const panel of ["common", "fresh"]) {
  let ordinary;
  for (const scope of ["standard", "challenge"]) {
    const arms = ["a8dddaf", "6515e70", prior].map((a) => [a, candidate]);
    if (panel === "common" && scope === "challenge") arms.push([prior, preview]);
    for (const pair of arms)
      for (const seconds of [45, 120]) {
        const name = ["report", ...pair, panel, scope].join("-");
        const all = (panel === "common" ? [0] : [+first, +first + 96]).map((offset) =>
          collect(pair, panel, scope, seconds, offset),
        );
        const blocks = all.map((b) => b.report);
        const rows = all.flatMap((b) => b.pairs);
        const { original, spatial } = blocks[0].metrics;
        const pooled =
          panel === "common"
            ? { original, spatial, ...blocks[0].supplies, spacing: spacing(rows) }
            : json(name, seconds + "-combined.json");
        assert.equal(pooled.original.rooms, blocks.length * (seconds === 45 ? 96 : 12));
        assert.equal(pooled.original.from, original.from);
        assert.equal(pooled.original.to, original.to);
        assert.equal(pooled.summary.starts, 6 * rows.length);
        if (panel === "fresh") {
          assert.deepEqual(pooled.spacing, spacing(rows));
          assert.deepEqual(
            pooled.refs.map((r) => r.rowsSha256),
            blocks.map((b) => b.supplies.rowsSha256),
          );
        }
        const oneSided = bounds(rows, pooled.original.paired.finished);
        reports[[...pair, panel, scope, seconds].join("-")] = {
          blocks,
          pooled,
          oneSided,
          ...(pair[0] === prior && { places: places(rows) }),
        };
        if (pair[0] !== prior || pair[1] !== candidate || seconds !== 45) continue;
        if (scope === "standard") ordinary = rows;
        else {
          assert.deepEqual(
            ordinary.map((r) => r.id),
            rows.map((r) => r.id),
          );
          seats[panel] = seatSummary(rows, ordinary);
        }
      }
  }
}

// Historical 45s losses may predate the current build. Keep every pair and
// the actual longer-clock result without editing the benchmark population.
for (const panel of ["common", "fresh"]) {
  const folders = panel === "common" ? ["common"] : ["fresh" + first, "fresh" + (+first + 96)];
  const longer = new Map();
  for (const suffix of folders) {
    const subdir = "losses-" + candidate + "-" + suffix;
    const manifest = json(subdir, "complete.json");
    assert(manifest.revision.startsWith(candidate));
    for (const [file, hash] of Object.entries(manifest.hashes))
      assert.equal(sha(read(subdir, file)), hash);
    for (const r of JSON.parse(gunzipSync(read(subdir, "cases.json.gz")))) {
      assert.equal(r.seconds, 120);
      for (const p of r.racers)
        longer.set([r.profile, r.block, r.maker, p.i].join("-"), { hash: r.hash, ...p });
    }
  }
  const affected = {};
  for (const a of ["a8dddaf", "6515e70", prior]) {
    const name = [a, candidate, panel, "challenge", 45].join("-");
    for (const block of reports[name].blocks) {
      for (const s of [...block.lost, ...block.credits, ...block.lostPickup]) {
        const key = s.id.join("-");
        const p = longer.get(key);
        assert(p, "Extend " + key);
        assert.equal(s.b.finish, (p.finish ?? Infinity) > 5400 ? null : p.finish);
        assert.equal(s.b.touch, (p.touch?.[0] ?? Infinity) > 5400 ? undefined : p.touch[0]);
        affected[key] ??= { p, earlier: {} };
        const detail = affected[key];
        detail.earlier[a] = s;
      }
    }
  }
  extensions[panel] = affected;
}

function guards(kind, id, old = false) {
  const path = [...(old ? previous : []), kind + "-" + id];
  const { hashes, source, revision, races } = json(...path, "complete.json");
  assert.equal(source, sources[Object.keys(sources).find((k) => k.startsWith(old ? prior : id))]);
  const bytes = read(...path, "cases.json.gz");
  assert.equal(hashes["cases.json.gz"], sha(bytes));
  const rows = JSON.parse(gunzipSync(bytes));
  assert.equal(rows.length, races);
  for (const [file, hash] of Object.entries(hashes)) assert.equal(sha(read(...path, file)), hash);
  return { revision, source, rows, digest: sha(bytes) };
}
const controls = {
  ascentBefore: guards("rise", prior),
  ascentPreview: guards("rise", preview),
  ascentAfter: guards("rise", candidate),
  supplyBefore: guards("cases", "bfdeee9", true),
  supplyAfter: guards("cases", candidate),
  mill: json("old-cases.json"),
};
assert.equal(controls.mill.summary.lost.length, 0);
for (const [before, after] of [
  [controls.supplyBefore, controls.supplyAfter],
  [controls.ascentBefore, controls.ascentAfter],
  [controls.ascentBefore, controls.ascentPreview],
]) {
  const delta = { finished: 0, gained: 0, lost: [], contact: 0, added: 0, missed: [] };
  assert.equal(before.rows.length, after.rows.length);
  before.rows.forEach((row, k) => {
    const b = after.rows[k];
    for (const key of ["profile", "hash", "block", "maker", "wpm", "seconds"])
      assert.deepEqual(row[key], b[key]);
    row.racers.forEach((racer, i) => {
      const p = b.racers[i];
      const ref = [row.profile, row.block, row.maker, i, row.seconds];
      if (racer.finish && !p.finish) delta.lost.push(ref);
      if (racer.touch && !p.touch) delta.missed.push(ref);
      if (!racer.finish && p.finish) delta.gained++;
      if (!racer.touch && p.touch) delta.added++;
      if (p.finish) delta.finished++;
      if (p.touch) delta.contact++;
    });
  });
  after.delta = delta;
}
const focal = controls.ascentAfter.rows.find(
  (r) => r.profile === 147731 && r.block === 0 && r.maker === 1 && r.seconds === 45,
).racers[0];
assert.equal(focal.launch[5], "lift");
assert.equal(focal.window.end, "contact");
assert(focal.touch[0] < focal.landed[0] && focal.landed[0] < focal.finish);
assert(focal.axis.length <= 2 && (focal.axis.length === 1 || focal.axis[1][1] === 0));
// A later rendering amendment needs equality beyond the finish summaries.
function focused(id) {
  const path = "rise-" + id;
  const { revision, source, hashes, races } = json(path, "complete.json");
  assert(revision.startsWith(id));
  record(sources, revision, source);
  const matches = Object.keys(hashes)
    .sort()
    .filter((k) => /^\d/.test(k))
    .map((key) => {
      const bytes = read(path, key);
      assert.equal(hashes[key], sha(bytes));
      return JSON.parse(gunzipSync(bytes));
    });
  assert.equal(matches.length * 6, races);
  const digest = sha(
    JSON.stringify(matches, (k, v) => (k === "intervals" || k === "startedMs" ? undefined : v)),
  );
  return { revision, source, races, digest };
}
const parity = [focused(candidate), focused(hud)];
assert.equal(parity[0].digest, parity[1].digest);
const pack = gzipSync(
  JSON.stringify({ sources, fingerprints, reports, seats, controls, extensions, parity }),
  { level: 9 },
);
writeFileSync(out, pack, { flag: "wx" });
console.log({ reports: Object.keys(reports).length, bytes: pack.length, sha256: sha(pack) });
