import assert from "node:assert/strict";
import test from "node:test";
import { recap } from "../../../src/ui/recap.ts";

const opening =
  "https://example.org/game/?online&action=join&code=SECRET#race=11.[6,null,[],false,0]";
const finish = [120, 120, 180, 193, 240, null];

test("a provisional row and uncommitted finish cannot enter the interruption record", () => {
  for (const [rounds, accepted] of [
    [[], 0],
    [[finish], 0],
    [[finish], 1],
    [[finish, finish], 1],
  ] as const) {
    const proof = recap(opening, rounds, accepted);
    assert.equal(proof.lines.length, accepted);
    assert.equal(proof.link, "?studio#race=11.[6,null,[],false,0]");
    assert(!JSON.stringify(proof).includes("SECRET"));
    if (accepted)
      assert.equal(
        proof.lines[0],
        "P1 1.000s · P2 1.000s · P3 1.500s · P4 1.608s · P5 2.000s · P6 missed",
      );
  }
});

test("an invalid link or inconsistent count cannot produce a new result", () => {
  for (const url of [
    "",
    "not-a-url",
    "https://example.org/?code=SECRET",
    "https://example.org/#race=11.invalid",
  ]) {
    assert.equal(recap(url, [], 0).link, undefined);
  }
  for (const invalid of [[1], [1, 2, 3, 4, 5, NaN], [1, 2, 3, 4, 5, 0], [-1, ...finish.slice(1)]])
    assert.deepEqual(recap(opening, [invalid], 1).lines, []);
  for (const count of [2, -1, 0.5]) assert.deepEqual(recap(opening, [finish], count).lines, []);
});
