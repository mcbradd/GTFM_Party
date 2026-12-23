import assert from "node:assert/strict";
import { test } from "node:test";
import {
  allocateIntentGrid,
  auditTimelyCoverage,
  verifyIntentGrid,
} from "../../../scripts/craft/seal/intentGrid.ts";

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

const grid = allocateIntentGrid();
const intentions = grid.filter((row) => row.kind === "intention");
const controls = grid.filter((row) => row.kind === "control");
const lands = [..."MOBTCFYS"];
const groups = ["pad", "touch", "keyboard-mouse", "keyboard"].flatMap((input) =>
  ["Make", "Run"].map((role) => ({ input, role })),
);
const names = ["ordinary", "unusual", "compound", "stacked", "improbable"];
const counts = (slots: typeof grid) =>
  names.map((name) => slots.filter((row) => row.stratum === name).length);

test("K56a separate tally covers both partitions of 100 and all 320 Q16 assignments", () => {
  // Matrix transposed to per-column counts. Rotate by moving the pairs themselves.
  const pairs = [
    [
      [4, 1, 3, 3, 2],
      [3, 2, 2, 2, 3],
    ],
    [
      [3, 2, 3, 3, 2],
      [3, 2, 2, 2, 3],
    ],
    [
      [3, 2, 2, 2, 3],
      [3, 2, 3, 3, 2],
    ],
    [
      [3, 2, 2, 2, 3],
      [3, 2, 3, 3, 2],
    ],
  ];
  assert.deepEqual(counts(intentions), [200, 120, 160, 160, 160]);
  for (const [index, land] of lands.entries()) {
    const local = intentions.filter((row) => row.land === land);
    assert.deepEqual(counts(local), [25, 15, 20, 20, 20]);
    assert.equal(new Set(local.map((row) => row.opening)).size, 100);
    const columns = pairs.flatMap((pair) => (index < 4 ? pair : pair.toReversed()));
    for (const [i, { input, role }] of groups.entries()) {
      assert.deepEqual(
        counts(local.filter((row) => row.input === input && row.role === role)),
        columns[i],
      );
      assert.equal(local.filter((row) => row.input === input).length, 25);
      assert.equal(local.filter((row) => row.role === role).length, 50);
    }
    pairs.push(...pairs.splice(0, 1));
  }
  for (const { input, role } of groups) {
    const group = intentions.filter((row) => row.input === input && row.role === role);
    assert.deepEqual(counts(group), [25, 15, 20, 20, 20]);
    for (let seat = 0; seat < 6; seat++) {
      const starts = group.filter((row) => row.seat === seat).map((row) => row.opening % 2);
      assert.deepEqual(new Set(starts), new Set([0, 1]));
    }
    for (const name of names) {
      const cells = group.filter((row) => row.stratum === name);
      assert.deepEqual(new Set(cells.map((row) => row.seat)), new Set([0, 1, 2, 3, 4, 5]));
      assert.deepEqual(new Set(cells.map((row) => row.complexity)), new Set([0, 1, 2]));
    }
  }
});

test("K56a separate neutral controls cover four refusal classes", () => {
  for (const name of ["invalid", "private", "unsupported", "conflicting"]) {
    const rows = controls.filter((row) => row.stratum === name);
    assert.equal(rows.length, 15);
    assert.deepEqual(new Set(rows.map((row) => row.seat)), new Set([0, 1, 2, 3, 4, 5]));
    assert.deepEqual(new Set(rows.map((row) => row.complexity)), new Set([0, 1, 2]));
    assert.equal(new Set(rows.map((row) => row.land)).size, 8);
    assert.equal(new Set(rows.map((row) => row.input + row.role)).size, 8);
  }
  for (const row of grid) {
    assert.match(row.id, /^[a-f0-9]{24}$/);
    assert.deepEqual(Object.keys(row).sort(), [
      "complexity",
      "id",
      "input",
      "kind",
      "land",
      "opening",
      "role",
      "seat",
      "stratum",
    ]);
    assert.ok(row.opening >= 0 && row.opening < 108);
  }
});

test("K56a rejects omissions, duplicates, substituted IDs, leaks and changes preserving marginal totals", () => {
  const [first, second, ...rest] = grid;
  for (const invalid of [
    grid.slice(1),
    grid.slice(0, -1),
    [first, first, ...rest],
    [{ ...first, id: second.id }, second, ...rest],
    [{ ...first, phrase: "CANARY" }, second, ...rest],
    [...intentions, ...controls.map((row) => ({ ...row, answer: "CANARY" }))],
    grid.map((row) => ({
      ...row,
      land: row.land === "O" ? "M" : row.land === "M" ? "O" : row.land,
    })),
  ])
    assert.throws(() => verifyIntentGrid(invalid), /^Error: Invalid K56a allocation$/);
});

// Synthetic flags only. Empty allocations do not establish a single measured attempt.
function flags(miss: (row: (typeof intentions)[number]) => boolean) {
  return intentions.map((row) => ({ id: row.id, timely: !miss(row) }));
}
test("K56a zero-timely subgroups remain visible even above every aggregate floor", () => {
  for (const onlyPadRun of [true, false]) {
    const observations = flags(
      (row) =>
        row.stratum === "stacked" && (!onlyPadRun || (row.input === "pad" && row.role === "Run")),
    );
    const report = auditTimelyCoverage(observations.toReversed());
    assert.equal(report.timely, onlyPadRun ? 780 : 640);
    assert.equal(report.cells.length, 40);
    assert.equal(report.belowFloor.length, 0);
    assert.deepEqual(
      report.needsDisposition,
      (onlyPadRun ? [groups[1]] : groups).map((group) => ({
        ...group,
        stratum: "stacked",
        total: 20,
        timely: 0,
      })),
    );
    assert.ok(report.blocked);
  }
});

test("K56a denies a missing group and a 69 despite seven perfect groups, retains exact 70", () => {
  for (const n of [0, 69, 70]) {
    let seen = 0;
    const report = auditTimelyCoverage(
      flags((row) => row.input === "touch" && row.role === "Make" && seen++ >= n),
    );
    assert.equal(report.timely, 700 + n);
    assert.equal(report.belowFloor.length, n < 70 ? 1 : 0);
    assert.equal(report.blocked, n < 70);
  }
});

test("K56a never counts an empty grid, duplicate, control or unmeasured slot as timing evidence", () => {
  const good = flags(() => false);
  for (const invalid of [
    [],
    grid,
    good.slice(1),
    [good[1], ...good.slice(1)],
    [{ id: controls[0].id, timely: true }, ...good.slice(1)],
    [{ id: good[0].id, timely: null }, ...good.slice(1)],
    [{ ...good[0], draft: "CANARY" }, ...good.slice(1)],
  ]) {
    assert.throws(() => auditTimelyCoverage(invalid), /^Error: Invalid timing flags$/);
  }
});
