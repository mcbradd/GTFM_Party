import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { type TestContext, test } from "node:test";
import pkg from "../../package.json" with { type: "json" };
import "./edition/A1/release.ts";

const root = "tests/unit/root.test.ts";
const deep = "tests/unit/edition/one more level/case.test.ts";
const probe = (id: string, fails = false) =>
  [
    'import { test } from "node:test";',
    'import { appendFileSync } from "node:fs";',
    `test("${id}", () => {`,
    `  appendFileSync("executed", "${id}\\n");`,
    fails ? '  throw new Error("A1 planted assertion");' : "",
    "});",
  ].join("\n");

// Use the project's public Node invocation in a miniature checkout. A direct call
// to Node avoids recursively inheriting the parent's test reporter and npm shell.
function checkout(t: TestContext) {
  mkdirSync("test-results", { recursive: true });
  const cwd = mkdtempSync(resolve("test-results", "A1 proof "));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  function put(file: string, text: string) {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    writeFileSync(join(cwd, file), text);
  }
  put("package.json", JSON.stringify(pkg));
  if (existsSync("scripts/edition/run")) {
    cpSync("scripts/edition/run", join(cwd, "scripts/edition/run"), { recursive: true });
  }
  function run(command: string, ...extra: string[]) {
    const [node, ...args] = command.split(" ");
    assert.equal(node, "node");
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const result = spawnSync(process.execPath, [...args, ...extra], {
      cwd,
      env,
      encoding: "utf8",
      timeout: 30000,
    });
    assert.ifError(result.error);
    assert.equal(result.signal, null);
    const output = result.stdout + result.stderr;
    assert.doesNotMatch(output, /ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|SyntaxError|ENOENT/);
    return { code: result.status, output };
  }
  const log = join(cwd, "executed");
  const executed = () => (existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : []);
  put(root, probe("root"));
  put(deep, probe("nested"));
  put("tests/unit/edition/helper.ts", 'throw Error("helper executed")');
  return { put, run, executed };
}

test("discovery control: the deep assertion really fails when addressed directly", (t) => {
  const { put, run, executed } = checkout(t);
  put(deep, probe("nested", true));
  const result = run("node --test", deep);
  assert.equal(result.code, 1, result.output);
  assert.match(result.output, /A1 planted assertion/);
  assert.deepEqual(executed(), ["nested"]);
});

test("discovery control: preserve a root suite", (t) => {
  const { run, executed } = checkout(t);
  const result = run(pkg.scripts.unit);
  assert.equal(result.code, 0, result.output);
  assert.ok(executed().includes("root"), result.output);
});

test("discovery refuses green when only the nested assertion fails", (t) => {
  const { put, run, executed } = checkout(t);
  put(deep, probe("nested", true));
  const result = run(pkg.scripts.unit);
  assert.equal(result.code, 1, `nested failure escaped the configured unit gate\n${result.output}`);
  assert.match(result.output, /A1 planted assertion/);
  assert.deepEqual(executed().sort(), ["nested", "root"]);
});

test("discovery lists and runs both files exactly once and ignores helpers", (t) => {
  const { run, executed } = checkout(t);
  const result = run(pkg.scripts.unit);
  assert.equal(result.code, 0, result.output);
  assert.deepEqual(executed().sort(), ["nested", "root"]);
  const first = result.output.indexOf(deep);
  assert.ok(first >= 0 && first < result.output.indexOf(root), result.output);
});

test("discovery refuses a nested file without executed tests", (t) => {
  const { put, run } = checkout(t);
  for (const empty of ["export {};", 'import test from "node:test"; test.skip("future",()=>{});']) {
    put(deep, empty);
    const result = run(pkg.scripts.unit);
    assert.equal(result.code, 1, result.output);
    assert.match(result.output, /zero|no (executed )?tests/i);
    assert.ok(result.output.includes(deep));
  }
});

const build = {
  sha: "a".repeat(40),
  time: "2026-12-19T11:00:00.000Z",
  version: "0.1.2+70.1",
  artifact: "b".repeat(64),
};
const first = { id: "classic", build, files: [root] };
const second = { id: "edition", build, files: [deep] };

test("a complete matching plan permits both suites", (t) => {
  const { put, run, executed } = checkout(t);
  put("plan.json", JSON.stringify({ build, shards: [first, second] }));
  const result = run(pkg.scripts.unit, "--plan", "plan.json");
  assert.equal(result.code, 0, result.output);
  assert.deepEqual(executed().sort(), ["nested", "root"]);
});

for (const [label, shards, refusal] of [
  ["empty selection", [], /empty|zero/i],
  ["duplicate shard", [first, { ...second, id: first.id }], /duplicate/i],
  ["repeated file", [first, { ...second, files: [deep, root] }], /duplicate/i],
  ["lost test", [first], /missing|omitted/i],
  ["foreign file", [first, { ...second, files: ["../case.test.ts"] }], /unknown|invalid/i],
  ["malformed fixture", [{ files: 42 }], /invalid/i],
  ...Object.entries({
    sha: "c".repeat(40),
    time: "2026-12-19T11:00:00.001Z",
    version: "0.1.2+70.2",
    artifact: "d".repeat(64),
  }).map(([key, value]) => {
    const changed = { ...second, build: { ...build, [key]: value } };
    return [`changed ${key}`, [first, changed], /mixed|mismatch/i] as const;
  }),
] as const) {
  test(`refuse before execution: ${label}`, (t) => {
    const { put, run, executed } = checkout(t);
    put("plan.json", JSON.stringify({ build, shards }));
    const result = run(pkg.scripts.unit, "--plan", "plan.json");
    assert.equal(result.code, 1, result.output);
    assert.match(result.output, refusal);
    assert.deepEqual(executed(), []);
  });
}

test("worker type checks allow messaging but reject DOM in a transitive import", (t) => {
  const { put, run } = checkout(t);
  assert.match(pkg.scripts.check, /&& npm run worker\b/);
  const command = Reflect.get(pkg.scripts, "worker");
  assert.equal(typeof command, "string");
  put("src/games/edition/worker/start.ts", 'import "../sim/model.ts"; postMessage(42);');
  const model = "src/games/edition/sim/model.ts";
  put(model, "export const gravity = 9.81;");
  const ok = run(command);
  assert.equal(ok.code, 0, ok.output);
  put(model, "export const gravity = document.title;");
  const bad = run(command);
  assert.notEqual(bad.code, 0);
  assert.match(bad.output, /document/);
  assert.match(bad.output, /model\.ts/);
});
