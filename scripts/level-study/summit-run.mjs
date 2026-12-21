// Replay stock first, then measure a balanced race under an actual maker layout.
// Complete and log every explanation before a new room is allowed to launch.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync, appendFileSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";
import { startBrowser, openings } from "./instrument.mjs";
import { observeSummit, variants, placements, aid, runways } from "./summit-study.mjs";
import {
  verifySummit,
  leaders,
  plan,
  conclude,
  conditions,
  summitStats,
  names,
} from "./summit-metrics.mjs";
import { dominant, observe } from "./analysis.mjs";
import { ascentLeader, ascentStats } from "./ascent.mjs";
const string = { type: "string" };
const { values: args } = parseArgs({
  options: {
    out: string,
    previous: string,
    port: string,
    workers: string,
    seed: string,
    "active-seconds": string,
    count: string,
    pilot: { type: "boolean" },
  },
});
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const bytes = (path) => readFileSync(path);
const seconds = 45,
  deadline = 5400,
  workers = Number(args.workers ?? 10),
  port = Number(args.port ?? 4644);
const seed = Number(args.seed ?? randomBytes(4).readUInt32LE()),
  out = args.out;
const activeTargetMs = 1000 * Number(args["active-seconds"] ?? 0);
assert.ok(out && args.previous && Number.isInteger(workers) && workers >= 1 && workers <= 16);
assert.ok(Number.isSafeInteger(activeTargetMs) && activeTargetMs >= 0);
assert.ok(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff);
const sourceTree = git("rev-parse", "HEAD:src");
assert.equal(sourceTree, git("rev-parse", "b2eb26d:src"));
assert.equal(git("status", "--porcelain", "--", "src", "package-lock.json", "vite.config.ts"), "");
const previous = bytes(join(args.previous, "events.jsonl"));
const old = previous.toString().trim().split("\n").map(JSON.parse);
assert.equal(old.at(-1).type, "complete");
const index=JSON.parse(bytes(join(args.previous,"manifest.json")));
assert.equal(index.revision,"b700085d9b9516873e05e97731c3d8999c2f7ebe");
const exclude=[...new Set([...index.exclude, ...old.filter(e=>e.type==="level").map(e=>e.room)])].sort((a,b)=>a-b);
function profiles(state) {
  const excluded = new Set(exclude);
  const rooms = Array.from({ length: 49152 }, (_, i) => i).filter((i) => !excluded.has(i));
  function pick(n) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  }
  return rooms.map((_, i) => {
    const j = i + pick(rooms.length - i);
    [rooms[i], rooms[j]] = [rooms[j], rooms[i]];
    return { profile: rooms[i] * 6 + pick(6), recipe: pick(8),priorRecipe:pick(8) };
  });
}
const queue = args.pilot
  ? [29868,217101,21228,197692,294324,242824,227601,124143,9828,74038,114457,90865].map((profile,i)=>({profile,recipe:i%8,priorRecipe:(i+3)%8}))
  : profiles(seed);
assert.ok(!activeTargetMs || (!args.pilot && !args.count && activeTargetMs >= 3600000));
assert.ok(activeTargetMs || args.pilot || args.count);
const limit = Number(args.count ?? queue.length);
assert.ok(Number.isInteger(limit) && limit > 0 && limit <= queue.length);
function union(segments) {
  let end = 0,
    ms = 0;
  for (const [a, b] of segments.sort((x, y) => x[0] - y[0])) {
    assert.ok(b > a && a > 0);
    ms += Math.max(0, b - Math.max(end, a));
    end = Math.max(end, b);
  }
  return ms;
}
mkdirSync(out);
mkdirSync(join(out, "levels"));
const log = (type, data) =>
  appendFileSync(
    join(out, "events.jsonl"),
    JSON.stringify({ type, at: new Date().toISOString(), ...data }) + "\n",
    { flush: true },
  );
const manifest = {
  start: new Date().toISOString(),
  pid: process.pid,
  revision: git("rev-parse", "HEAD"),
  baseline: git("rev-parse", "b2eb26d"),
  sourceTree,
  node: process.version,
  protocol: args.pilot?null:git("rev-parse","HEAD:docs/level-design/loop-04/protocol.md"), placements,aid,runways,
  args,
  seed,
  seconds,
  workers,
  port,
  activeTargetMs,
  openings,
  approaches: names,
  screen: ["base", "prior", "stock", "trial"],
  tests: conditions,
  exclude,
  previous: sha(previous),
  scripts: Object.fromEntries(
    ["instrument", "approach", "analysis", "ascent", "contact-metrics", "summit-study","summit-metrics","summit-run"].map(
      (file) => [file, sha(bytes(new URL(file + ".mjs", import.meta.url)))],
    ),
  ),
  time: "Sum of unions of racing intervals per completed level. No setup, idle time, suspended samples or double counting workers.",
  dominance:
    "Each pair uses 24 assignments per tactic. Require 16 finishes, at least 24 additional strict beats, positive margin in each block and a strict lead in at least 7 of 12 races.",
};
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
const browser = await startBrowser(port, observeSummit);
let count = 0,
  races = 0,
  activeMs = 0,
  triggered = 0,
  pairs = 0,
  held = 0;
const status = () => ({ count, races, activeMs, triggered, pairs, held });
try {
  const pool = await Promise.all(Array.from({ length: workers }, () => browser.worker(seconds)));
  for (const { profile, recipe, priorRecipe } of queue.slice(0, limit)) {
    const room = Math.floor(profile / 6),
      layout = profile % 6;
    const path = join(out, "levels", profile + ".jsonl.gz");
    const event = (type, entry) => log(type, { profile, room, layout, recipe, priorRecipe, ...entry });
    const arms = variants(profile, recipe, priorRecipe);
    event("level", { count, activeMs, site: arms.trial.site });
    const stats = {}, records = {},
      hashes = {},
      intervals = [];
    let base;
    async function batch(list) {
      const tasks = list.flatMap((arm) =>
        [0, 1].map((block) => ({ profile, room, layout, recipe, priorRecipe, arm, block, ...arms[arm] })),
      );
      const results = [];
      let next = 0;
      await Promise.all(
        pool.slice(0, tasks.length).map(async (worker) => {
          while (next < tasks.length) {
            const id = next++,
              task = tasks[id];
            const rows = await worker.match(task);
            results[id] = rows;
            intervals.push(...rows.flatMap((r) => r.intervals));
            appendFileSync(
              path,
              gzipSync(JSON.stringify({ type: "match", ...task, rows }) + "\n"),
              { flush: true },
            );
          }
        }),
      );
      base ??= results[0][0];
      for (const [j, task] of tasks.entries()) verifySummit(results[j], task, base, deadline);
      for (const [j, arm] of list.entries()) {
        const rows = results.slice(2 * j, 2 * j + 2).flat();
        records[arm]=rows;
        const summary = (stats[arm] = summitStats(rows, deadline, openings));
        const course = rows[0].hash;
        const sameLayout = Object.keys(hashes).filter((key) => hashes[key] === course);
        hashes[arm] = course;
        assert.equal(rows[6].hash, course);
        const details = summary.tactics
          .filter((t) => t.n)
          .map(
            (t) =>
              t.name +
              " " +
              t.contacts +
              "/" +
              t.n +
              " touched, " +
              t.finishes +
              " finished, " +
              t.beats +
              " beats, " +
              t.third + " qualified, "+t.opportunities+" eligible land choices, "+t.deferred+" deferred, "+t.accepted+" accepted plans, "+t.activated+" used, "+t.roofReady+"/"+t.roof+" at roof with three, "+t.short+" still short, "+t.belt+" on belt, "+t.under30Finish+"/"+t.under30+" slow finished",
          )
          .join(". ");
        const note =
          details +
          ". " +
          summary.makerFinishes +
          "/12 makers finished. " +
          summary.allMiss +
          " wipeouts. " +
          summary.rejected +
          " rejected, " +
          summary.pending +
          " pending." +
          (sameLayout.length ? " Same layout as " + sameLayout.join(", ") + "." : "");
        const original =
          arm === "base"
            ? {
                opening: dominant(observe(rows, deadline)),
                ascent: ascentLeader(ascentStats(rows)) ?? null,
              }
            : {};
        event("observation", { arm, course, sameLayout, stats: summary, note, ...original });
        races += rows.length;
      }
    }
    await batch(manifest.screen);
    const comparisons = leaders(stats.trial);
    if (!comparisons.length)
      event("no-dominance", {
        note: "No pair satisfied the complete screen. Retain this level and all failed approaches.",
      });
    else {
      const prediction = plan(comparisons, arms.trial);
      event("hypothesis", prediction);
      await batch(conditions);
      const results = conclude(stats, comparisons);
      event("verdict", {
        results,
        repeat:hashes.near===hashes.trial?"near":"far",
        note:"One bag treatment repeats trial exactly. Effects are limited to this compared field.",
      });
      triggered++;
      held += results.filter((t) => t.support).length;
      pairs += results.length;
    }
    event("aid-plan", {tests:["aid","runway"],note:"Each maker belt should shorten mean time to its checkpoint and add finishes without removing any. Use far bank for aid and mill approach for runway. Include all 72. Track slower entrants separately."});
    await batch(["aid","runway"]);
    const joined=(key,f)=>stats[key].tactics.reduce((n,t)=>n+t[f],0);
    for(const arm of ["aid","runway"]) {
      const checkpoint=arm==="aid"?"farTicks":"millTicks";
      const saved=joined("trial",checkpoint)-joined(arm,checkpoint);
      const gained=stats[arm].finishes-stats.trial.finishes;
      const slow=joined(arm,"under30Finish")-joined("trial","under30Finish");
      const lost=records.trial.flatMap((r,j)=>r.racers.filter((p,i)=>p.finish&&!records[arm][j].racers[i].finish)).length;
      event("aid-verdict",{arm,checkpoint,saved,gained,slow,lost,support:saved>0&&gained>0&&!lost,
        note:arm+" saved "+saved+" summed capped "+checkpoint+", net finishes "+gained+", net slow finishes "+slow+", prior finishes lost "+lost+". Direct overlap and assignment interference are possible."});
    }
    const levelMs = union(intervals);
    activeMs += levelMs;
    count++;
    event("level-complete", { ...status(), levelMs, sha256: sha(bytes(path)) });
    console.log(new Date().toISOString(), profile, recipe, JSON.stringify(status()));
    if (activeTargetMs && activeMs >= activeTargetMs) break;
  }
  assert.ok(activeMs >= activeTargetMs);
  log("complete", status());
} catch (error) {
  log("error", { ...status(), error: String(error), stack: error.stack });
  throw error;
} finally {
  await browser.close();
}
