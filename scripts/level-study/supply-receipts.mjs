// Pack the signed comparisons without distributing raw movement or machine timings.
// The full paired records and per-level archives stay in the evidence directory.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync, gunzipSync } from "node:zlib";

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
// Descriptive seat check. Remove the mean for the entrant's speed rank
// within each bootstrap resample. Keep all contests from a room together.
function seatCheck(details) {
  const seats = [0, 1, 2, 3, 4, 5];
  const rooms = Object.values(Object.groupBy(details, (r) => r.id[0])).map((rows) => {
    for (const row of rows)
      for (const i of seats) {
        assert.equal(row.seats[i].a.wpm, row.seats[i].b.wpm);
        assert.equal(row.seats[i].a.wpm, rows[0].seats[i].a.wpm);
      }
    const order = seats.toSorted((i, j) => rows[0].seats[i].a.wpm - rows[0].seats[j].a.wpm);
    return seats.map((i) => ({
      rank: order.indexOf(i),
      wpm: rows[0].seats[i].a.wpm,
      beats: rows.reduce((n, r) => n + r.seats[i].b.beats - r.seats[i].a.beats, 0) / rows.length,
      finish:
        rows.reduce(
          (n, r) => n + Number(r.seats[i].b.completed) - Number(r.seats[i].a.completed),
          0,
        ) / rows.length,
    }));
  });
  function estimate(list, field) {
    const total = seats.map(() => 0);
    for (const room of list) for (const seat of room) total[seat.rank] += seat[field] / list.length;
    return seats.map(
      (i) => list.reduce((n, room) => n + room[i][field] - total[room[i].rank], 0) / list.length,
    );
  }
  let seed = 0x3210dcba;
  const mean = (k, i) => rooms.reduce((n, x) => n + x[i][k], 0) / rooms.length;
  const stats = seats.map((i) => ({ wpm: mean("wpm", i), rank: mean("rank", i) + 1 }));
  for (const field of ["finish", "beats"]) {
    const values = estimate(rooms, field);
    const draws = Array.from({ length: 2500 }, () =>
      estimate(
        rooms.map(() => {
          seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
          return rooms[Math.floor((seed / 2 ** 32) * rooms.length)];
        }),
        field,
      ),
    );
    for (const i of seats) {
      const dist = draws.map((v) => v[i]).sort((a, b) => a - b);
      stats[i][field] = [values[i], dist[62], dist[2437]];
    }
  }
  return stats;
}
function seatSummary(challenge, standard) {
  const compare = (a, b) =>
    challenge.map((r, j) => ({
      id: r.id,
      seats: r.seats.map((s, i) => ({
        a: a(s, standard[j].seats[i]),
        b: b(s, standard[j].seats[i]),
      })),
    }));
  const zero = (s) => ({ wpm: s.a.wpm, beats: 0, completed: false });
  const gain = seatCheck(challenge),
    before = seatCheck(compare(zero, (s) => s.a)),
    after = seatCheck(compare(zero, (s) => s.b)),
    ordinary = seatCheck(compare(zero, (s, t) => t.b)),
    effect = seatCheck(
      compare(
        (s, t) => t.b,
        (s) => s.b,
      ),
    );
  return { gain, before, after, ordinary, effect };
}
