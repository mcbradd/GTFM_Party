import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  inspectQ01Observation,
  type Q01Refusal,
} from "../../../../scripts/edition/cases/Q01.red/oracle.ts";

const fixture = JSON.parse(readFileSync(new URL("observations.json", import.meta.url), "utf8")) as {
  valid: Record<string, unknown>;
  mutations: { id: string; field: string; value: unknown }[];
};
const revision = "fixture-revision-a";

const expectedRefusals: Record<string, Q01Refusal> = {
  "omitted-nested": "missing-case",
  "duplicate-case": "duplicate-case",
  "zero-cases": "zero-cases",
  "wrong-shard": "wrong-shard",
  "mixed-revision": "wrong-artifact-revision",
  "wrong-node": "wrong-node",
  "wrong-solver": "wrong-solver",
  "wrong-exporter": "wrong-exporter",
  "different-native-export": "different-native-export",
  "dom-in-worker": "dom-in-worker",
  "exporter-in-worker": "exporter-in-worker",
  "missing-notice": "missing-notice",
};

test("Q01 oracle accepts the frozen positive observation and a different execution order", () => {
  assert.deepEqual(inspectQ01Observation(fixture.valid, revision), []);
  const reordered = { ...fixture.valid, caseIds: ["q01-nested-sentinel", "q01-root-sentinel"] };
  assert.deepEqual(inspectQ01Observation(reordered, revision), []);
});

test("Q01 oracle accounts for every frozen adverse input exactly once", () => {
  assert.deepEqual(
    fixture.mutations.map(({ id }) => id).sort(),
    Object.keys(expectedRefusals).sort(),
  );
});

for (const { id, field, value } of fixture.mutations) {
  test(`Q01 oracle refuses ${id} for the expected reason`, () => {
    const changed = { ...fixture.valid, [field]: value };
    assert.deepEqual(inspectQ01Observation(changed, revision), [expectedRefusals[id]]);
  });
}

test("Q01 oracle refuses unknown cases even when the expected cases both ran", () => {
  const changed = {
    ...fixture.valid,
    caseIds: ["q01-root-sentinel", "q01-nested-sentinel", "unplanned-sentinel"],
  };
  assert.deepEqual(inspectQ01Observation(changed, revision), ["unexpected-case"]);
});

test("Q01 oracle refuses matching stale revisions against the expected revision", () => {
  const changed = {
    ...fixture.valid,
    testRevision: "fixture-revision-b",
    artifactRevision: "fixture-revision-b",
  };
  assert.deepEqual(inspectQ01Observation(changed, revision), [
    "wrong-test-revision",
    "wrong-artifact-revision",
  ]);
});

test("Q01 oracle requires a declared worker boundary and explicit export proof", () => {
  const changed = { ...fixture.valid };
  delete changed.workerHasDom;
  delete changed.decodedExportMatches;
  assert.deepEqual(inspectQ01Observation(changed, revision), [
    "different-native-export",
    "dom-in-worker",
  ]);
});

test("Q01 oracle refuses a malformed observation", () => {
  assert.deepEqual(inspectQ01Observation(null, revision), ["invalid-observation"]);
  const changed = { ...fixture.valid, caseIds: "q01-root-sentinel" };
  assert.deepEqual(inspectQ01Observation(changed, revision), ["invalid-case-ids"]);
});
