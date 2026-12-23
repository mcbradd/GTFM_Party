// Study #3 through the production six-CPU host. See README.md for experiment limits.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";
import { arms, dominant, observe, predict, verdict, verify } from "./analysis.mjs";
import { ascentArms, ascentLeader, ascentPlan, ascentStats, ascentVerdict } from "./ascent.mjs";
import { openings, startBrowser } from "./instrument.mjs";

const string = { type: "string" },
  boolean = { type: "boolean" };
const { values: args } = parseArgs({
  options: {
    out: string,
    seconds: string,
    port: string,
    profiles: string,
    seed: string,
    count: string,
    "active-seconds": string,
    baseline: boolean,
    workers: string,
  },
});
const seconds = Number(args.seconds ?? 45);
const activeTargetMs = 1000 * Number(args["active-seconds"] ?? 0);
const workers = Number(args.workers ?? (args.baseline ? 2 : 8));
const port = Number(args.port ?? 4527);
const seed = Number(args.seed ?? randomBytes(4).readUInt32LE());
const out = args.out;
assert.ok(out && Number.isInteger(seconds) && seconds > 0 && seconds <= 3600);
assert.ok(
  Number.isSafeInteger(activeTargetMs) &&
    activeTargetMs >= 0 &&
    (!args.baseline || !activeTargetMs),
);
assert.ok(Number.isInteger(workers) && workers > 0 && workers <= 16);
assert.ok(Number.isSafeInteger(seed) && seed >= 0 && seed <= 0xffffffff);
const profiles = args.profiles
  ? JSON.parse(readFileSync(args.profiles, "utf8").replace(/^\uFEFF/, ""))
  : drawProfiles(seed);
const limit = Number(args.count ?? (args.profiles || activeTargetMs ? profiles.length : 1));
assert.ok(
  Number.isInteger(limit) &&
    limit > 0 &&
    limit <= profiles.length &&
    (!activeTargetMs || !args.count),
);
assert.equal(new Set(profiles).size, profiles.length);
for (const p of profiles) assert.ok(Number.isInteger(p) && p >= 0 && p < 6 * 65536);

function drawProfiles(state) {
  // One randomly drawn maker turn per room, room seeds 49152+ held out.
  function pick(n) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  }
  const rooms = Array.from({ length: 49152 }, (_, i) => i);
  return rooms.map((_, i) => {
    const at = i + pick(rooms.length - i);
    [rooms[i], rooms[at]] = [rooms[at], rooms[i]];
    return rooms[i] * 6 + pick(6);
  });
}
function unionMs(segments) {
  let previous = 0,
    sum = 0;
  for (const [begin, end] of segments.sort((a, b) => a[0] - b[0])) {
    assert.ok(end > begin && begin > 0);
    sum += Math.max(0, end - Math.max(previous, begin));
    previous = Math.max(previous, end);
  }
  return sum;
}
function digest(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
assert.equal(git("status", "--porcelain", "--", "src", "package-lock.json", "vite.config.ts"), "");
mkdirSync(out);
mkdirSync(join(out, "levels"));
const event = (type, data) =>
  appendFileSync(
    join(out, "events.jsonl"),
    JSON.stringify({ type, at: new Date().toISOString(), ...data }) + "\n",
    { flush: true },
  );
const manifest = {
  start: new Date().toISOString(),
  pid: process.pid,
  revision: git("rev-parse", "HEAD"),
  sourceTree: git("rev-parse", "HEAD:src"),
  node: process.version,
  scripts: Object.fromEntries(
    ["instrument", "analysis", "ascent", "run"].map((name) => [
      name,
      digest(new URL(name + ".mjs", import.meta.url)),
    ]),
  ),
  args,
  seed,
  seconds,
  workers,
  port,
  activeTargetMs,
  openings,
  arms: { ...arms, ...ascentArms },
  dominance:
    "12 races. At least 8 finishes, 6 firsts including ties, 7 strict wins against each rival, 12 more total strict beats than every rival. Maker bonus excluded.",
  firstAscent:
    "Observed first launch wins at least seven distinct races, including ties, and averages at least 3.5 beats per use. Controlled assignment tests this association separately.",
  clock:
    "Union of browser intervals for racing only, from launch to end, excluding interrupted samples over 1500 ms and all inter-round waits. Sum only after full level, never parallel worker seconds.",
};
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest, null, 2));
const browser = await startBrowser(port);
let activeMs = 0,
  count = 0,
  races = 0,
  leaders = 0,
  ascentLeaders = 0;
const status = () => ({ activeMs, count, races, leaders, ascentLeaders });
try {
  const pool = await Promise.all(Array.from({ length: workers }, () => browser.worker(seconds)));
  for (const profile of profiles.slice(0, limit)) {
    const room = Math.floor(profile / 6),
      layout = profile % 6;
    const path = join(out, "levels", profile + ".jsonl.gz");
    const log = (type, data) => event(type, { profile, room, layout, ...data });
    log("level", { count, activeMs });
    const results = {},
      intervals = [],
      byArm = {},
      ascents = {};
    let course, wpm;
    async function batch(names, kits) {
      const tasks = names.flatMap((arm) =>
        [0, 1].map((block) => ({
          profile,
          room,
          layout,
          arm,
          block,
          ...manifest.arms[arm],
          ...(arm.startsWith("cross") ? { kits } : {}),
        })),
      );
      const replies = [];
      let next = 0;
      await Promise.all(
        pool.map(async (w) => {
          while (next < tasks.length) {
            const index = next++,
              task = tasks[index];
            const rows = await w.match(task);
            verify(rows, task, seconds * 120);
            course ??= rows[0].hash;
            wpm ??= rows[0].wpm;
            if (task.bag) {
              const expected = JSON.parse(decodeURIComponent(course.split("#race=6.")[1]));
              expected[2].push(["climbing chalk", task.bag, 305]);
              assert.deepEqual(
                JSON.parse(decodeURIComponent(rows[0].hash.split("#race=6.")[1])),
                expected,
              );
            } else assert.equal(rows[0].hash, course);
            assert.deepEqual(rows[0].wpm, wpm);
            replies[index] = rows;
            intervals.push(...rows.flatMap((r) => r.intervals));
            appendFileSync(
              path,
              gzipSync(JSON.stringify({ type: "match", ...task, rows }) + "\n"),
              { flush: true },
            );
            races += rows.length;
          }
        }),
      );
      for (const [i, arm] of names.entries()) {
        const rows = replies.slice(2 * i, 2 * i + 2).flat();
        const stats = observe(rows, seconds * 120);
        results[arm] = stats;
        byArm[arm] = rows;
        const ascent = ascentStats(rows);
        ascents[arm] = ascent;
        const top = stats.reduce((best, s) => (best.beats >= s.beats ? best : s));
        const finishers = stats.reduce((total, s) => total + s.finishes, 0);
        const width = rows[0].right - rows[0].left;
        const repeat =
          !!manifest.arms[arm].width && byArm.base[0].right - byArm.base[0].left === width;
        log("observation", {
          arm,
          stats,
          width,
          course: rows[0].hash,
          ascent,
          repeat,
          note: `${finishers}/72 finished. ${top.opening} recorded ${top.beats} strict beats, ${top.first} first places including ties and ${top.used} credited opening uses. ${ascent.chalkContacts} touched chalk. ${ascent.makers} makers finished.${repeat ? " Width replicates baseline." : ""}`,
        });
      }
    }
    await batch(["base"]);
    const leader = dominant(results.base);
    const mechanic = ascentLeader(ascents.base);
    const height = mechanic ? ascentPlan(mechanic, ascents.base) : undefined;
    if (height) ascentLeaders++;
    if (leader >= 0) leaders++;
    if (leader === -1) {
      log("no-dominance", {
        note: "No opening met all four criteria. Keep this field in the denominator.",
      });
    }
    if (!height)
      log("no-ascent-dominance", {
        note: "No first launch won seven races and averaged 3.5 beats per use.",
      });
    if (!args.baseline && (height || leader >= 0)) {
      const hypothesis = leader >= 0 ? predict(leader) : undefined;
      if (hypothesis) log("hypothesis", hypothesis);
      if (height) log("ascent-hypothesis", height);
      await batch([...(hypothesis?.tests ?? []), ...(height?.tests ?? [])], height?.kits);
      if (hypothesis) log("verdict", verdict(results, hypothesis));
      if (height) log("ascent-verdict", ascentVerdict(byArm, ascents, height));
    }
    const levelMs = unionMs(intervals);
    activeMs += levelMs;
    count++;
    log("level-complete", { ...status(), levelMs, leader, sha256: digest(path) });
    console.log(new Date().toISOString(), profile, leader, JSON.stringify(status()));
    if (activeTargetMs && activeMs >= activeTargetMs) break;
  }
  assert.ok(activeMs >= activeTargetMs);
  event("complete", status());
} catch (e) {
  event("error", { ...status(), error: String(e), stack: e.stack });
  throw e;
} finally {
  await browser.close();
}
