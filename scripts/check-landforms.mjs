// The release gate checks the actual terrain returned for a new race.
// Motion and CPU tests exercise the same shapes with six Rapier bodies.
import assert from "node:assert/strict";
import { groundY } from "../src/games/edition/landform.ts";
import {
  bank,
  gap,
  generateTerrain,
  gravity,
  jumpSpeed,
  mapSeedCount,
} from "../src/games/edition/terrain.ts";

assert.equal(mapSeedCount, 393216);
const orders = new Map(),
  profiles = new Map(),
  openings = new Map();
const edgePairs = new Set(),
  lakes = new Set(),
  starts = new Set(),
  goals = new Set();
let rises = 0,
  drops = 0,
  downhill = 0,
  clearSky = Infinity,
  mostCommon = 0;

function count(map, key) {
  const n = (map.get(key) ?? 0) + 1;
  map.set(key, n);
  return n;
}

// Compare just the playable interior. Sample 16 evenly spaced cross sections,
// subtract the highest elevation and scale to five height bands. Thus moving
// both ends, changing the palette or scaling relief alone cannot add variety.
function silhouette(land) {
  const left = land.start.x + land.start.width;
  const width = land.finish.x - left;
  const heights = [];
  for (let i = 0; i < 16; i++) heights.push(groundY(land, left + (width * (i + 0.5)) / 16));
  const high = Math.min(...heights),
    span = Math.max(...heights) - high;
  assert(span > 0);
  let profile = 0;
  for (const y of heights) profile = profile * 5 + Math.round((4 * (y - high)) / span);
  return profile;
}

for (let seed = 0; seed < mapSeedCount; seed++) {
  function check(ok, why) {
    if (!ok) throw Error(`Seed ${seed}: ${why}`);
  }
  const t = generateTerrain(seed, bank, gap);
  check(
    t.generation === 12 &&
      t.landscape?.seed === seed &&
      !t.path &&
      !t.ledges.length &&
      !t.shelves.length &&
      !t.shoals.length,
    "new race loaded legacy geometry",
  );
  const l = t.landscape;
  const { start, finish, ground, features, lake, challenges } = l;
  const entry = start.x + start.width;
  check(
    start.x === l.left &&
      finish.x + finish.width === l.right &&
      entry < finish.x &&
      start.width >= 440 &&
      finish.width >= 440,
    "edge platforms",
  );
  check(
    ground[0].x === l.left &&
      ground[0].y === start.y &&
      ground[1].x === entry &&
      ground[1].y === start.y &&
      ground.at(-2).x === finish.x &&
      ground.at(-2).y === finish.y &&
      ground.at(-1).x === l.right &&
      ground.at(-1).y === finish.y,
    "platform contact",
  );
  check(
    t.bank === start.y &&
      t.start.y === start.y - 26 &&
      t.flag.y === finish.y - 50 &&
      t.flag.x > finish.x + 14 &&
      t.flag.x < l.right - 14,
    "markers",
  );
  for (let seat = 0; seat < 6; seat++) {
    const x = t.start.x + (seat - 2.5) * 52;
    check(x - 14 >= l.left && x + 14 <= entry && groundY(l, x, 28) === start.y, "grid support");
  }
  for (const [i, p] of ground.entries()) {
    const prev = ground[i - 1];
    check(
      Number.isFinite(p.x) &&
        p.y > l.top &&
        p.y < l.bottom &&
        (!prev || prev.x < p.x || (prev.x === p.x && prev.y !== p.y)),
      "profile continuity",
    );
    if (prev && p.x === prev.x && p.y < prev.y && p.x !== lake.right) {
      check(
        challenges.some((c) => c.kind === "cliff" && p.x > c.left && p.x < c.right),
        "additional powered wall",
      );
    }
    clearSky = Math.min(clearSky, p.y - l.top);
  }
  check(
    challenges.length === 3 && new Set(challenges.map((c) => c.kind)).size === 3,
    "three challenges",
  );
  let prior = entry;
  for (const c of challenges) {
    check(c.left >= prior && c.left < c.right && c.right <= finish.x, "ordered challenges");
    prior = c.right;
    if (c.kind === "lake") {
      check(
        c.left <= lake.left &&
          c.right === lake.right &&
          t.near === lake.left &&
          t.far === lake.right &&
          lake.right - lake.left >= 290 &&
          t.water === lake.water &&
          t.riverbed === lake.floor &&
          c.y < lake.water &&
          lake.floor - lake.water > 3 * 48,
        "swimmable lake",
      );
      const i = ground.findIndex((p) => p.x === lake.left && p.y === lake.floor);
      check(
        i > 0 &&
          ground[i - 1].x === lake.left &&
          ground[i - 1].y === c.y &&
          ground[i + 1].x === lake.right &&
          ground[i + 1].y === lake.floor &&
          ground[i + 2].x === lake.right &&
          ground[i + 2].y === c.y,
        "submerged floor and banks",
      );
    } else if (c.kind === "hill") {
      const i = ground.findIndex((p) => p.x === c.left && p.y === c.y);
      const run = c.right - c.left;
      check(i >= 0 && ground[i + 1].x === c.right && run >= 680, "continuous hillside");
      const drop = ground[i + 1].y - c.y;
      check(Math.abs(drop) > 0.23 * run && Math.abs(drop) < 0.49 * run, "physical slope");
      if (drop > 0) downhill++;
    } else {
      check(
        c.kind === "cliff" &&
          ground.some(
            (p, i) =>
              p.x > c.left &&
              p.x < c.right &&
              ground[i - 1].x === p.x &&
              ground[i - 1].y === c.y &&
              c.y - p.y > (3 * jumpSpeed ** 2) / (2 * gravity),
          ),
        "vertical ascent",
      );
    }
  }
  let cluster = false;
  for (const [i, f] of features.entries()) {
    check(
      f.id === i &&
        f.width > 0 &&
        f.height > 0 &&
        f.x - f.width / 2 >= entry &&
        f.x + f.width / 2 <= finish.x &&
        groundY(l, f.x, f.width) === f.y &&
        groundY(l, f.x - f.width / 2) === f.y &&
        groundY(l, f.x + f.width / 2) === f.y,
      "unsupported climb",
    );
    clearSky = Math.min(clearSky, f.y - f.height - l.top);
    if (f.kind === "building") {
      // Trees flank a passable building. Both gaps must support ember spread.
      cluster ||= [-1, 1].every((side) =>
        features.some((tree) => {
          const distance = (tree.x - f.x) * side - (tree.width + f.width) / 2;
          return tree.kind === "tree" && tree.y === f.y && distance > 0 && distance <= 110;
        }),
      );
    }
  }
  check(cluster, "no connected tree/building cluster");
  check(clearSky >= 300, "blocked sky");
  const key = silhouette(l);
  mostCommon = Math.max(mostCommon, count(profiles, key));
  count(openings, Math.floor(key / 5 ** 11));
  count(orders, challenges.map((c) => c.kind).join("/"));
  starts.add(start.y);
  goals.add(finish.y);
  edgePairs.add([Math.floor(start.y / 300), Math.floor(finish.y / 300)].join("/"));
  lakes.add(Math.floor((lake.left - l.left) / 250));
  if (start.y - finish.y > 1000) rises++;
  if (finish.y - start.y > 1000) drops++;
  if (seed % 1024 === 0) assert.deepEqual(generateTerrain(seed, bank, gap).landscape, l);
}

console.log({
  mapSeedCount,
  orders: Object.fromEntries(orders),
  silhouettes: profiles.size,
  mostCommon,
  openings: openings.size,
  startElevations: starts.size,
  finishElevations: goals.size,
  edgePairs: edgePairs.size,
  lakeZones: lakes.size,
  downhill,
  rises,
  drops,
  clearSky,
});
assert.equal(orders.size, 6);
for (const n of orders.values()) assert(n >= mapSeedCount / 10);
assert(profiles.size >= mapSeedCount / 2 && mostCommon < mapSeedCount / 1000, "repeated profiles");
assert(openings.size > 300, "repeated opening");
assert(starts.size > 2000 && goals.size > 2000 && edgePairs.size >= 60, "repeated edges");
assert(rises > mapSeedCount / 10 && drops > mapSeedCount / 10, "insufficient relief variation");
assert(
  lakes.size >= 10 && downhill > mapSeedCount / 3 && downhill < (mapSeedCount * 2) / 3,
  "repeated hill or lake",
);
