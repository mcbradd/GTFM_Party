import assert from "node:assert/strict";
import { bank, gap, generateTerrain, mapSeedCount } from "../src/games/edition/terrain.ts";
import { terrainReceipt } from "../src/games/edition/courseInspector.ts";

for (const [generation, receipts] of [
  [6, ["931442c4", "73036db5", "e8dabd6d", "05ee02eb"]],
  [7, ["17d1c5d6", "36863d8d", "c66c64df", "c7293425"]],
  [8, ["78b7b031", "e78da872", "2f0882e9", "436595a6"]],
]) {
  for (const [i, seed] of [0, 1, 294336, mapSeedCount - 1].entries()) {
    const t = generateTerrain(seed, bank, gap, undefined, true, generation);
    assert.equal(terrainReceipt(t).id, 'v' + generation + '-' + seed + '-' + receipts[i]);
  }
}

// Hold the old maker index constant. A global translation, changing ID,
// or fresh WFC field must not hide a frozen component elsewhere.
function parts(t) {
  const [log, rock, top] = t.path.solids;
  const { creek } = t.path;
  const tower = t.shelves.filter(p => p.kind === "viaduct" || p.kind === "mill");
  return {
    spawn: t.start.x,
    approach: t.near - t.start.x,
    river: t.far - t.near,
    water: [t.water, t.riverbed],
    basin: [creek.left - t.far, creek.right - creek.left],
    timber: [log.width, bank - log.y],
    bluff: [rock.width, rock.y, top.width, top.y, top.x - rock.x],
    runout: t.mill - t.far,
    field: t.shelves.filter(p => !tower.includes(p) && p.kind !== "balcony"),
    tower: tower.map(p => [p.width, p.y]),
    alignment: t.upperOffset,
    machinery: [t.house.width, t.house.height, t.wheel.size],
    galleries: t.shelves.filter(p => p.kind === "balcony").map(p => [p.width, p.x - p.bearings[0].x]),
    ledges: t.ledges.map(p => [p.x - t.mill - t.upperOffset, p.width, p.y - t.base]),
    flag: [t.flag.x - t.ledges.at(-1).x, t.flag.y - t.base],
  };
}
const draws = Array.from({ length: 256 }, (_, i) => (i * 3797 % 65536) * 6);
const fields = draws.map(seed => parts(generateTerrain(seed, bank, gap)));
for (const key of Object.keys(fields[0])) {
  const count = new Set(fields.map(group => JSON.stringify(group[key]))).size;
  assert.ok(count >= 16, key + " had only " + count + " distinct values");
}
for (const [i, seed] of draws.entries()) assert.deepEqual(parts(generateTerrain(seed, bank, gap)), fields[i]);
console.log("Legacy receipts preserved. All map components vary and reproduce on 256 same-seat draws.");
