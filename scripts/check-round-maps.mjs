import assert from "node:assert/strict";
import { bank, gap, generateTerrain, mapSeedCount } from "../src/games/edition/terrain.ts";

// Preserve module initialization order.

import { terrainReceipt } from "../src/games/edition/courseInspector.ts";

for (const [generation, receipts] of [
  [6, ["931442c4", "73036db5", "e8dabd6d", "05ee02eb"]],
  [7, ["17d1c5d6", "36863d8d", "c66c64df", "c7293425"]],
  [8, ["78b7b031", "e78da872", "2f0882e9", "436595a6"]],
  [9, ["c96e2a78", "585eba18", "7bf52fad", "55c3d23c"]],
  [10, ["318b75f1", "847eb819", "948efe01", "685b8e52"]],
]) {
  for (const [i, seed] of [0, 1, 294336, mapSeedCount - 1].entries()) {
    const t = generateTerrain(seed, bank, gap, undefined, true, generation);
    assert.equal(terrainReceipt(t).id, "v" + generation + "-" + seed + "-" + receipts[i]);
  }
}

// Hold the old maker index constant. A global translation, changing ID,
// or fresh WFC field must not hide a frozen component elsewhere.
function parts(t) {
  const logs = t.path.solids.filter((s) => s.kind === "log");
  const rocks = t.path.solids.filter((s) => s.kind === "rock");
  const { creek } = t.path;
  const tower = t.shelves.filter((p) => p.kind === "viaduct" || p.kind === "mill");
  return {
    spawn: t.start.x,
    approach: t.near - t.start.x,
    river: t.far - t.near,
    water: [t.water, t.riverbed],
    basin: [creek.left - t.far, creek.right - creek.left],
    timber: logs.map((s) => [s.width, bank - s.y]),
    bluff: rocks.map((s) => [s.width, bank - s.y]),
    shoals: t.shoals.map((s) => [s.width, s.bottom - s.y]),
    runout: t.mill - t.far,
    field: t.shelves.filter((p) => !tower.includes(p) && p.kind !== "balcony"),
    tower: tower.map((p) => [p.width, p.y]),
    alignment: t.upperOffset,
    machinery: [t.house.width, t.house.height, t.wheel.size],
    galleries: t.shelves
      .filter((p) => p.kind === "balcony")
      .map((p) => [p.width, p.x - p.bearings[0].x]),
    ledges: t.ledges.map((p) => [p.x - t.mill - t.upperOffset, p.width, p.y - t.base]),
    flag: [t.flag.x - t.ledges.at(-1).x, t.flag.y - t.base],
  };
}
const draws = Array.from({ length: 256 }, (_, i) => ((i * 3797) % 65536) * 6);
const fields = draws.map((seed) => parts(generateTerrain(seed, bank, gap, undefined, true, 10)));
for (const key of Object.keys(fields[0])) {
  const count = new Set(fields.map((group) => JSON.stringify(group[key]))).size;
  assert.ok(count >= 16, key + " had only " + count + " distinct values");
}
for (const [i, seed] of draws.entries())
  assert.deepEqual(parts(generateTerrain(seed, bank, gap, undefined, true, 10)), fields[i]);
console.log(
  "Legacy receipts preserved. All map components vary and reproduce on 256 same-seat draws.",
);

// A hash, fresh colors and sub-tile jitter all missed Photo 1. Ignore them.
// Compare the visible structural pattern and the order of real obstacles.
const openings = new Map();
const orders = new Set(),
  heights = new Set(),
  finishes = new Set();
for (let seed = 0; seed < 1024; seed++) {
  const t = generateTerrain(seed, bank, gap, undefined, true, 10);
  const opening = t.shelves
    .filter((p) => p.x < 980 && p.y > -445)
    .map((p) => [Math.floor(p.bearings[0].x / 375), p.kind].join("/"))
    .join(",");
  const roots = t.shelves.filter((p) => p.bearings[0].floor >= bank && p.x < 980);
  assert.ok(
    !roots
      .map((p) => p.kind)
      .join()
      .startsWith("crag,pine,crag"),
    "Retired Photo 1 opening on " + seed,
  );
  openings.set(opening, (openings.get(opening) ?? 0) + 1);
  orders.add(t.path.sections.map((s) => s.kind).join());
  heights.add(Math.round((bank - t.base) / 375));
  finishes.add(Math.floor(t.flag.x / 200));
}
assert.ok(
  openings.size >= 36 && Math.max(...openings.values()) <= 256,
  "Repeated opening structures",
);
assert.ok(orders.size >= 12 && heights.size >= 4 && finishes.size >= 3, "Repeated route or tower");
console.log(
  "Opening patterns",
  openings.size,
  "most common",
  Math.max(...openings.values()),
  "of 1024. Ground orders",
  orders.size,
  "tower heights",
  heights.size,
  "finish zones",
  finishes.size,
);
