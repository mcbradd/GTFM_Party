import assert from "node:assert/strict";
import test from "node:test";
import { makeTurn, type Stamp } from "../../../src/games/edition/maker/edit.ts";

const cork = { phrase: "cork", x: 12 * 1024, y: 4096, turn: 0 };
const print = (s: Stamp) => (s.phrase === "cork" ? { mass: 2 } : "Try cork");
const at = (tick: number) => 97 + (tick * 1000) / 60;

test("G18a only the maker commits, with no transmission of five private drafts", () => {
  for (let maker = 0; maker < 6; maker++) {
    const turn = makeTurn(maker, at(0), print);
    for (let i = 0; i < 6; i++) {
      if (i === maker) continue;
      assert.equal(turn.request(i, 0, at(0), cork), "maker");
      assert.equal(turn.request(i, 0, at(0), "go"), "maker");
    }
    const stamp = { ...cork };
    assert.equal(turn.request(maker, 0, at(0), stamp), "pending");
    stamp.x = 0;
    assert.equal(turn.request(maker, 1, at(1), "go"), "busy");
    assert.equal(turn.advance(at(13) - 0.001), undefined);
    assert.equal(turn.read().edits.length, 0);
    assert.equal(turn.advance(at(13)), "accepted");
    const page = turn.read();
    assert.deepEqual(page.edits, [{ stamp: cork, body: { mass: 2 } }]);
    page.edits[0].body.mass = 99;
    page.edits[0].stamp.x = 0;
    assert.equal(turn.read().edits[0].body.mass, 2);
    assert.equal(turn.read().edits[0].stamp.x, cork.x);
    assert.equal(turn.request(maker, 0, at(13), cork), "closed");
    assert.equal(turn.request(maker, 14, at(14), "go"), "pending");
    assert.equal(turn.advance(at(27)), "go");
    assert.equal(turn.request(maker, 28, at(28), cork), "closed");
    assert.equal(turn.read().closed, true);
  }
});

test("G18a a rejected or malformed print takes nothing, the seventh never spends", () => {
  const turn = makeTurn(5, at(0), print);
  for (const bad of [
    { x: 1.5 },
    { x: 2 ** 31 },
    { y: NaN },
    { turn: -1 },
    { turn: 65536 },
    { phrase: " " },
    { phrase: "a".repeat(129) },
    { mass: 4 },
  ])
    assert.equal(turn.request(5, 0, at(0), { ...cork, ...bad }), "invalid");
  assert.equal(turn.request(5, 0, at(0), { ...cork, phrase: "rock" }), "pending");
  assert.equal(turn.advance(at(13)), "Try cork");
  for (let i = 1; i <= 6; i++) {
    assert.equal(turn.request(5, i * 16, at(i * 16), cork), "pending");
    assert.equal(turn.advance(at(i * 16 + 13)), "accepted");
  }
  assert.equal(turn.request(5, 200, at(200), cork), "exhausted");
  assert.equal(turn.read().edits.length, 6);
  assert.equal(turn.advance(at(2172)), "expired");
  assert.equal(turn.read().edits.length, 6);
  assert.equal(turn.advance(at(2200)), undefined);
});

test("G18a seal the last legal edit before timeout, even on a delayed pulse", () => {
  const turn = makeTurn(0, at(0), print);
  assert.equal(turn.request(0, 2160, at(2160), cork), "invalid");
  assert.equal(turn.request(0, 2159, at(2158), cork), "early");
  assert.equal(turn.request(0, 2159, at(2172), cork), "late");
  assert.equal(turn.request(0, 2159, at(2172) - 0.01, cork), "pending");
  assert.equal(turn.advance(at(2200)), "accepted");
  assert.equal(turn.read().closed, true);
  assert.equal(turn.read().edits.length, 1);
});
