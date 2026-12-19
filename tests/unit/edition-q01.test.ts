import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test, { type TestContext } from "node:test";

const packageFile = new URL("../../package.json", import.meta.url);
const runnerDir = new URL("../../scripts/edition/run/", import.meta.url);
const sentinelFile = new URL("./edition/Q01.red/sentinel.ts", import.meta.url);

const rootSentinel = "tests/unit/q01-root-sentinel.test.ts";
const nestedSentinel = "tests/unit/edition/q01-case/deep/q01-nested-sentinel.test.ts";
const duplicateSentinel = "tests/unit/edition/q01-case/duplicate/q01-nested-sentinel.test.ts";
const expectedIds = ["q01-nested-sentinel", "q01-root-sentinel"];
const nestedFailure = "Q01 deliberate nested assertion failure";

function placeSentinel(root: string, path: string) {
  const destination = join(root, path);
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(sentinelFile, destination);
}

function projectUnitCommand(t: TestContext) {
  const temporaryDirectory = resolve(tmpdir());
  const root = mkdtempSync(join(temporaryDirectory, "gtfm-q01-"));
  assert.equal(dirname(root), temporaryDirectory);
  t.after(() => rmSync(root, { recursive: true, force: true }));
  copyFileSync(packageFile, join(root, "package.json"));
  if (existsSync(runnerDir)) {
    cpSync(runnerDir, join(root, "scripts/edition/run"), { recursive: true });
  }
  placeSentinel(root, rootSentinel);
  placeSentinel(root, nestedSentinel);
  return root;
}

function observe(root: string, command: string, args: string[], failNested = false) {
  const ledger = join(root, "execution.log");
  rmSync(ledger, { force: true });
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    Q01_SENTINEL_LEDGER: ledger,
    Q01_SENTINEL_FAILURE: failNested ? "1" : "0",
  };
  // The projected command starts a separate test runner.
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    env,
    shell: command !== process.execPath,
    timeout: 30_000,
  });
  assert.ifError(result.error);
  assert.equal(result.signal, null, "unit child must exit normally");
  return {
    exit: result.status,
    output: `${result.stdout}${result.stderr}`,
    ids: existsSync(ledger) ? readFileSync(ledger, "utf8").trimEnd().split("\n").sort() : [],
  };
}

function configuredUnitCommand() {
  const packageJson = JSON.parse(readFileSync(packageFile, "utf8"));
  const command: unknown = packageJson.scripts?.unit;
  assert.ok(typeof command === "string", "the package must declare a unit command");
  return command;
}

test("Q01 direct Node control accounts for a root test and a nested test", (t) => {
  const root = projectUnitCommand(t);
  const passing = observe(root, process.execPath, ["--test", rootSentinel, nestedSentinel]);
  assert.equal(passing.exit, 0, passing.output);
  assert.deepEqual(passing.ids, expectedIds);

  const failing = observe(root, process.execPath, ["--test", rootSentinel, nestedSentinel], true);
  assert.deepEqual(failing.ids, expectedIds);
  assert.equal(failing.exit, 1, failing.output);
  assert.ok(failing.output.includes(nestedFailure), failing.output);
});

test("Q01 direct Node controls expose duplicate, wrong and zero selections", (t) => {
  const root = projectUnitCommand(t);
  placeSentinel(root, duplicateSentinel);

  const duplicate = observe(root, process.execPath, [
    "--test",
    rootSentinel,
    nestedSentinel,
    duplicateSentinel,
  ]);
  assert.equal(duplicate.exit, 0, duplicate.output);
  assert.deepEqual(duplicate.ids, ["q01-nested-sentinel", ...expectedIds]);

  const wrong = observe(root, process.execPath, ["--test", rootSentinel]);
  assert.equal(wrong.exit, 0, wrong.output);
  assert.deepEqual(wrong.ids, ["q01-root-sentinel"]);

  const empty = observe(root, process.execPath, [
    "--test",
    "--test-name-pattern=^unselected$",
    rootSentinel,
    nestedSentinel,
  ]);
  assert.equal(empty.exit, 0, empty.output);
  assert.deepEqual(empty.ids, []);
});

test("Q01 the configured unit command discovers and runs the nested case once", (t) => {
  const root = projectUnitCommand(t);
  const passing = observe(root, configuredUnitCommand(), []);
  assert.equal(passing.exit, 0, passing.output);
  assert.deepEqual(
    passing.ids,
    expectedIds,
    `Configured unit command must execute both cases.\n${passing.output}`,
  );
});

test("Q01 the configured unit command propagates an actual nested assertion failure", (t) => {
  const root = projectUnitCommand(t);
  const failing = observe(root, configuredUnitCommand(), [], true);
  assert.equal(failing.exit, 1, failing.output);
  assert.deepEqual(failing.ids, expectedIds, failing.output);
  assert.ok(failing.output.includes(nestedFailure), failing.output);
});
