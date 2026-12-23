import assert from "node:assert/strict";
import { test } from "node:test";
import { allocateIntentGrid, verifyIntentGrid } from "../../../scripts/craft/seal/intentGrid.ts";

test("K56a reserves the full empty Q16 allocation without collecting attempts", () => {
  const grid = allocateIntentGrid();
  assert.equal(grid.length, 860);
  assert.equal(new Set(grid.map(({ id }) => id)).size, 860);
  assert.deepEqual(grid, allocateIntentGrid());
  assert.deepEqual(verifyIntentGrid(JSON.parse(JSON.stringify(grid))), {
    intentions: 800,
    controls: 60,
    attempts: 0,
    sealed: false,
  });
});
