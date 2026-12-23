// Check physical access on the seeded mill, including the unwinnable unaided start.
import assert from "node:assert/strict";
import {
  bank,
  checkCreationGap,
  gap,
  generateTerrain,
  mapSeedCount,
} from "../src/games/edition/terrain.ts";

// On 53 the top rock provides a second launch surface. The former
// 150-unit bank check accepts a shelf an ordinary jump from that rock.
const close = generateTerrain(53, bank, gap, undefined, true, 9);
const step = { y: Math.min(...close.path.solids.map((p) => p.y)) - 70 };
assert.ok(step.y < bank - 150);
for (const lowShelf of [true, false]) {
  assert.throws(
    () =>
      checkCreationGap(
        bank,
        close.path.solids,
        lowShelf ? [...close.shelves, step] : close.shelves,
        lowShelf ? close.ledges : [...close.ledges, step],
      ),
    /beyond running and jumping/,
  );
}
function checkTower(t, seed) {
  const tower = t.shelves.filter((s) => s.kind === "viaduct" || s.kind === "mill");
  assert.ok(bank - tower[0].y > 300);
  assert.ok(!t.shelves.some((p) => p.y > bank - 150), "no walk-up from the bank");
  for (const cap of tower.slice(1)) {
    const bearing = cap.bearings[0];
    const platforms = t.shelves.filter(
      (p) => p.kind === "balcony" && p.y < bearing.floor && p.y > cap.y,
    );
    const costs = [];
    for (const sign of [-1, 1]) {
      const side = platforms.filter((p) => Math.sign(p.x + p.width / 2 - bearing.x) === sign);
      let y = bearing.floor;
      for (const p of side) {
        const pier = bearing.x + 120 * sign;
        const joint = p.bearings[0];
        assert.ok(p.x <= joint.x - joint.half && joint.x + joint.half <= p.x + p.width);
        assert.ok(Math.abs(pier - joint.x) + joint.half <= 27, "every joint bears on the pier");
        assert.ok(y - p.y >= 48 && y - p.y <= 75, "reachable in a real jump");
        y = p.y;
      }
      assert.ok(y - cap.y <= 75, "no repeated launch needed on seed " + seed);
      costs.push(side.length);
    }
    assert.notEqual(...costs, "distinct jump costs per side");
  }
}
for (const seed of [
  53,
  294336,
  294337,
  mapSeedCount - 1,
  ...Array.from({ length: 24 }, (_, i) => i),
]) {
  checkTower(generateTerrain(seed, bank, gap, undefined, true, 10), seed);
  for (const generation of [6, 7])
    assert.ok(
      !generateTerrain(seed, bank, gap, undefined, true, generation).shelves.some(
        (p) => p.kind === "balcony",
      ),
    );
}
console.log(
  "Both sides of every generated bay reachable after the first launch. Old geometries preserved.",
);

// For a movement or geometry change, exercise the admission check on
// every supported seed and report the smallest margin.
if (process.argv.includes("--all-seeds")) {
  let leastSeparation = Infinity;
  let example;
  for (let seed = 0; seed < mapSeedCount; seed++) {
    const t = generateTerrain(seed, bank, gap, undefined, true, 10);
    checkTower(t, seed);
    const separation =
      Math.min(bank, ...t.path.solids.map((p) => p.y)) -
      Math.max(...t.shelves.map((p) => p.y), ...t.ledges.map((p) => p.y));
    if (separation < leastSeparation) {
      leastSeparation = separation;
      example = seed;
    }
  }
  console.log({ mapSeedCount, leastSeparation, example });
}
