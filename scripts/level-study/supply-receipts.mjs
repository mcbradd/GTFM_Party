// Pack the signed comparisons without distributing raw movement or machine timings.
// The full paired records and per-level archives stay in the evidence directory.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { seatSummary } from "./seat-summary.mjs";

const [dir, out, candidate = "49cf1dd", hud = "bfdeee9"] = process.argv.slice(2);
const read = (...names) => readFileSync(join(dir, ...names));
const json = (...names) => JSON.parse(read(...names));
const unzip = (...names) => JSON.parse(gunzipSync(read(...names)));
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const source = "a8dddaf-2",
  prior = "6515e70",
  preview = "711e56a";
const cases = (id) => unzip("cases-" + id, "cases.json.gz");
const fingerprints = {};
function record(key, value) {
  if (key in fingerprints) assert.equal(fingerprints[key], value);
  fingerprints[key] = value;
}
const reports = {};
const extensions = {};
const seats = {};
for (const panel of ["common", "fresh480"]) {
  let ordinary;
  const arms = [
    [source, prior],
    [source, candidate],
    [prior, candidate],
  ];
  if (panel === "common") arms.push([source, preview], [prior, preview]);
  for (const scope of ["standard", "challenge"]) {
    for (const [a, b] of arms)
      for (const seconds of [45, 120]) {
        const name = ["report", a, b, panel, scope].join("-");
        const file = (suffix) => seconds + "-" + suffix;
        const summary = json(name, file("comparison.json"));
        const supplies = json(name, file("supplies.json"));
        const bytes = read(name, file("supplies.json.gz"));
        assert.equal(sha(bytes), supplies.rowsSha256);
        assert.equal(sha(read(name, file("exceptions.json.gz"))), summary.exceptions);
        assert.deepEqual(summary.replays, supplies.fingerprints);
        assert.equal(summary.offset, panel === "common" ? 0 : 480);
        assert.equal(supplies.scope, scope);
        for (const [i, id] of [a, b].entries()) {
          const panelDir = [id, panel, scope].join("-");
          const complete = json(panelDir, "complete.json");
          assert.equal(complete.revision, i ? supplies.to : supplies.from);
          assert.equal(complete.sourceTree, supplies.sourceTrees[i]);
          assert.equal(complete.races, 1296);
          record(panelDir + "-" + seconds, summary.replays[i]);
        }
        const details = JSON.parse(gunzipSync(bytes));
        const starts = details.flatMap((r) => r.seats);
        const lost = starts.filter((s) => s.lost);
        const credits = starts.filter((s) => s.a.credited >= 3 && s.b.credited < 3);
        assert.equal(lost.length, supplies.summary.lost);
        assert.equal(credits.length, summary.details.lostQualifyingCredit);
        reports[name + "-" + seconds] = { summary, supplies, lost, credits };
        if (a !== prior || b !== candidate || seconds !== 45) continue;
        if (scope === "standard") {
          ordinary = details;
          continue;
        }
        assert.deepEqual(
          details.map((t) => t.id),
          ordinary.map((t) => t.id),
        );
        seats[panel] = seatSummary(details, ordinary);
        const missing = starts.filter((s) => !s.b.completed);
        const late = new Map(
          cases(candidate + "-" + panel + "-misses").flatMap((r) =>
            r.racers.map((p) => [[r.profile, r.block, r.maker, p.i].join("-"), p]),
          ),
        );
        extensions[panel] = missing.map(({ id, recipe, b: original, lost }) => {
          const p = late.get(id.join("-"));
          assert(p && (p.finish === null || p.finish > 5400));
          assert.equal(original.touch, (p.touch?.[0] ?? Infinity) > 5400 ? undefined : p.touch[0]);
          const attempts = Object.values(p.pursuits ?? {});
          assert(attempts.every((t) => t.steps <= 480 && t.last - t.first < 1200));
          return {
            id,
            recipe,
            lost,
            finish: p.finish,
            touch: p.touch?.[0],
            launch: p.launch,
            funded: p.funded,
            credits: p.credits,
            used: p.used,
            attempts,
          };
        });
      }
  }
}
// Only wall-clock measurements vary across the rendering-only amendment.
function guarded(id) {
  const name = "cases-" + id;
  const { hashes, source, revision } = json(name, "complete.json");
  const matches = Object.keys(hashes)
    .filter((file) => /^\d/.test(file))
    .sort()
    .map((file) => {
      assert.equal(hashes[file], sha(read(name, file)));
      return unzip(name, file);
    });
  assert.equal(matches.length, 36);
  const digest = sha(
    JSON.stringify(matches, (k, v) => (k === "intervals" || k === "startedMs" ? undefined : v)),
  );
  return { source, revision, digest, rows: cases(id) };
}
const guards = Object.fromEntries([prior, preview, candidate, hud].map((id) => [id, guarded(id)]));
assert.equal(guards[candidate].digest, guards[hud].digest);
assert.deepEqual(guards[candidate].rows, guards[hud].rows);
const old = json("old-cases.json");
assert.equal(old.summary.lost.length, 0);
const pack = gzipSync(JSON.stringify({ reports, fingerprints, extensions, guards, old, seats }), {
  level: 9,
});
writeFileSync(out, pack, { flag: "wx" });
console.log({ reports: Object.keys(reports).length, bytes: pack.length, sha256: sha(pack) });
