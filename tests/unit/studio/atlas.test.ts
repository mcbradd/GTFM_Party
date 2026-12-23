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
