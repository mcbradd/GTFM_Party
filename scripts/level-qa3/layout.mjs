// #3. Exercise the actual preview validator on every maker recipe and arm.
// First discovery room per profile family and creek width in the first hour.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { build, preview } from "vite";
import { transform } from "../level-study/instrument.mjs";

const [out, source = "scripts/level-study/approach.mjs"] = process.argv.slice(2);
const { observeApproach } = await import(pathToFileURL(resolve(source)));
const profiles = [
  89796, 61248, 247698, 264090, 241842, 262896, 96798, 171103, 247303, 134587, 14437, 268255, 54319,
  112711, 242708, 55442, 287924, 36314, 176480, 53684, 79736, 149631, 8565, 202869, 80745, 273117,
  139233, 164277, 268444, 130066, 285478, 28954, 205072, 42292, 172168, 199349, 266771, 80849,
  194975, 236819, 1925, 271325,
];
const tasks = [];
const variantsByArm = {};
for (const [i, profile] of profiles.entries()) {
  const layout = profile % 6,
    room = Math.floor(profile / 6);
  assert.equal(i, layout * 7 + ((profile * 137 + room) % 7));
  for (const y of [237, 210, 175, 120, 78, 52])
    for (const x of [3044, 3052, 3064, 3072, 3080, 3088, 3096, 3108, 3116]) {
      const end = layout % 2 ? 2792 + 38 * (layout % 3) + ((profile * 137 + room) % 7) * 30 : 0;
      const actual = Math.max(x, end + 25);
      for (const [arm, bag, height] of [
        ["trial", actual, y],
        ["mirror", 6160 - actual, y],
        ["low", actual, 305],
      ]) {
        tasks.push({ arm, room, profile, layout, site: { bag, y: height, stone: 3170 } });
        variantsByArm[arm] = (variantsByArm[arm] ?? 0) + 1;
      }
    }
}
function expose(source, id) {
  if (!id.endsWith("/edition/party.ts")) return;
  const mark = "function courseRejected() {";
  assert.equal(source.split(mark).length, 2);
  return source.replace(
    mark,
    `
   globalThis.checkOpening=(task)=>{
     globalThis.study=task;
     const {hash}=cpuCourse(task.layout,0,task.profile);
     return [loadLayout(hash,true),hash];
   };
   ${mark}`,
  );
}
const config = {
  build: { outDir: "test-results/level-qa3/validate", emptyOutDir: true },
  logLevel: "error",
};
await build({
  ...config,
  plugins: [transform, observeApproach, expose].map((transform, i) => ({
    name: `layout-${i}`,
    enforce: "pre",
    transform,
  })),
});
const host = await preview({
  ...config,
  preview: { port: 4552, strictPort: true, host: "127.0.0.1" },
});
const browser = await chromium.launch();
try {
  const p = await browser.newPage();
  await p.goto(host.resolvedUrls.local[0]);
  await p.waitForFunction(() => !!globalThis.checkOpening);
  const rows = await p.evaluate((tasks) => tasks.map((t) => globalThis.checkOpening(t)), tasks);
  const failed = tasks.flatMap((task, i) => (rows[i][0] ? [] : [task]));
  const summary = {
    tree: execFileSync("git", ["rev-parse", "HEAD:src"], { encoding: "utf8" }).trim(),
    observer: createHash("sha256").update(readFileSync(source)).digest("hex"),
    profiles,
    variantsByArm,
    attempts: rows.length,
    distinctHashes: new Set(rows.map((r) => r[1])).size,
    failed,
  };
  console.log(summary.attempts, summary.failed.length, [...new Set(failed.map((t) => t.arm))]);
  writeFileSync(resolve(out, "layout-actual.json"), JSON.stringify(summary, null, 2));
  assert.deepEqual(failed, []);
} finally {
  await browser.close();
  await host.close();
}
