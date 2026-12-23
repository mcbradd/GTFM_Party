// Replay stock first, then measure a balanced race under an actual maker layout.
// Complete and log every explanation before a new room is allowed to launch.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";
import { dominant, observe } from "./analysis.mjs";
import { ascentLeader, ascentStats } from "./ascent.mjs";
import { allocation, gear, observeFlight, variants, xs, ys } from "./flight.mjs";
import {
  conclude,
  conditions,
  flightStats,
  leaders,
  names,
  plan,
  verifyFlight,
} from "./flight-metrics.mjs";
import { openings, startBrowser } from "./instrument.mjs";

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
  port = Number(args.port ?? 4572);
const seed = Number(args.seed ?? randomBytes(4).readUInt32LE()),
  out = args.out;
const activeTargetMs = 1000 * Number(args["active-seconds"] ?? 0);
assert.ok(out && args.previous && Number.isInteger(workers) && workers >= 1 && workers <= 16);
assert.ok(Number.isSafeInteger(activeTargetMs) && activeTargetMs >= 0);
assert.ok(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff);
const sourceTree = git("rev-parse", "HEAD:src");
assert.equal(sourceTree, git("rev-parse", "161b435:src"));
assert.equal(git("status", "--porcelain", "--", "src", "package-lock.json", "vite.config.ts"), "");
const previous = bytes(join(args.previous, "events.jsonl"));
const old = previous.toString().trim().split("\n").map(JSON.parse);
assert.equal(old.at(-1).type, "complete");
const index = JSON.parse(bytes(join(args.previous, "manifest.json")));
assert.equal(index.revision, "8cb3f26a49df29eb0331a83a9862035fbbe5299b");
const exclude = [
  ...new Set([...index.exclude, ...old.filter((e) => e.type === "level").map((e) => e.room)]),
].sort((a, b) => a - b);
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
    return { profile: rooms[i] * 6 + pick(6), recipe: pick(54), priorRecipe: pick(8) };
  });
}
const queue = args.pilot
  ? [
      280874, 134267, 113150, 141212, 90722, 280827, 192467, 23087, 100451, 88638, 137166, 273410,
    ].map((profile, i) => ({
      profile,
      recipe: [4, 8, 9, 17, 22, 26, 27, 32, 35, 38, 46, 53][i],
      priorRecipe: i % 8,
    }))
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
  baseline: git("rev-parse", "161b435"),
  sourceTree,
  node: process.version,
  protocol: args.pilot ? null : git("rev-parse", "HEAD:docs/level-design/loop-03/protocol.md"),
  xs,
  ys,
  gear,
  allocation,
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
    [
      "instrument",
      "approach",
      "analysis",
      "ascent",
      "contact-metrics",
      "flight",
      "flight-metrics",
      "flight-run",
    ].map((file) => [file, sha(bytes(new URL(file + ".mjs", import.meta.url)))]),
  ),
  time: "Sum of unions of racing intervals per completed level. No setup, idle time, suspended samples or double counting workers.",
  dominance:
    "Each pair uses 24 assignments per tactic. Require 16 finishes, at least 24 additional strict beats, positive margin in each block and a strict lead in at least 7 of 12 races.",
};
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
const browser = await startBrowser(port, observeFlight);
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
    const event = (type, entry) =>
      log(type, { profile, room, layout, recipe, priorRecipe, ...entry });
    const arms = variants(profile, recipe, priorRecipe);
    event("level", { count, activeMs, site: arms.trial.site });
    const stats = {},
      hashes = {},
      intervals = [];
    let base;
    async function batch(list) {
      const tasks = list.flatMap((arm) =>
        [0, 1].map((block) => ({
          profile,
          room,
          layout,
          recipe,
          priorRecipe,
          arm,
          block,
          ...arms[arm],
        })),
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
      for (const [j, task] of tasks.entries()) verifyFlight(results[j], task, base, deadline);
      for (const [j, arm] of list.entries()) {
        const rows = results.slice(2 * j, 2 * j + 2).flat();
        const summary = flightStats(rows, deadline, openings);
        stats[arm] = summary;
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
              t.earlyLaunches +
              " launched first without chalk, " +
              t.airborne +
              " active early paths, " +
              t.changed +
              " changed steering steps on at least one tick, " +
              t.priorities.reduce((n, x) => n + x.used, 0) +
              " assigned kit launches",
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
      const prediction = plan(comparisons, arms.trial.site);
      event("hypothesis", prediction);
      await batch(conditions);
      const results = conclude(stats, comparisons);
      event("verdict", {
        results,
        repeat: hashes.mirror === hashes.trial,
        note:
          hashes.mirror === hashes.trial
            ? "Mirror is the original physical layout again. Count it as a repeated contrast, not independent confirmation."
            : "All contrasts use the original selected pairs. Causal interpretation is limited to these tested courses.",
      });
      triggered++;
      held += results.filter((t) => t.support).length;
      pairs += results.length;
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
