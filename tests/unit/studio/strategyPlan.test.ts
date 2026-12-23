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

function bySetup(rows: ReturnType<typeof strategyPlan>) {
  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const group = groups.get(row.setup);
    if (group) group.push(row);
    else groups.set(row.setup, [row]);
  }
  return groups;
}

const openings = ["M1-A", "F5-A", "O1-A", "B1-A", "T1-A", "C1-A", "Y1-A", "S1-A"];
const seats = [0, 1, 2, 3, 4, 5];

test("G28a historical addresses, assignments and paired draws survive a fresh repeat", () => {
  const ids = new Set<string>();
  const pilotSeeds = new Set<number>();
  for (const sample of ["G3", "Q07"] as const) {
    const rows = strategyPlan(sample);
    const report = verifyStrategyPlan(sample, JSON.parse(JSON.stringify(rows.toReversed())));
    assert.equal(report.unit, "window");
    const plates = sample === "G3" ? openings.slice(0, 2) : openings;
    assert.deepEqual(new Set(rows.map((r) => r.state.opening)), new Set(plates));
    const setups = bySetup(rows);
    assert.equal(setups.size, plates.length * 12);
    for (const group of setups.values()) {
      const { state } = group[0];
      assert.equal(state.maker, 5);
      assert.deepEqual(state.makerOrder, [5]);
      if (sample === "G3") pilotSeeds.add(state.seed);
      else assert(!pilotSeeds.has(state.seed));
      for (const row of group) {
        assert(!ids.has(row.id));
        ids.add(row.id);
        assert.deepEqual(row.state, state);
      }
      for (const rival of ["restore", "first-ride"]) {
        const pair = group.filter((r) => r.rival === rival);
        assert.equal(new Set(pair.map((r) => r.pair)).size, 1);
        assert.deepEqual(
          pair.map((r) => [r.make, r.run, r.history, r.preparationTicks, r.remove]),
          [
            ["go", "road", "none", 0, null],
            ["edit", "road", "edited", 2160, null],
            ["edit", "adaptive", "edited", 2160, null],
            ["go", "adaptive", "none", 0, null],
            ["remove-edit", "adaptive", "edited", 2160, "edit"],
            ["wait", "adaptive", "clean", 2160, null],
          ],
        );
      }
    }
    for (const plate of plates) {
      assert.deepEqual(report.byLand[plate[0]], {
        "go/road": 24,
        "edit/road": 24,
        "go/adaptive": 24,
        "edit/adaptive": 24,
        "remove-edit/adaptive": 24,
        "wait/adaptive": 24,
      });
      const cells = rows.filter((r) => r.state.opening === plate);
      assert.equal(new Set(cells.map((r) => r.state.seed)).size, 6);
      for (const kit of ["Gear", "Leaf", "Sail"]) {
        for (const variant of [0, 1]) {
          const draw = cells.filter(
            ({ state }) => state.supply === kit && state.variant === variant,
          );
          assert.equal(new Set(draw.map((r) => r.state.seed)).size, 1);
          assert.deepEqual(new Set(draw.map((r) => r.state.stagedMargin)), new Set([-1, 1]));
        }
      }
    }
  }
});

test("G28a Quick covers six distinct requested plates, both standings, all makers and offsets", () => {
  const perArm = 6 * 2 * 2 * 6 * 6;
  const arms = ["go", "wait", "stock", "terrain", "remove-stock", "remove-terrain"].flatMap(
    (make) => ["direct", "adaptive", "favorite"].map((run) => `${make}/${run}`),
  );
  for (const sample of ["Quick-pilot", "Quick-full"] as const) {
    const lands = sample === "Quick-pilot" ? "MF" : "MFOBTCYS";
    const rows = strategyPlan(sample);
    const report = verifyStrategyPlan(sample, rows);
    assert.equal(report.unit, "rotation");
    assert.equal(report.played, 0);
    assert.equal(report.policies, lands.length * perArm * 9);
    assert.equal(report.waits, lands.length * perArm * 3);
    assert.equal(report.removals, lands.length * perArm * 6);
    assert.deepEqual(
      new Set(rows.map((r) => r.state.opening)),
      new Set([...lands].flatMap((land) => seats.map((i) => `${land}${i + 1}-A`))),
    );
    for (const land of lands) {
      assert.deepEqual(report.byLand[land], Object.fromEntries(arms.map((a) => [a, perArm])));
    }
    const coordinates = new Set<string>();
    const opponents = seats.map(() => new Set<number>());
    for (const group of bySetup(rows).values()) {
      const { state } = group[0];
      const { opening, stagedMargin, offset, maker } = state;
      coordinates.add([opening, stagedMargin, offset, maker].join("/"));
      assert.deepEqual(state.makerOrder, seats);
      const opponent = state.rivals[0].seat;
      opponents[maker].add(opponent);
      assert.equal(state.stagedPoints[maker] - state.stagedPoints[opponent], stagedMargin);
      assert.deepEqual(state.resources, { makeEdits: 6, runPrintsPerSeat: 3, lastRunTick: 2399 });
      assert.deepEqual(
        state.actorsBySeat,
        seats.map((i) => (i + offset) % 6),
      );
      assert.deepEqual(new Set([maker, ...state.rivals.map((r) => r.seat)]), new Set(seats));
      for (const rival of state.rivals) {
        assert(rival.alternatives.includes("deny") && rival.alternatives.includes("recover"));
      }
      assert.equal(state.favorite, "spring");
      assert.equal(state.stock, "spring");
      for (const rival of ["restore", "first-ride"]) {
        const pair = group.filter((r) => r.rival === rival);
        assert.deepEqual(
          pair.map((r) => `${r.make}/${r.run}`),
          arms,
        );
        for (const row of pair) {
          assert.deepEqual(row.state, state);
          assert.equal(row.preparationTicks, row.make === "go" ? 0 : 2160);
          assert.equal(row.remove, row.make.split("-")[1] ?? null);
        }
      }
    }
    for (const maker of seats) {
      assert.deepEqual(opponents[maker], new Set(seats.filter((s) => s !== maker)));
    }
    assert.equal(coordinates.size, (lands.length * perArm) / 2);
  }
});

test("G28a refuses holes, duplicate IDs, changed resources, contaminated waits and substituted samples", () => {
  const rows = strategyPlan("G3");
  const verify = (cases: typeof rows) => verifyStrategyPlan("G3", cases);
  assert.throws(() => verify(rows.slice(1)), /Missing/);
  assert.throws(() => verify([rows[1], ...rows.slice(1)]), /Duplicate/);
  assert.throws(() => verify([...rows, strategyPlan("Q07")[0]]), /Unexpected/);
  const wait = rows.find((r) => r.make === "wait");
  assert(wait);
  const { state } = wait;
  for (const change of [
    { state: { ...state, seed: state.seed + 1 } },
    { state: { ...state, resources: { ...state.resources, runPrintsPerSeat: 4 } } },
    { state: { ...state, rivals: state.rivals.slice(1) } },
    { history: "edited" },
    { preparationTicks: 2159 },
    { played: 1 },
  ]) {
    const altered = rows.map((r) => (r === wait ? { ...r, ...change } : r));
    assert.throws(() => verify(altered), /Changed/);
  }
});

test("G28a coherent changes across all paired arms still invalidate a Quick draw", () => {
  const rows = strategyPlan("Quick-pilot");
  const first = rows[0];
  assert.equal(first.id, "Quick-pilot/M1-A/quick/0/1/0/0/restore/go/direct");
  const redraw = rows.map((row) =>
    row.setup === first.setup ? { ...row, state: { ...row.state, seed: row.state.seed + 1 } } : row,
  );
  assert.throws(() => verifyStrategyPlan("Quick-pilot", redraw), /Changed/);
  const noRecovery = rows.map((row) => ({
    ...row,
    state: {
      ...row.state,
      rivals: row.state.rivals.map((r) => ({ ...r, alternatives: ["road"] })),
    },
  }));
  assert.throws(() => verifyStrategyPlan("Quick-pilot", noRecovery), /Changed/);
});
