// Extend every lost 45s finish in a previously examined panel to the legal
// 120s deadline. Never include these selected rooms in the acceptance estimate.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { verify } from "./analysis.mjs";
import { startBrowser } from "./instrument.mjs";
import { observePiers } from "./piers.mjs";

const [folder, out, port = "4532"] = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const sourceTree = git("rev-parse", "HEAD:src");
assert.equal(git("status", "--porcelain", "--", "src"), "");
const read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8"));
const unzip = (name) => JSON.parse(gunzipSync(readFileSync(join(folder, name))));
function losses() {
  if (existsSync(join(folder, "screen.json"))) {
    assert.equal(read("screen.json").sourceTree, sourceTree);
    return read("result.json").lost.map(([profile, block, maker, seat, finish]) => {
      const q = unzip(profile + "-" + block + ".json.gz").rows[maker].racers[seat];
      assert.equal(q.finish, null);
      return { k: [profile, block, maker, seat], p: { finish }, q };
    });
  }
  const report = read("45-comparison.json");
  assert.equal(git("rev-parse", report.original.to + ":src"), sourceTree);
  return unzip("45-exceptions.json.gz").lost;
}
const lost = losses();
assert.ok(lost.length);
mkdirSync(out);
const browser = await startBrowser(Number(port), observePiers);
const result = [];
try {
  await Promise.all(
    Object.values(Object.groupBy(lost, (e) => e.k.slice(0, 2).join("-"))).map(async (group) => {
      const worker = await browser.worker(120);
      const [profile, block] = group[0].k;
      const task = {
        arm: "base",
        profile,
        block,
        room: Math.floor(profile / 6),
        layout: profile % 6,
      };
      const rows = await worker.match(task);
      verify(rows, task, 14400);
      for (const {
        k: [, , maker, seat],
        p,
        q,
      } of group) {
        // The 45-second file uses JSON, so absent array values are null.
        const r = JSON.parse(JSON.stringify(rows[maker].racers[seat]));
        assert.deepEqual(
          r.route.filter((move) => move[0] <= 5400),
          q.route,
        );
        assert.deepEqual(
          r.credits.filter((move) => move[0] <= 5400),
          q.credits,
        );
        assert.ok(r.finish === null || r.finish > 5400);
        result.push({
          profile,
          block,
          maker,
          seat,
          previous: p.finish,
          late: r.finish,
          credits: r.assists,
          miss: r.missed,
          used: r.used,
        });
      }
      writeFileSync(
        join(out, profile + "-" + block + ".json.gz"),
        gzipSync(JSON.stringify({ task, rows })),
        { flag: "wx" },
      );
      await worker.close();
    }),
  );
} finally {
  await browser.close();
}
writeFileSync(join(out, "result.json"), JSON.stringify({ sourceTree, result }, null, 2), {
  flag: "wx",
});
console.log(result);
