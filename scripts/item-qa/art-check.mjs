// Compare full, label-suppressed captures. A duplicate with even an unselected
// modifier can hide a meaningful game state. Identity labels never count here.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import targets from "./art-targets.json" with { type: "json" };

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const current = read("report/item-qa/report.json");
const baseline = process.argv[2] ? read(process.argv[2]) : null;
const selected = new Set([...targets.frequent, ...targets.weak]);
const index = (rows) => new Map(rows.map((row) => [row.input, row]));
const before = index(baseline?.rows ?? []),
  after = index(current.rows);
if (baseline) {
  assert.equal(baseline.meta.revision, targets.revision);
  for (const group of [targets.frequent, targets.weak])
    assert.equal(new Set(group).size, Math.ceil(baseline.rows.length / 10));
}
const collisions = Object.groupBy(current.rows, (row) => row.views.idle.key);
const findings = [];
let improved = 0;
for (const input of selected) {
  const r = after.get(input),
    prior = before.get(input);
  if (!r?.views.idle.area || !r.views.later.area) {
    findings.push([input, "missing"]);
    continue;
  }
  const { idle, later } = r.views;
  if (collisions[idle.key].length > 1)
    findings.push([input, "shared", collisions[idle.key].map((x) => x.input)]);
  if (idle.key === later.key) findings.push([input, "static"]);
  if (baseline) {
    assert(prior);
    if (prior.views.idle.key === idle.key) findings.push([input, "unchanged"]);
    if (prior.views.idle.edge < idle.edge) findings.push([input, "check crop"]);
    if (prior.recognition.idle.rank > r.recognition.idle.rank) improved++;
  }
}
console.log({
  revision: current.meta.revision,
  items: current.rows.length,
  targets: selected.size,
  improved: baseline ? improved : undefined,
  findings,
});
assert.equal(findings.length, 0);
