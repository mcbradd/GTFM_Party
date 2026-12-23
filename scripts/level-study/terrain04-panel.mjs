import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [root, panel] = process.argv.slice(2);
assert(root && ["discovery", "fresh"].includes(panel));
const report = join(dirname(fileURLToPath(import.meta.url)), "terrain04-report.mjs");
const groups =
  panel === "discovery"
    ? {
        live: "discovery-live",
        original: "discovery-original",
        v9: "discovery-prior9",
        v10: "discovery-trial10",
        v11: "discovery-actual11",
        zero: "discovery-zero24",
        other: "discovery-other104",
      }
    : {
        live: "fresh-live",
        original: "fresh-original",
        v9: "fresh-prior9",
        v10: "fresh-trial10",
        v11: "fresh-actual11",
        v12: "fresh-actual12",
      };
const pairs = [
  ["live", "original"],
  ["live", "v9"],
  ["live", "v10"],
  ["live", "v11"],
  ["v9", "v10"],
  ["v9", "v11"],
  ["v10", "v11"],
];
if (panel === "discovery")
  pairs.push(["live", "zero"], ["live", "other"], ["v10", "zero"], ["v10", "other"]);
else for (const base of ["live", "original", "v9", "v10", "v11"]) pairs.push([base, "v12"]);
const out = {};
for (const [a, b] of pairs)
  out[`${a} -> ${b}`] = JSON.parse(
    execFileSync(process.execPath, [report, root, groups.live, groups[a], groups[b]], {
      maxBuffer: 32 * 1024 * 1024,
    }),
  );
console.log(JSON.stringify(out, null, 2));
