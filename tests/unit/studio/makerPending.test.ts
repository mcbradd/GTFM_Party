import assert from "node:assert/strict";
import test from "node:test";
import { makeTurn } from "../../../src/games/edition/maker/edit.ts";

test("G18d all six see the pending status of the maker action, never its private phrase", () => {
  const stamp = { phrase: "spring", x: 50176, y: 26112, turn: 0 };
  for (let maker = 0; maker < 6; maker++) {
    const turn = makeTurn(maker, 0, () => ({ material: "steel" }));
    assert.equal(turn.read().pending, false);
    assert.equal(turn.request((maker + 1) % 6, 0, 0, stamp), "maker");
    assert.equal(turn.read().pending, false);
    assert.equal(turn.request(maker, 2159, 36199, stamp), "pending");
    const pending = turn.read();
    assert.equal(pending.pending, true);
    assert.deepEqual(pending.edits, []);
    assert(!JSON.stringify(pending).includes(stamp.phrase));
    assert.equal(turn.advance(36199), undefined);
    assert.equal(turn.read().pending, true);
    assert.equal(turn.advance(36200), "accepted");
    const final = turn.read();
    assert.equal(final.pending, false);
    assert(final.closed);
    assert.equal(final.remaining, 5);
    assert.deepEqual(final.edits, [{ stamp, body: { material: "steel" } }]);
    assert.equal(turn.advance(36201), undefined);
    assert.deepEqual(turn.read(), final);
  }
});
