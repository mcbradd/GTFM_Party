// #3. Closed historical discovery targets. Refuse other cohorts or releases.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const source = process.argv[2];
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const records = (bytes) =>
  bytes
    .toString()
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
const revision = "3c4146f0a83a755c988527c448c65243f8519194";
const sail = /^equip (sail|sheet|flag|blanket)$/;
const counts = (a) =>
  Object.fromEntries(
    Object.keys(a)
      .sort()
      .map((k) => [k, a[k].length]),
  );

function history(scope) {
  const starts = [];
  const rooms = new Set();
  const evidence = [];
  for (const offset of [576, 672]) {
    const read = (...path) =>
      readFileSync(join(source, "3c4146f-fresh" + offset + "-" + scope, "fresh-45", ...path));
    const manifest = JSON.parse(read("manifest.json"));
    assert.equal(manifest.revision, revision);
    assert.equal(manifest.offset, offset);
    assert.equal(manifest.scope, scope);
    assert.equal(manifest.seconds, 45);
    const ledger = read("events.jsonl");
    const closed = records(ledger)
      .filter((t) => t.type === "level-complete")
      .sort((a, b) => a.index - b.index);
    assert.equal(closed.length, 96);
    assert.deepEqual(
      closed.map((r) => r.profile),
      manifest.profiles,
    );
    evidence.push({ offset, eventsSha256: sha256(ledger) });
    for (const { profile, sha256: expected } of closed) {
      rooms.add(Math.floor(profile / 6));
      const raw = read("levels", profile + ".jsonl.gz");
      assert.equal(sha256(raw), expected);
      const blocks = records(gunzipSync(raw));
      assert.deepEqual(
        blocks.map((t) => t.block),
        [0, 1],
      );
      for (const t of blocks)
        for (const row of t.rows) {
          assert.equal(row.profile, profile);
          for (const [seat, r] of row.racers.entries()) {
            const missed = r.finish === null;
            if (!missed) assert(r.finish >= 0 && r.finish <= 5400);
            if (!missed) assert(r.assists >= 3);
            starts.push({
              missed,
              open: manifest.openings[row.policies[seat]],
              slow: row.wpm[seat] < 30,
              short: r.roof?.credits < 3,
              unspentSail: r.built.some((p) => sail.test(p) && !r.used.includes(p)),
              roof: !!r.roof,
              launched: !!r.launch,
              supplied: !!r.touch,
              shortEnd: r.assists < 3,
            });
          }
        }
    }
  }
  assert.equal(rooms.size, 192);
  assert.equal(starts.length, 192 * 72);
  const short = starts.filter((r) => r.short);
  const misses = starts.filter((r) => r.missed);
  const denied = misses.filter((r) => r.roof && r.shortEnd);
  const delay = (r) =>
    !r.roof
      ? r.launched
        ? "launchWithoutRoof"
        : "noLaunch"
      : r.shortEnd
        ? "roofUnqualified"
        : "roofQualified";
  return {
    evidence,
    starts: starts.length,
    misses: misses.length,
    missedAfterSupply: misses.filter((r) => r.supplied).length,
    missesByStage: counts(Object.groupBy(misses, delay)),
    under30Wpm: {
      starts: starts.filter((r) => r.slow).length,
      misses: misses.filter((r) => r.slow).length,
      byStage: counts(
        Object.groupBy(
          misses.filter((r) => r.slow),
          delay,
        ),
      ),
    },
    shortOnRoof: short.length,
    byOpening: counts(Object.groupBy(short, (r) => r.open)),
    shortThenFinished: short.filter((r) => !r.missed).length,
    shortThenQualifiedLate: short.filter((r) => r.missed && !r.shortEnd).length,
    shortAtDeadline: denied.length,
    includingUnusedSail: denied.filter((r) => r.unspentSail).length,
  };
}
console.log(
  JSON.stringify(
    { revision, standard: history("standard"), challenge: history("challenge") },
    null,
    2,
  ),
);
