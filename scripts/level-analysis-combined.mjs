// #3. Validate the two independent fresh blocks with the existing comparison
// plus all per-race exception ledgers. Recompute all intervals over rooms once.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { spacing, interval } from "./level-analysis-spacing.mjs";

const read = (...path) => readFileSync(join(...path));
const json = (...path) => JSON.parse(read(...path));
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");

// Only count tables go through this function. Never combine means or limits.
function counts(a, b) {
  if (a === undefined) return b;
  if (b === undefined) return a;
  if (Array.isArray(a)) {
    assert.equal(a.length, b.length);
    return a.map((v, i) => counts(v, b[i]));
  }
  if (typeof a === "object")
    return Object.fromEntries(
      [...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, counts(a[k], b[k])]),
    );
  assert(Number.isInteger(a) && Number.isInteger(b));
  return a + b;
}

export function aggregate(blocks, original) {
  const all = blocks.flatMap((b) => b.pairs);
  const rooms = Object.values(Object.groupBy(all, (r) => r.id[0]));
  assert.equal(rooms.length, original.rooms);
  assert(rooms.every((g) => g.length === 12));
  const before = rooms.map((g) => g.filter((x) => x.split[0]).length);
  const after = rooms.map((g) => g.filter((x) => x.split[1]).length);
  const spatial = {
    races: all.length,
    before: before.reduce((x, y) => x + y),
    after: after.reduce((x, y) => x + y),
    ...interval(after.map((n, i) => (n - before[i]) / 12)),
  };
  const tables = ["summary", "byRecipe", "byInitialStage", "byInitialRoute", "byInitialReceipt"];
  const supplies = Object.fromEntries(
    tables.map((k) => [k, counts(blocks[0].report[k], blocks[1].report[k])]),
  );
  const seats = all.flatMap((r) => r.seats);
  const { summary } = supplies;
  assert.equal(summary.starts, seats.length);
  assert.equal(summary.gained, seats.filter((s) => s.gained).length);
  assert.equal(summary.lost, seats.filter((s) => s.lost).length);
  assert.equal(summary.before.finishes, seats.filter((s) => s.a.completed).length);
  assert.equal(summary.after.finishes, seats.filter((s) => s.b.completed).length);
  return { original, spatial, spacing: spacing(all), ...supplies };
}

if (import.meta.main) {
  const [a, b, c, d, scope, out] = process.argv.slice(2);
  assert(["standard", "challenge"].includes(scope) && out);
  const first = json(a, "fresh-45", "manifest.json").offset;
  assert(Number.isInteger(first) && first >= 576);
  const dirs = [
    [a, c],
    [b, d],
  ];
  for (const [i, pair] of dirs.entries())
    for (const root of pair)
      for (const seconds of [45, 120]) {
        const m = json(root, "fresh-" + seconds, "manifest.json");
        assert.equal(m.offset, first + 96 * i);
        assert.equal(m.seconds, seconds);
        assert.equal(m.scope, scope);
      }
  mkdirSync(out);
  const offsets = [first, first + 96];
  for (const [i, pair] of dirs.entries())
    execFileSync(
      process.execPath,
      [
        "scripts/level-analysis-supplies.mjs",
        ...pair,
        "fresh",
        scope,
        join(out, String(offsets[i])),
      ],
      { stdio: "inherit" },
    );
  for (const seconds of [45, 120]) {
    const original = JSON.parse(
      execFileSync(process.execPath, [
        "scripts/level-analysis.mjs",
        "compare-blocks",
        ...[a, b, c, d].map((root) => join(root, "fresh-" + seconds)),
      ]),
    );
    const blocks = offsets.map((offset) => {
      const dir = join(out, String(offset));
      const report = json(dir, seconds + "-supplies.json"),
        bytes = read(dir, seconds + "-supplies.json.gz");
      assert.equal(report.rowsSha256, sha(bytes));
      assert.equal(report.from, original.from);
      assert.equal(report.to, original.to);
      return { report, pairs: JSON.parse(gunzipSync(bytes)) };
    });
    const refs = blocks.map(({ report }) => ({
      offset: report.offset,
      rowsSha256: report.rowsSha256,
      fingerprints: report.fingerprints,
    }));
    const report = { scope, seconds, refs, ...aggregate(blocks, original) };
    writeFileSync(join(out, seconds + "-combined.json"), JSON.stringify(report, null, 2) + "\n", {
      flag: "wx",
    });
    console.log(seconds, original.rooms, original.paired.finished, report.spatial);
  }
}
