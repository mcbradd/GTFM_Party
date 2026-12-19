import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { pipeline } from "node:stream/promises";
import { run } from "node:test";
import { spec } from "node:test/reporters";

function pathOf(file: string) {
  return relative(process.cwd(), file).split(sep).join("/");
}

function record(value: unknown): asserts value is Record<string, unknown> {
  assert(value && typeof value === "object" && !Array.isArray(value), "invalid record");
}

function identity(value: unknown) {
  record(value);
  const { sha, version, time, artifact } = value;
  assert(typeof sha === "string" && /^[0-9a-f]{40}$/.test(sha), "invalid revision");
  assert(typeof artifact === "string" && /^[0-9a-f]{64}$/.test(artifact), "invalid artifact");
  assert(typeof time === "string" && Number.isFinite(Date.parse(time)), "invalid time");
  assert.equal(new Date(time).toISOString(), time, "invalid timestamp");
  assert(
    typeof version === "string" && /^\d+\.\d+\.\d+\+(?:local\.\d+|\d+\.\d+)$/.test(version),
    "invalid version",
  );
  return { sha, version, time, artifact };
}

// Plans can disprove completeness, but can never choose what the runner executes.
function verifyPlan(plan: unknown, files: string[]) {
  record(plan);
  const build = identity(plan.build);
  assert(Array.isArray(plan.shards) && plan.shards.length > 0, "empty shard selection");
  const ids = new Set<string>();
  const inventory = new Set(files);
  const assigned = new Set<string>();
  for (const shard of plan.shards) {
    record(shard);
    const { id, files: paths } = shard;
    assert(typeof id === "string" && id.trim() !== "", "invalid shard id");
    assert(!ids.has(id), "duplicate shard id");
    ids.add(id);
    assert.deepEqual(identity(shard.build), build, "mixed build identity");
    assert(Array.isArray(paths) && paths.length > 0, "empty shard");
    for (const file of paths) {
      assert(inventory.has(file), "unknown file in shard");
      assert(!assigned.has(file), "duplicate file");
      assigned.add(file);
    }
  }
  assert.equal(assigned.size, inventory.size, "missing file in plan");
}

const files = readdirSync("tests/unit", { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".test.ts"))
  .map((entry) => pathOf(join(entry.parentPath, entry.name)))
  .sort();
assert(files.length > 0, "zero test files");
const args = process.argv.slice(2);
if (args.length) {
  assert(args.length === 2 && args[0] === "--plan", "expected --plan <file>");
  verifyPlan(JSON.parse(readFileSync(args[1], "utf8")), files);
}
for (const file of files) console.log(file);

// Node can report success for an empty file. Require each independent file's
// own summary, rather than relying on the aggregate or parsing reporter text.
const pending = new Set(files);
const stream = run({ files, execArgv: [] });
let success = false;
stream.on("test:summary", ({ file, counts, success: passed }) => {
  if (!file) {
    success = passed;
    return;
  }
  const path = pathOf(file);
  if (counts.passed + counts.failed > 0) {
    assert(pending.delete(path), "unexpected or duplicate suite result");
  }
});
await pipeline(stream, spec(), process.stdout, { end: false });
for (const file of pending) console.error("zero executed tests in", file);
if (!success || pending.size) process.exitCode = 1;
