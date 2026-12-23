import assert from "node:assert/strict";
import test from "node:test";
import { acceptsNext, type Invitation } from "../../../src/games/edition/admission.ts";
import { planNextMap } from "../../../src/games/edition/mapSeed.ts";

const locked: Invitation = {
  build: "abc",
  mode: "Race",
  watching: false,
  seats: 6,
  shareItems: false,
  seed: 0,
  policy: "Locked",
};

test("H18 a network lock keeps seed zero even when the host's next draft changes", () => {
  const next = planNextMap({ locked: true, seed: 0 });
  assert.equal(next.preview(), 0);
  assert.equal(next.take(), 0);
  assert(acceptsNext(locked, 0, 0, 0));
  assert(!acceptsNext(locked, 0, 1, 0));
  assert(!acceptsNext({ ...locked, seed: null }, 13, 0, 0));
  assert(acceptsNext({ ...locked, seed: null }, 13, 13, 0));
});
test("H18 an unlocked invitation admits only valid next maps from the current host and turn", () => {
  const draw = { ...locked, seed: null, policy: "Draw" as const };
  for (const invalid of [393216, -1, 0.5, NaN, {}, null, "0"])
    assert(!acceptsNext(draw, 13, invalid, 0));
  assert(acceptsNext(draw, 13, 0, 0));
  assert(acceptsNext(draw, 13, 393215, 0));
  assert(!acceptsNext(draw, 13, 0, 1));
  const next = planNextMap({ locked: false, seed: 13 });
  const chosen = next.preview();
  assert.equal(next.preview(), chosen);
  assert.equal(next.take(), chosen);
});
