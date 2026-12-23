// Rerun exactly the published common and fresh panel schedule. No elapsed time here
// counts towards the discovery hour. Report progress only until the candidate is frozen.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { dominant, observe, verify } from "./analysis.mjs";
import { observeSupply, scenario } from "./approach.mjs";
import { ascentLeader, ascentStats } from "./ascent.mjs";
import { openings, startBrowser } from "./instrument.mjs";
import { observePiers } from "./piers.mjs";

const [out, sha, port = "4527", fresh = "96", common = "0", panel = "both"] = process.argv.slice(2);
const scope = process.argv[8];
assert.ok(!scope || ["standard", "challenge"].includes(scope));
assert.ok(["both", "common", "fresh"].includes(panel));
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const sourceTree = git("rev-parse", "HEAD:src");
const revision = git("rev-parse", sha);
assert.equal(sourceTree, git("rev-parse", revision + ":src"));
assert.equal(git("status", "--porcelain", "--", "src", "package-lock.json", "vite.config.ts"), "");
const hash = (x) => createHash("sha256").update(x).digest("hex");
const scripts = Object.fromEntries(
  ["instrument", "piers", "panels", "analysis", "ascent", "approach"].map((f) => [
    f,
    hash(readFileSync(new URL(f + ".mjs", import.meta.url))),
  ]),
);
const manifest = {
  pid: process.pid,
  started: new Date().toISOString(),
  revision,
  sourceTree,
  scope,
  scripts,
  openings,
  args: { baseline: true },
  activeTargetMs: 0,
};
mkdirSync(out);
const plans = [];
for (const [name, start] of [
  ["common", Number(common)],
  ["fresh", Number(fresh)],
]) {
  if (panel !== "both" && panel !== name) continue;
  const profiles = JSON.parse(
    execFileSync(process.execPath, ["scripts/level-analysis.mjs", "panel", String(start), "96"]),
  );
  for (const seconds of [45, 120])
    plans.push({ name, start, seconds, profiles: profiles.slice(0, seconds === 45 ? 96 : 12) });
}
assert.equal(
  new Set(
    plans.filter((t) => t.seconds === 45).flatMap((t) => t.profiles.map((x) => Math.floor(x / 6))),
  ).size,
  panel === "both" ? 192 : 96,
);
writeFileSync(join(out, "freeze.json"), JSON.stringify({ ...manifest, plans, panel }, null, 2));
const b = await startBrowser(Number(port), (s, id) => {
  const piers = observePiers(s, id);
  return scope ? (observeSupply(piers ?? s, id) ?? piers) : piers;
});
try {
  for (const seconds of [45, 120]) {
    const workers = await Promise.all(Array.from({ length: 12 }, () => b.worker(seconds)));
    for (const plan of plans.filter(
      (t) => t.seconds === seconds && (panel === "both" || t.name === panel),
    )) {
      const dir = join(out, plan.name + "-" + seconds);
      mkdirSync(join(dir, "levels"), { recursive: true });
      const record = (type, entry) =>
        appendFileSync(
          join(dir, "events.jsonl"),
          JSON.stringify({ type, at: new Date().toISOString(), ...entry }) + "\n",
        );
      writeFileSync(
        join(dir, "manifest.json"),
        JSON.stringify(
          { ...manifest, seconds, offset: plan.start, profiles: plan.profiles },
          null,
          2,
        ),
      );
      let count = 0,
        leaders = 0,
        ascentLeaders = 0;
      const status = () => ({ count, leaders, ascentLeaders, races: 12 * count, activeMs: 0 });
      let next = 0;
      await Promise.all(
        workers.map(async (w) => {
          while (next < plan.profiles.length) {
            const index = next++,
              profile = plan.profiles[index],
              room = Math.floor(profile / 6),
              layout = profile % 6;
            record("level", { index, profile, room, layout });
            const blocks = [];
            for (const block of [0, 1]) {
              const task = { profile, room, layout, block, arm: "base" };
              if (scope === "challenge") {
                task.recipe = index % 8;
                task.site = scenario(profile, task.recipe);
              }
              const rows = await w.match(task);
              if (scope) assert(rows.every((r) => r.approach.every((a) => a === 0)));
              verify(rows, task, seconds * 120);
              blocks.push({ ...task, type: "match", rows });
            }
            const rows = blocks.flatMap((t) => t.rows);
            const leader = dominant(observe(rows, seconds * 120));
            const mechanic = ascentLeader(ascentStats(rows));
            const bytes = gzipSync(blocks.map((t) => JSON.stringify(t) + "\n").join(""));
            writeFileSync(join(dir, "levels", profile + ".jsonl.gz"), bytes, { flag: "wx" });
            if (leader >= 0) leaders++;
            if (mechanic) ascentLeaders++;
            count++;
            record("level-complete", {
              index,
              profile,
              room,
              layout,
              ...status(),
              leader,
              sha256: hash(bytes),
            });
            if (count % 12 === 0)
              console.log(
                new Date().toISOString(),
                plan.name,
                seconds,
                count,
                plan.profiles.length,
              );
          }
        }),
      );
      assert.equal(count, plan.profiles.length);
      record("complete", status());
    }
    await Promise.all(workers.map((w) => w.close()));
  }
  writeFileSync(
    join(out, "complete.json"),
    JSON.stringify({
      completed: new Date().toISOString(),
      revision,
      sourceTree,
      races: panel === "both" ? 2592 : 1296,
    }),
  );
} finally {
  await b.close();
}
