import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { release } from "node:os";
import { resolve } from "node:path";
import { isDeepStrictEqual as equal } from "node:util";

// One isolated Node rule file per run. The caller must supply the complete C04
// dependency closure and pin the returned digest independently of this directory.
// Never use for integration, deployment or live proof.
export type ComponentPlan = {
  version: 1;
  scope: "component";
  story: string;
  instance: string;
  author: string;
  checker: string;
  source: string[];
  imports: string[];
  schemas: string[];
  fixtures: string[];
  assets: string[];
  licenses: string[];
  flags: Record<string, string>;
  prerequisites: Record<string, string>;
  test: string;
  assertions: string[];
  outputs: string[]; // additional flat files written to RECEIPT_DIR
  limitations: string;
};

type Reference = { directory: string; digest: string; passed: boolean };
const reporter = "scripts/studio/receiptReporter.ts";
const runs = "test-results/receipts";
const logs = ["stdout.json", "stderr.log"];
const seal = "receipt.json";
const sha = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");

function text(value: string) {
  assert(typeof value === "string" && value && value === value.trim());
  return value;
}

function unique(values: string[]) {
  assert(Array.isArray(values) && new Set(values).size === values.length);
  return values.map(text).sort();
}

function entries(record: Record<string, string>) {
  assert(Object.getPrototypeOf(record) === Object.prototype);
  return Object.keys(record)
    .sort()
    .map((key) => [text(key), text(record[key])]);
}

function regular(path: string) {
  const parts = text(path).split("/");
  let current = ".";
  for (const part of parts) {
    assert(part && part !== ".." && part !== "." && !/[\\:\0]/.test(part));
    current += `/${part}`;
    assert(!lstatSync(current).isSymbolicLink(), "linked receipt file");
  }
  assert(lstatSync(current).isFile());
  return readFileSync(current);
}

function files(paths: string[]) {
  return unique(paths).map((path) => [path, sha(regular(path))]);
}

function snapshot(plan: ComponentPlan) {
  const {
    version,
    scope,
    story,
    instance,
    author,
    checker,
    source,
    imports,
    schemas,
    fixtures,
    assets,
    licenses,
    flags,
    prerequisites,
    test,
    assertions,
    outputs,
    limitations,
    ...unknown
  } = plan;
  assert.deepEqual(unknown, {});
  assert(version === 1 && scope === "component");
  assert(text(author).toLowerCase() !== text(checker).toLowerCase());
  assert(source.length && assertions.length && Array.isArray(outputs));
  assert(!text(test).startsWith("-") && /\.test\.[cm]?[jt]s$/.test(test));
  for (const name of unique([...logs, seal, ...outputs])) assert(/^[\w-][\w.-]*$/.test(name));
  const dependencies = entries(prerequisites);
  for (const [, hash] of dependencies) assert(/^[a-f0-9]{64}$/.test(hash));
  return {
    version,
    scope,
    story: text(story),
    instance: text(instance),
    author,
    checker,
    source: files(source),
    imports: files(imports),
    schemas: files(schemas),
    fixtures: files(fixtures),
    assets: files(assets),
    licenses: files(licenses),
    flags: entries(flags),
    prerequisites: dependencies,
    runner: files([
      "package.json",
      "package-lock.json",
      "scripts/studio/receipt.ts",
      reporter,
      test,
    ]),
    platform: {
      os: process.platform,
      release: release(),
      arch: process.arch,
      node: process.version,
    },
    command: [process.execPath, "--test", `--test-reporter=./${reporter}`, test],
    assertions: unique(assertions),
    outputs: unique([...logs, ...outputs]),
    limitations: text(limitations),
    invalidation: "Any declared input, check or artifact change",
  };
}

// The full receipt binds HEAD. A disjoint commit need not change this slice key.
export function receiptKey(plan: ComponentPlan) {
  return sha(JSON.stringify(snapshot(plan)));
}

function artifacts(directory: string) {
  return readdirSync(directory)
    .filter((name) => name !== seal)
    .sort()
    .map((name) => [name, sha(regular(`${directory}/${name}`))]);
}

function observed(directory: string, plan: ComponentPlan) {
  try {
    const { passed, failures, summaries } = JSON.parse(
      regular(`${directory}/stdout.json`).toString(),
    );
    const [file, overall] = summaries;
    return (
      equal(passed, unique(plan.assertions)) &&
      equal(failures, []) &&
      summaries.length === 2 &&
      file.file === plan.test &&
      !overall.file &&
      summaries.every(
        ({ success, counts }: { success: boolean; counts: { tests: number; passed: number } }) =>
          success === true && counts.tests === passed.length && counts.passed === passed.length,
      )
    );
  } catch {
    return false;
  }
}

function revision() {
  const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  assert(/^[a-f0-9]{40}$/.test(head));
  return head;
}

export function runReceipt(plan: ComponentPlan): Reference {
  const inputs = snapshot(plan);
  const sourceRevision = revision();
  for (const dir of ["test-results", runs]) {
    mkdirSync(dir, { recursive: true });
    assert(lstatSync(dir).isDirectory());
  }
  const directory = mkdtempSync(`${runs}/run-`);
  const started = new Date().toISOString();
  const [bin, ...args] = inputs.command;
  const result = spawnSync(bin, args, {
    timeout: 60_000,
    env: {
      SystemRoot: process.env.SystemRoot,
      RECEIPT_DIR: resolve(directory),
      RECEIPT_FLAGS: JSON.stringify(Object.fromEntries(inputs.flags)),
    },
  });
  const ended = new Date().toISOString();
  writeFileSync(`${directory}/stdout.json`, result.stdout ?? "", { flag: "wx" });
  writeFileSync(`${directory}/stderr.log`, result.stderr ?? "", { flag: "wx" });
  const outputs = artifacts(directory);
  const passed =
    !result.error &&
    result.status === 0 &&
    !result.signal &&
    equal(
      inputs.outputs,
      outputs.map(([name]) => name),
    ) &&
    observed(directory, plan) &&
    sourceRevision === revision() &&
    equal(inputs, snapshot(plan));
  const bytes = JSON.stringify({
    inputs,
    sourceRevision,
    directory,
    started,
    ended,
    exit: result.status,
    signal: result.signal,
    error: result.error?.message ?? null,
    outputs,
    passed,
  });
  // A crash before this exclusive final write leaves no usable receipt.
  writeFileSync(`${directory}/${seal}`, bytes, { flag: "wx" });
  return { directory, digest: sha(bytes), passed };
}

export function verifyReceipt(plan: ComponentPlan, ref: Reference): boolean {
  try {
    const { directory, digest, passed } = ref;
    if (passed !== true || !/^test-results\/receipts\/run-[\w-]+$/.test(directory)) return false;
    const bytes = regular(`${directory}/${seal}`);
    if (sha(bytes) !== digest) return false;
    const { inputs, sourceRevision, started, ended, ...result } = JSON.parse(bytes.toString());
    if (!equal(inputs, snapshot(plan)) || !/^[a-f0-9]{40}$/.test(sourceRevision)) return false;
    if (!(Date.parse(started) <= Date.parse(ended))) return false;
    const outputs = artifacts(directory);
    return (
      equal(
        inputs.outputs,
        outputs.map(([name]) => name),
      ) &&
      equal(result, { directory, exit: 0, signal: null, error: null, outputs, passed: true }) &&
      observed(directory, plan)
    );
  } catch {
    return false;
  }
}
