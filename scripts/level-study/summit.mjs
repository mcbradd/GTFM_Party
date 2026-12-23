// Is a late finish on a ground recovery an access loss? Replay on equal
// timers, then request the earlier placement through the real CPU word path.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { verify } from "./analysis.mjs";
import { startBrowser } from "./instrument.mjs";
import { observePiers } from "./piers.mjs";

const [out, port = "4532"] = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const sourceTree = git("rev-parse", "HEAD:src");
const base = sourceTree === git("rev-parse", "a8dddaf:src");
assert.equal(git("status", "--porcelain", "--", "src"), "");
mkdirSync(out);
const save = (name, b) => writeFileSync(join(out, name), b, { flag: "wx" });
const observe = (source, id) => {
  const s = observePiers(source, id) ?? source;
  if (base || !id.endsWith("/edition/party.ts")) return s;
  const call = "choose(recoveryChoices(scene, s.i), true);";
  assert.equal(s.split(call).length, 2);
  return s.replace(
    call,
    'if (globalThis.study.place && summit && s.i===0 && maker===5 && choose(["parachute"])) continue;\n' +
      call,
  );
};
const profile = 42761;
const browser = await startBrowser(Number(port), observe);
const records = [];
try {
  for (const seconds of [45, 120]) {
    const worker = await browser.worker(seconds);
    for (const place of base ? [false] : [false, true]) {
      const task = {
        profile,
        room: Math.floor(profile / 6),
        block: 0,
        arm: "base",
        layout: profile % 6,
        place,
      };
      const rows = await worker.match(task);
      verify(rows, task, seconds * 120);
      save(seconds + "-" + place + ".json.gz", gzipSync(JSON.stringify({ task, seconds, rows })));
      const { racers, draws, wpm, hash, scores, totals } = rows[5];
      const p = racers[0];
      records.push({
        seconds,
        place,
        hash,
        wpm,
        draws: draws.filter((d) => d.seat === 0),
        rivals: draws.filter((d) => d.seat !== 0),
        finishes: racers.map((r) => r.finish),
        credits: p.credits,
        layers: p.layers,
        used: p.used,
        scores,
        totals,
      });
    }
    await worker.close();
  }
} finally {
  await browser.close();
}
for (const r of records) {
  assert.equal(r.hash, records[0].hash);
  assert.deepEqual(r.wpm, records[0].wpm);
  assert.deepEqual(r.draws.slice(0, 3), records[0].draws.slice(0, 3));
  assert.deepEqual(r.credits.slice(0, 3), records[0].credits.slice(0, 3));
  assert.deepEqual(r.layers.slice(0, 4), records[0].layers.slice(0, 4));
  assert.deepEqual(r.finishes.slice(1), records[0].finishes.slice(1));
  if (r.place || base) {
    assert.ok(r.used.includes("parachute"));
    assert.ok(r.finishes[0] && r.finishes[0] <= 5400);
  }
  console.log(r.seconds, r.place, r.finishes, r.draws.at(-1));
}
save("result.json", JSON.stringify({ sourceTree, records }, null, 2) + "\n");
