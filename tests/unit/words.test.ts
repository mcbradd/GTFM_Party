import assert from "node:assert/strict";
import { test } from "node:test";
import { adjectives, effect, nouns, parse } from "../../src/games/gtfm_party/words.ts";

test("parses the complete noun catalogue and each adjective override", () => {
  const base = {
    rock: "solid",
    tree: "solid",
    crate: "solid",
    fire: "reset",
    spike: "reset",
    water: "slow",
    mud: "slow",
    ice: "slide",
    spring: "jump",
    star: "jump",
  };
  const overrides = { frozen: "slide", fiery: "reset", sticky: "slow", bouncy: "jump" };
  assert.deepEqual(nouns, Object.keys(base));
  assert.deepEqual(adjectives, Object.keys(overrides));
  for (const [noun, expected] of Object.entries(base)) {
    assert.equal(parse(noun), expected);
    for (const [adjective, override] of Object.entries(overrides)) {
      assert.equal(parse(`${adjective} ${noun}`), override);
    }
  }
});

test("rejects noncanonical and unsupported phrases", () => {
  for (const word of [
    "",
    "Rock",
    "rock ",
    " rock",
    "rock\n",
    "frozen  rock",
    "frozen\trock",
    "fiery frozen rock",
    "lava",
    "constructor",
    "rock<script>",
  ]) {
    assert.equal(parse(word), null, JSON.stringify(word));
  }
});

test("water clears adjacent fire independent of stamp order and undo restores it", () => {
  const fire = { cell: 13, word: "fire" };
  const water = { cell: 14, word: "water" };
  const stamps = [fire, water];
  assert.equal(effect(stamps, 13), "clear");
  assert.equal(effect([...stamps].reverse(), 13), "clear");
  assert.equal(effect(stamps, 14), "slow");
  stamps.pop();
  assert.equal(effect(stamps, 13), "reset");
  assert.equal(effect(stamps, 14), "clear");
  assert.equal(effect([fire, { ...water, cell: 0 }], 13), "clear");
  assert.equal(effect([fire, { ...water, cell: 12 }], 13), "reset");
  assert.equal(effect([fire, { ...water, cell: 1 }], 13), "reset");
  assert.equal(effect([fire, { ...water, word: "frozen water" }], 13), "reset");
  assert.equal(effect([{ ...fire, word: "bouncy fire" }, water], 13), "jump");
  assert.equal(effect([{ ...fire, word: "spike" }, water], 13), "reset");
});
