import assert from "node:assert/strict";
import test from "node:test";
import { strategyPlan, verifyStrategyPlan } from "../../../scripts/studio/strategyPlan.ts";

test("G28a historical samples keep clean waits and removals outside policy counts", () => {
  for (const sample of ["G3", "Q07"] as const) {
    const rows = strategyPlan(sample);
    const report = verifyStrategyPlan(sample, rows);
    assert.equal(report.played, 0);
    assert.equal(report.policies, sample === "G3" ? 192 : 768);
    assert.equal(report.removals, sample === "G3" ? 48 : 192);
    assert.equal(report.waits, report.removals);
    assert.equal(rows.length, report.policies + report.waits + report.removals);
  }
});
