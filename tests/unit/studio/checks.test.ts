import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkInventory, planChecks, reconcileChecks } from "../../../scripts/studio/checks.ts";
import { impactGraph } from "../../../scripts/studio/impact.ts";
import { type ComponentPlan, runReceipt } from "../../../scripts/studio/receipt.ts";

test("C05 matches checkout commands and refuses workflow or command drift", () => {
  const manifest = checkInventory();
  assert.deepEqual(manifest.scripts, JSON.parse(readFileSync("package.json", "utf8")).scripts);
  assert.equal(Object.keys(manifest.workflows).length, 6);
  assert.deepEqual(manifest.workflows["boards.yml"].events, ["issue_comment"]);
  assert.deepEqual(manifest.workflows["contributions.yml"].events, [
    "workflow_run",
    "schedule",
    "workflow_dispatch",
  ]);
  assert.deepEqual(manifest.workflows["audit.yml"].events, ["workflow_dispatch"]);
  assert(
    manifest.workflows["online-match.yml"].commands.includes("node scripts/check-map-seed.mjs"),
  );
  const missing = structuredClone(manifest);
  delete missing.workflows["online-match.yml"];
  assert.throws(() => checkInventory(missing));
  const weakened = structuredClone(manifest);
  weakened.scripts.test = "npm run build";
  assert.throws(() => checkInventory(weakened));
  const extra = structuredClone(manifest);
  extra.scripts.new = "node scripts/new.mjs";
  assert.throws(() => checkInventory(extra));
  const omitted = structuredClone(manifest);
  omitted.workflows["pages.yml"].commands.pop();
  assert.throws(() => checkInventory(omitted));
});

test("C05 keeps release, match, photo, public identity and steward fresh on both paths", () => {
  const changed = ["src/ui/settings/display.ts"];
  const fast = planChecks("fast", changed);
  const full = planChecks("milestone", changed);
  for (const plan of [fast, full]) {
    const ids = plan.fresh.map((gate) => gate.id);
    for (const id of [
      "build",
      "pages:build",
      "pages:deploy",
      "public",
      "online-match:match",
      "online-match:photo",
      "contributions:reconcile",
    ])
      assert(ids.includes(id), id);
    assert.equal(plan.fresh.find((gate) => gate.id === "display")?.phase, "local");
    assert.equal(plan.fresh.find((gate) => gate.id === "home")?.phase, "live");
    assert.equal(ids.length, new Set(ids).size);
  }
  assert(!fast.fresh.some((gate) => gate.id === "sandbox"));
  assert(
    planChecks("fast", ["src/games/edition/admission.ts"]).fresh.some(
      (gate) => gate.id === "sandbox",
    ),
  );
  for (const id of [
    "sandbox",
    "test",
    "studio:assign",
    "boards:validate",
    "audit:compare",
    "qa:items",
  ])
    assert(
      full.fresh.some((gate) => gate.id === id),
      id,
    );
  const reports = fast.fresh.map(({ id, artifacts }) => ({
    id,
    artifacts,
    run: fast.run,
    sha: fast.sha,
    conclusion: "success",
  }));
  reconcileChecks(fast, reports);
  assert.throws(() => reconcileChecks(fast, reports.slice(1)));
  const incomplete = structuredClone(fast);
  incomplete.fresh.pop();
  assert.throws(() => reconcileChecks(incomplete, reports.slice(0, -1)));
  assert.throws(() => reconcileChecks(fast, [...reports, reports[0]]));
  assert.throws(() => reconcileChecks(planChecks("fast", changed), reports));
  for (const fault of [{ conclusion: "skipped" }, { sha: "0".repeat(40) }, { artifacts: [] }]) {
    assert.throws(() => reconcileChecks(fast, [{ ...reports[0], ...fault }, ...reports.slice(1)]));
  }
});

test("C05 reuses verified unaffected rule evidence only in fast component scope", () => {
  const C01: ComponentPlan = {
    version: 1,
    scope: "component",
    story: "C01",
    instance: "examples",
    author: "contracts",
    checker: "tools",
    source: ["src/core/raceScores.ts"],
    imports: [],
    schemas: [],
    fixtures: [],
    assets: [],
    licenses: [],
    flags: {},
    prerequisites: {},
    test: "tests/unit/studio/contracts.test.ts",
    assertions: [
      "C01 all shared examples give the declared independent decision",
      "C01 replay and forged settings cannot become accepted edits",
      "C01 maker and generated receipts agree with separate production rules",
    ],
    outputs: [],
    limitations: "Isolated C01 only",
  };
  const sound = { ...C01, source: ["src/ui/settings/store.ts"], instance: "independent" };
  const components = { C01, sound };
  const resolved = impactGraph(components).plans.get("C01");
  assert(resolved);
  const ref = runReceipt(resolved);
  assert(ref.passed);
  const refs = new Map([["C01", ref]]);
  const fast = planChecks("fast", sound.source, components, refs);
  assert.deepEqual(
    fast.reused.map((item) => item.id),
    ["C01"],
  );
  assert.deepEqual(planChecks("milestone", sound.source, components, refs).reused, []);
  assert.deepEqual(planChecks("fast", C01.source, components, refs).reused, []);
  assert.deepEqual(planChecks("fast", ["unmapped.ts"], components, refs).reused, []);
  const consumer = { ...C01, instance: "dependent", prerequisites: { C01: ref.digest } };
  const scope = { ...components, consumer };
  const dependent = impactGraph(scope).plans.get("consumer");
  assert(dependent);
  refs.set("consumer", runReceipt(dependent));
  assert.deepEqual(
    planChecks("fast", sound.source, scope, refs).reused.map((item) => item.id),
    ["C01", "consumer"],
  );
  refs.set("C01", { ...ref, digest: "f".repeat(64) });
  assert.deepEqual(planChecks("fast", sound.source, scope, refs).reused, []);
  const stale = planChecks("fast", sound.source, components, refs);
  assert.deepEqual(stale.reused, []);
  assert(stale.fresh.some((gate) => gate.id === "component:C01"));
});
