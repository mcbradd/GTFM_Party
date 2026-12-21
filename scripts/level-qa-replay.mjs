// node scripts/level-qa-replay.mjs STUDY PROFILE UI_RECEIPT_DIR [INSTRUMENT_MODULE]

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";

const [pilot, profile, out, script = "scripts/level-study/instrument.mjs"] = process.argv.slice(2);
assert(out && /^\d+$/.test(profile));

const rows = gunzipSync(readFileSync(`${pilot}/levels/${profile}.jsonl.gz`))
  .toString()
  .trim()
  .split(/\n/)
  .map((l) => JSON.parse(l));
const manifest = JSON.parse(readFileSync(`${pilot}/manifest.json`));
const id = createHash("sha256").update(readFileSync(script)).digest("hex");
assert.equal(id, manifest.scripts.instrument);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
assert.equal(git("rev-parse", "HEAD:src"), manifest.sourceTree);
assert.equal(git("status", "--porcelain", "--", "src", "package-lock.json", "vite.config.ts"), "");
const ref = JSON.parse(readFileSync(`${out}/production.json`));
assert.equal(git("rev-parse", `${ref.revision.sha}:src`), manifest.sourceTree);
assert.equal(ref.rounds.length, 6);
assert.equal(ref.seconds, manifest.seconds);
const { startBrowser } = await import(pathToFileURL(resolve(script)).href);
const b = await startBrowser(4529);
const replay = {
  id,
  profile,
  roomSeed: ref.roomSeed,
  sourceTree: manifest.sourceTree,
  matched: [],
};
try {
  const workers = await Promise.all(Array.from({ length: 4 }, () => b.worker(manifest.seconds)));
  const stock = await workers[0].match({ room: ref.roomSeed, stock: true });

  for (const [i, r] of stock.entries()) {
    assert.equal(r.hash, ref.rounds[i].hash);
    assert.deepEqual(
      r.racers.map((x) => x.finish),
      ref.rounds[i].finishes,
    );
    assert.deepEqual(r.scores, ref.rounds[i].points);
    assert.deepEqual(r.totals, ref.rounds[i].totals);
  }
  console.log("Untouched UI matched stock instrument");
  writeFileSync(`${out}/stock-${id.slice(0, 7)}.json`, JSON.stringify(stock));
  let next = 0;
  await Promise.all(
    workers.map(async (w) => {
      while (next < rows.length) {
        const { rows: expected, type, ...task } = rows[next++];
        const observed = await w.match(task);
        const fields = (r) => r.map(({ intervals, startedMs, ...other }) => other);
        assert.deepEqual(fields(expected), fields(observed));
        replay.matched.push({ arm: task.arm, block: task.block, races: observed.length });
        console.log(task.arm, task.block, "exact");
      }
    }),
  );
  writeFileSync(`${out}/replay-${profile}.json`, JSON.stringify(replay, null, 2));
} finally {
  await b.close();
}
