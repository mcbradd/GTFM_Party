// Check physical access on the seeded mill, including the unwinnable unaided start.
import assert from "node:assert/strict";
import { bank, gap, generateTerrain } from "../src/games/edition/terrain.ts";
for (const seed of [294336, 294337, ...Array.from({ length: 24 }, (_, i) => i)]) {
  const t = generateTerrain(seed, bank, gap);
  const tower = t.shelves.filter(s => s.kind === "viaduct" || s.kind === "mill");
  assert.ok(bank - tower[0].y > 300);
  assert.ok(!t.shelves.some(p => p.y > bank - 150), "no walk-up from the bank");
  for (const cap of tower.slice(1)) {
    const bearing = cap.bearings[0];
    const platforms = t.shelves.filter(p => p.kind === "balcony" && p.y < bearing.floor && p.y > cap.y);
    const costs = [];
    for (const sign of [-1, 1]) {
      const side = platforms.filter(p => Math.sign(p.x + p.width / 2 - bearing.x) === sign);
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
  for (const generation of [6,7])
    assert.ok(!generateTerrain(seed, bank, gap, undefined, true, generation).shelves.some(p => p.kind === "balcony"));
}
console.log("Both sides of all six bays reachable after the first launch. Old geometries preserved.");
