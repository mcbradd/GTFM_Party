import assert from "node:assert/strict";
import { test } from "node:test";
import { routes } from "../../../src/chibinauts/product/routes.ts";
import { legacyRoomMap } from "../../../src/games/edition/terrain.ts";

// The historical link stores a room seed. Maker zero starts at profile seed × 6.
// Compare explicit outputs so later generator edits cannot silently remap links.
test("H22.26 The Long Estuary keeps its first profile and three supplies", () => {
  assert.deepEqual(routes[0], {
    name: "The Long Estuary",
    seed: 26,
    supplies: ["log", "floating drum", "plank"],
  });
  assert.equal(legacyRoomMap(routes[0].seed), 156);
});

test("H22.87 The Hanging Line keeps its first profile and three supplies", () => {
  assert.deepEqual(routes[1], {
    name: "The Hanging Line",
    seed: 87,
    supplies: ["wooden ladder", "grappling gun", "tiny crate"],
  });
  assert.equal(legacyRoomMap(routes[1].seed), 522);
});

test("H22.168 The Night Exchange completes the original Atlas in vote order", () => {
  assert.deepEqual(routes[2], {
    name: "The Night Exchange",
    seed: 168,
    supplies: ["lamp", "spring", "iron ladder"],
  });
  assert.equal(legacyRoomMap(routes[2].seed), 1008);
  assert.equal(routes.length, 3);
});
