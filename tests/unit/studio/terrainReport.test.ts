import assert from "node:assert/strict";
import { test } from "node:test";
import { terrainReport } from "../../../src/games/edition/courseInspector.ts";
import { bank, gap, generateTerrain } from "../../../src/games/edition/terrain.ts";

test("H17 current report uses only the five displayed geometry fields", () => {
  const terrain = generateTerrain(0, bank, gap);
  const land = terrain.landscape;
  assert.ok(land);
  const report = terrainReport({ ...terrain, ...{ draft: "secret", roomCode: "1234" } });
  assert.deepEqual(report.slice(2), [
    ["Lake width", `${terrain.far - terrain.near} units`],
    ["Elevation change", `${land.start.y - land.finish.y} units`],
    ["Obstacles", land.challenges.map((c) => c.kind).join(" → ")],
  ]);
  assert.deepEqual(report[0], ["Current map seed", "0"]);
  assert.match(report[1][1], /^v11-0-[0-9a-f]{8}$/);
  assert.equal(report.length, 5);
  assert.doesNotMatch(JSON.stringify(report), /secret|roomCode/);
});

test("H17 old links retain river labels and optional creek", () => {
  for (const extended of [false, true]) {
    const terrain = generateTerrain(0, bank, gap, undefined, extended, 10);
    const { path } = terrain;
    assert.equal(Boolean(path), extended);
    assert.deepEqual(terrainReport(terrain).slice(2), [
      ["First river", `${terrain.far - terrain.near} units`],
      ["Second creek", path ? `${path.creek.right - path.creek.left} units` : "None"],
      ["Upper pier offset", `${terrain.upperOffset} units`],
    ]);
  }
});
