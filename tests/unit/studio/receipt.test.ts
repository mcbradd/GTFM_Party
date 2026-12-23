import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import {
  type ComponentPlan,
  receiptKey,
  runReceipt,
  verifyReceipt,
} from "../../../scripts/studio/receipt.ts";

const rules: ComponentPlan = {
  version: 1,
  scope: "component",
  story: "C01",
  instance: "shared examples",
  author: "integrator",
  checker: "tools",
  source: ["src/core/raceScores.ts", "src/core/roundClock.ts"],
  imports: ["tests/unit/studio/validateExample.ts"],
  schemas: ["docs/studio/contracts.md"],
  fixtures: ["docs/studio/fixtures/v1.json"],
  assets: [],
  licenses: [],
  prerequisites: {},
  flags: {},
  test: "tests/unit/studio/contracts.test.ts",
  assertions: [
    "C01 all shared examples give the declared independent decision",
    "C01 replay and forged settings cannot become accepted edits",
    "C01 maker and generated receipts agree with separate production rules",
  ],
  outputs: [],
  limitations: "Isolated examples only. No network or release coverage.",
};

function fixture(body = 'test("rule", () => {});') {
  mkdirSync("test-results", { recursive: true });
  const dir = mkdtempSync("test-results/c03-");
  const input = `${dir}/case.json`;
  const file = `${dir}/rule.test.mjs`;
  writeFileSync(input, "{}");
  writeFileSync(file, `import { test } from "node:test";\n${body}`);
  return { ...rules, test: file, fixtures: [input], assertions: ["rule"] };
}

test("C03 equal inputs are stable, real six-seat rule assertions round-trip", () => {
  const reversed = {
    ...rules,
    source: [...rules.source].reverse(),
    assertions: [...rules.assertions].reverse(),
  };
  const first = runReceipt(rules);
  assert.equal(first.passed, true);
  assert.equal(receiptKey(rules), receiptKey(reversed));
  assert(verifyReceipt(reversed, first));
  const second = runReceipt(reversed);
  assert.notEqual(first.directory, second.directory);
  assert(verifyReceipt(rules, first));
  assert(verifyReceipt(rules, second));
  assert(!verifyReceipt({ ...rules, assertions: rules.assertions.slice(1) }, first));
  assert(!verifyReceipt({ ...rules, flags: { fast: "1" } }, first));
  assert(!verifyReceipt({ ...rules, prerequisites: { C01: "a".repeat(64) } }, first));
});

test("C03 fixture, test, output and missing evidence invalidate independently", () => {
  const plan = fixture();
  const ref = runReceipt(plan);
  assert(verifyReceipt(plan, ref));
  for (const path of [plan.fixtures[0], plan.test, `${ref.directory}/stdout.json`]) {
    const original = readFileSync(path);
    writeFileSync(path, "changed");
    assert(!verifyReceipt(plan, ref), path);
    writeFileSync(path, original);
    assert(verifyReceipt(plan, ref));
  }
  renameSync(`${ref.directory}/stdout.json`, `${ref.directory}/saved`);
  assert(!verifyReceipt(plan, ref));
});

test("C03 a different platform cannot attest the current inputs even with a matching file hash", () => {
  const plan = fixture();
  const ref = runReceipt(plan);
  const path = `${ref.directory}/receipt.json`;
  const receipt = JSON.parse(readFileSync(path, "utf8"));
  receipt.inputs.platform.os = "other-os";
  const bytes = JSON.stringify(receipt);
  writeFileSync(path, bytes);
  assert(
    !verifyReceipt(plan, { ...ref, digest: createHash("sha256").update(bytes).digest("hex") }),
  );
});

test("C03 interrupted, skipped, failed, unexpected or missing checks cannot inherit a pass", () => {
  for (const body of [
    'test("rule", () => process.exit(0));',
    'test.skip("rule", () => {});',
    'test("rule", () => { throw Error("failure") });',
    'test("rule", () => {}); test("extra", () => {});',
    'test("another", () => {});',
  ]) {
    const plan = fixture(body);
    const ref = runReceipt(plan);
    assert.equal(ref.passed, false, body);
    assert(!verifyReceipt(plan, ref));
  }
  const missing = { ...fixture(), outputs: ["absent.json"] };
  assert.equal(runReceipt(missing).passed, false);
});

test("C03 rejects incompatible plans, path escapes and self review", () => {
  for (const change of [
    { version: 2 },
    { scope: "release" },
    { unknown: "input" },
    { checker: rules.author },
    { assertions: [] },
    { assertions: ["one", "one"] },
    { source: ["../outside"] },
    { outputs: ["../outside"] },
  ]) {
    assert.throws(() => receiptKey({ ...rules, ...change } as ComponentPlan));
  }
});

test("C03 hashes additional test artifacts and rejects undeclared files", () => {
  const plan = fixture(`
    import { writeFileSync } from "node:fs";
    test("rule", () => writeFileSync(process.env.RECEIPT_DIR + "/score.json", "[5,4,3,2,0,0]"));
  `);
  assert.equal(runReceipt(plan).passed, false);
  const declared = { ...plan, outputs: ["score.json"] };
  const ref = runReceipt(declared);
  assert(verifyReceipt(declared, ref));
  writeFileSync(`${ref.directory}/score.json`, "[0,0,0,0,0,0]");
  assert(!verifyReceipt(declared, ref));
});
