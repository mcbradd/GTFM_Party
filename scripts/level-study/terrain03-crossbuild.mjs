import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Compact paired reports. The anchor remains live for every fixed cutoff.
const root = process.argv[2];
if (!root) throw new Error("Pass the terrain-03 raw evidence directory");
const report = join(dirname(fileURLToPath(import.meta.url)), "terrain03-report.mjs");
const panels = {
  discovery: [
    "discovery-control",
    "discovery-original",
    "discovery-prior9",
    "discovery-trial10",
    "probe-K",
  ],
  fresh: ["fresh-live", "fresh-original", "fresh-prior9", "fresh-trial10", "fresh-actual11"],
};
const pairs = [
  [1, 0],
  [0, 2],
  [0, 3],
  [0, 4],
  [2, 3],
  [2, 4],
  [3, 4],
];
const output = {};
for (const [panel, arms] of Object.entries(panels)) {
  output[panel] = {};
  for (const [a, b] of pairs) {
    const r = JSON.parse(
      execFileSync(process.execPath, [report, root, arms[0], arms[a], arms[b]], {
        maxBuffer: 32 * 1024 * 1024,
      }),
    );
    output[panel][`${arms[a]} -> ${arms[b]}`] = {
      scheduled: r.scheduled,
      joint: r.joint,
      fixed: r.fixed,
      own: r.own,
      jointFixed: r.jointFixed,
      jointOwn: r.jointOwn,
      interval: r.interval,
      stats: r.stats,
      meanDelay: r.meanDelay,
      slowMeanDelay: r.slowMeanDelay,
      severe: r.severe,
      stalls: r.stalls,
      longRateChange: r.longRateChange,
      turnLongRateChange: r.turnLongRateChange,
    };
  }
}
console.log(JSON.stringify(output, null, 2));
